import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Camera, Image as ImageIcon, Send, Loader2, X } from 'lucide-react';
import { ThemeContextType } from '../types';
import { solveMathProblem } from '../services/gemini';
import { blobToBase64 } from '../services/audioUtils';

interface MathSolverProps {
  theme: ThemeContextType;
}

const MathSolver: React.FC<MathSolverProps> = ({ theme }) => {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = async () => {
    theme.triggerHaptic();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error("Camera error:", err);
      alert("Unable to access camera.");
    }
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const captureImage = async () => {
    theme.triggerHaptic();
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      // Strip prefix for API
      const base64 = dataUrl.split(',')[1];
      setImage(base64);
      stopCamera();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await blobToBase64(file);
        setImage(base64);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSolve = async () => {
    if (!prompt && !image) return;
    theme.triggerHaptic();
    setLoading(true);
    setSolution(null);
    
    try {
      const result = await solveMathProblem(prompt || "Solve this problem.", image || undefined);
      setSolution(result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-2xl mx-auto p-4 overflow-y-auto pb-24">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`w-full rounded-3xl p-6 shadow-xl ${theme.settings.darkMode ? 'bg-gray-900/90 text-white' : 'bg-white/90 text-gray-900'} backdrop-blur-xl border border-white/20`}
      >
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <span className="text-indigo-500">AI</span> Math Solver
        </h2>

        {/* Input Area */}
        <div className="space-y-4">
          {cameraActive ? (
            <div className="relative rounded-2xl overflow-hidden aspect-video bg-black">
              <video ref={videoRef} className="w-full h-full object-cover" />
              <button 
                onClick={captureImage}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full p-4 shadow-lg text-black hover:scale-110 transition"
              >
                <Camera size={32} />
              </button>
              <button 
                onClick={stopCamera}
                className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full"
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
               {image && (
                 <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-300">
                    <img src={`data:image/jpeg;base64,${image}`} alt="Input" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => setImage(null)}
                      className="absolute top-0 right-0 bg-red-500 text-white p-1"
                    >
                      <X size={12} />
                    </button>
                 </div>
               )}
               {!image && (
                 <>
                   <button onClick={startCamera} className="flex-1 flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-400 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                     <Camera className="mb-1" />
                     <span className="text-xs">Camera</span>
                   </button>
                   <button onClick={() => fileInputRef.current?.click()} className="flex-1 flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-400 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                     <ImageIcon className="mb-1" />
                     <span className="text-xs">Gallery</span>
                   </button>
                   <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileSelect} 
                   />
                 </>
               )}
            </div>
          )}

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Type your math problem here or scan it..."
            className={`w-full p-4 rounded-xl resize-none h-32 outline-none border-2 focus:border-indigo-500 transition ${theme.settings.darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
          />
          
          <button 
            onClick={handleSolve}
            disabled={loading || (!prompt && !image)}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold text-lg flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition shadow-lg"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
            Solve with AI
          </button>
        </div>

        {/* Result Area */}
        {solution && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-6 p-6 rounded-2xl border ${theme.settings.darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-indigo-50 border-indigo-100'}`}
          >
            <h3 className="font-semibold mb-2 text-indigo-500">Solution:</h3>
            <div className="whitespace-pre-wrap leading-relaxed opacity-90">
              {solution}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default MathSolver;
