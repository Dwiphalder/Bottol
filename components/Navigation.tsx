import React from 'react';
import { Calculator, BrainCircuit, Headphones, Settings as SettingsIcon } from 'lucide-react';
import { AppMode, ThemeContextType } from '../types';

interface NavigationProps {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  openSettings: () => void;
  theme: ThemeContextType;
}

const Navigation: React.FC<NavigationProps> = ({ mode, setMode, openSettings, theme }) => {
  const navItemClass = (active: boolean) => 
    `flex flex-col items-center justify-center w-full h-full space-y-1 transition-all ${active ? 'text-indigo-500 scale-110' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`;

  return (
    <div className={`fixed bottom-0 left-0 right-0 h-20 ${theme.settings.darkMode ? 'bg-gray-900/90 border-t border-gray-800' : 'bg-white/90 border-t border-gray-200'} backdrop-blur-lg flex justify-around items-center px-4 pb-2 z-40`}>
      <button onClick={() => setMode(AppMode.CALCULATOR)} className={navItemClass(mode === AppMode.CALCULATOR)}>
        <Calculator size={24} />
        <span className="text-xs font-medium">Calc</span>
      </button>
      <button onClick={() => setMode(AppMode.SOLVER)} className={navItemClass(mode === AppMode.SOLVER)}>
        <BrainCircuit size={24} />
        <span className="text-xs font-medium">Solver</span>
      </button>
      <button onClick={() => setMode(AppMode.LIVE_GUIDE)} className={navItemClass(mode === AppMode.LIVE_GUIDE)}>
        <Headphones size={24} />
        <span className="text-xs font-medium">Live</span>
      </button>
      <button onClick={openSettings} className={navItemClass(false)}>
        <SettingsIcon size={24} />
        <span className="text-xs font-medium">Settings</span>
      </button>
    </div>
  );
};

export default Navigation;
