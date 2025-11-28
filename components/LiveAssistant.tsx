import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { motion } from 'framer-motion';
import { Mic, MicOff, Video, VideoOff, Phone, X, AlertCircle } from 'lucide-react';
import { ThemeContextType } from '../types';
import { createBlob, decodeAudioData, decode, blobToBase64 } from '../services/audioUtils';

interface LiveAssistantProps {
  theme: ThemeContextType;
}

const LiveAssistant: React.FC<LiveAssistantProps> = ({ theme }) => {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  // Refs for audio/video processing
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<Promise<any> | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const frameIntervalRef = useRef<number | null>(null);

  const cleanup = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }
    // Cannot explicitly close session with current SDK typings in this context, 
    // but stopping streams effectively ends the interaction from client side.
    sessionRef.current = null;
    setActive(false);
    setConnecting(false);
  }, []);

  const startSession = async () => {
    setError(null);
    setConnecting(true);
    theme.triggerHaptic();

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Setup Audio Outputs
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const outputCtx = new AudioContextClass({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;
      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);
      nextStartTimeRef.current = outputCtx.currentTime; // Reset timing

      // Setup Input Streams (Mic + Cam)
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: { facingMode: 'environment', width: 640, height: 480 } 
      });
      streamRef.current = stream;

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setConnecting(false);
            setActive(true);
            
            // Setup Audio Input Processing
            const inputCtx = new AudioContextClass({ sampleRate: 16000 });
            inputContextRef.current = inputCtx;
            
            // Create a dedicated audio stream for processing to avoid feedback loops if necessary, 
            // but here we just use the main stream.
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              if (!micOn) return; // Mute logic
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);

            // Setup Video Streaming
            if (videoRef.current && canvasRef.current) {
               videoRef.current.srcObject = stream;
               videoRef.current.play();
               
               const ctx = canvasRef.current.getContext('2d');
               const videoEl = videoRef.current;
               const canvasEl = canvasRef.current;

               frameIntervalRef.current = window.setInterval(() => {
                 if (!camOn || !videoEl.videoWidth) return; // Cam off logic
                 
                 canvasEl.width = videoEl.videoWidth;
                 canvasEl.height = videoEl.videoHeight;
                 ctx?.drawImage(videoEl, 0, 0);
                 
                 canvasEl.toBlob(async (blob) => {
                   if (blob) {
                     const base64 = await blobToBase64(blob);
                     sessionPromise.then(session => {
                       session.sendRealtimeInput({
                         media: { mimeType: 'image/jpeg', data: base64 }
                       });
                     });
                   }
                 }, 'image/jpeg', 0.6); // Quality 0.6
               }, 1000); // 1 FPS is usually enough for "showing" math, saves bandwidth
            }
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current) {
              const ctx = audioContextRef.current;
              // Sync playback
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                ctx,
                24000,
                1
              );
              
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }

            // Handle Interruption
            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              if (audioContextRef.current) {
                nextStartTimeRef.current = audioContextRef.current.currentTime;
              }
            }
          },
          onclose: () => {
            cleanup();
          },
          onerror: (e) => {
            console.error(e);
            setError("Connection error.");
            cleanup();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: "You are a friendly and encouraging math tutor and assistant. You can see the user's screen or camera. The user might show you a math problem. Guide them step by step verbally. Be concise and helpful.",
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (err) {
      console.error(err);
      setError("Failed to start session.");
      setConnecting(false);
    }
  };

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return (
    <div className="flex flex-col h-full w-full items-center justify-center p-6 pb-24">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`relative w-full max-w-md aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center ${theme.settings.darkMode ? 'bg-gray-900 border-gray-800' : 'bg-gray-100 border-gray-200'} border-4`}
      >
        {/* Video Preview Layer */}
        <video 
          ref={videoRef} 
          muted 
          playsInline 
          className={`absolute inset-0 w-full h-full object-cover z-0 transition-opacity duration-300 ${active && camOn ? 'opacity-100' : 'opacity-0'}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Overlay / Idle State */}
        <div className={`relative z-10 flex flex-col items-center p-6 text-center transition-all ${active && camOn ? 'bg-black/40 backdrop-blur-sm rounded-xl p-4' : ''}`}>
          
          {!active && !connecting && (
            <>
              <div className="w-24 h-24 rounded-full bg-indigo-500 flex items-center justify-center mb-6 shadow-lg animate-pulse-slow">
                <Phone size={40} className="text-white" />
              </div>
              <h2 className={`text-2xl font-bold mb-2 ${theme.settings.darkMode ? 'text-white' : 'text-gray-900'}`}>Live Math Guide</h2>
              <p className={`mb-8 ${theme.settings.darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Talk to an AI assistant who can see your problem and help you solve it in real-time.
              </p>
              <button 
                onClick={startSession}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-full font-bold text-lg shadow-xl hover:scale-105 transition-transform"
              >
                Start Live Session
              </button>
            </>
          )}

          {connecting && (
            <div className="flex flex-col items-center">
               <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
               <p className="text-indigo-400 font-semibold">Connecting to Gemini...</p>
            </div>
          )}

          {active && (
            <div className="flex flex-col items-center w-full">
               <div className={`text-white font-semibold px-4 py-1 rounded-full bg-red-500/80 mb-8 flex items-center gap-2 ${camOn ? 'visible' : 'invisible'}`}>
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Live Camera
               </div>
               
               {/* Controls */}
               <div className="flex gap-6 mt-20">
                  <button onClick={() => setMicOn(!micOn)} className={`p-4 rounded-full ${micOn ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-red-500 text-white'} backdrop-blur-md transition`}>
                    {micOn ? <Mic /> : <MicOff />}
                  </button>
                  <button onClick={cleanup} className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg transform hover:scale-110 transition">
                    <Phone className="rotate-[135deg]" />
                  </button>
                  <button onClick={() => setCamOn(!camOn)} className={`p-4 rounded-full ${camOn ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-red-500 text-white'} backdrop-blur-md transition`}>
                    {camOn ? <Video /> : <VideoOff />}
                  </button>
               </div>
               <p className="mt-6 text-white/80 text-sm">Tap the red phone to end session</p>
            </div>
          )}
          
          {error && (
            <div className="absolute top-4 left-4 right-4 bg-red-500/90 text-white p-3 rounded-lg flex items-center gap-2">
              <AlertCircle size={20} />
              <span className="text-sm">{error}</span>
              <button onClick={() => setError(null)} className="ml-auto"><X size={16}/></button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LiveAssistant;
