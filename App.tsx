import React, { useState, useEffect } from 'react';
import { AppMode, AppSettings, ThemeContextType } from './types';
import Navigation from './components/Navigation';
import Calculator from './components/Calculator';
import MathSolver from './components/MathSolver';
import LiveAssistant from './components/LiveAssistant';
import Settings from './components/Settings';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.CALCULATOR);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    darkMode: true,
    hapticFeedback: true,
    fullScreen: false,
  });

  // Load settings from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('lumina-settings');
    if (saved) {
      setSettings(JSON.parse(saved));
    }
  }, []);

  // Effect to handle fullscreen
  useEffect(() => {
    if (settings.fullScreen) {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch((e) => console.log(e));
      }
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch((e) => console.log(e));
      }
    }
  }, [settings.fullScreen]);

  // Update helper
  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem('lumina-settings', JSON.stringify(updated));
      return updated;
    });
  };

  const triggerHaptic = () => {
    if (settings.hapticFeedback && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  const themeContext: ThemeContextType = {
    settings,
    updateSettings,
    triggerHaptic
  };

  return (
    <div className={`h-screen w-screen overflow-hidden flex flex-col transition-colors duration-500 ${settings.darkMode ? 'bg-slate-950 text-white' : 'bg-gray-100 text-gray-900'}`}>
      
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className={`absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl opacity-20 ${settings.darkMode ? 'bg-indigo-600' : 'bg-indigo-400'}`} />
        <div className={`absolute top-1/2 -right-20 w-80 h-80 rounded-full blur-3xl opacity-20 ${settings.darkMode ? 'bg-purple-600' : 'bg-purple-400'}`} />
      </div>

      <main className="flex-1 relative z-10 overflow-hidden pt-4">
        {mode === AppMode.CALCULATOR && <Calculator theme={themeContext} />}
        {mode === AppMode.SOLVER && <MathSolver theme={themeContext} />}
        {mode === AppMode.LIVE_GUIDE && <LiveAssistant theme={themeContext} />}
      </main>

      <Navigation 
        mode={mode} 
        setMode={(m) => { triggerHaptic(); setMode(m); }} 
        openSettings={() => setShowSettings(true)}
        theme={themeContext}
      />

      <Settings 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        theme={themeContext}
      />
    </div>
  );
};

export default App;
