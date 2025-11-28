import React from 'react';
import { motion } from 'framer-motion';
import { X, Moon, Sun, Smartphone, Maximize, Minimize } from 'lucide-react';
import { ThemeContextType } from '../types';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeContextType;
}

const Settings: React.FC<SettingsProps> = ({ isOpen, onClose, theme }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${theme.settings.darkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Settings</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Dark Mode Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-100 dark:bg-gray-700">
            <div className="flex items-center gap-3">
              {theme.settings.darkMode ? <Moon size={20} className="text-indigo-400" /> : <Sun size={20} className="text-orange-400" />}
              <span className="font-medium">Dark Mode</span>
            </div>
            <button 
              onClick={() => theme.updateSettings({ darkMode: !theme.settings.darkMode })}
              className={`w-12 h-6 rounded-full transition-colors relative ${theme.settings.darkMode ? 'bg-indigo-500' : 'bg-gray-400'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${theme.settings.darkMode ? 'left-7' : 'left-1'}`} />
            </button>
          </div>

          {/* Haptic Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-100 dark:bg-gray-700">
            <div className="flex items-center gap-3">
              <Smartphone size={20} className="text-green-500" />
              <span className="font-medium">Haptic Feedback</span>
            </div>
            <button 
              onClick={() => {
                theme.updateSettings({ hapticFeedback: !theme.settings.hapticFeedback });
                if(!theme.settings.hapticFeedback) theme.triggerHaptic();
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${theme.settings.hapticFeedback ? 'bg-green-500' : 'bg-gray-400'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${theme.settings.hapticFeedback ? 'left-7' : 'left-1'}`} />
            </button>
          </div>

           {/* Full Screen Toggle */}
           <div className="flex items-center justify-between p-3 rounded-xl bg-gray-100 dark:bg-gray-700">
            <div className="flex items-center gap-3">
              {theme.settings.fullScreen ? <Minimize size={20} className="text-blue-500" /> : <Maximize size={20} className="text-blue-500" />}
              <span className="font-medium">Full Screen</span>
            </div>
            <button 
              onClick={() => theme.updateSettings({ fullScreen: !theme.settings.fullScreen })}
              className={`w-12 h-6 rounded-full transition-colors relative ${theme.settings.fullScreen ? 'bg-blue-500' : 'bg-gray-400'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${theme.settings.fullScreen ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export default Settings;
