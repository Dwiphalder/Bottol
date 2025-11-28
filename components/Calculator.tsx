import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Delete, RotateCcw, Equal } from 'lucide-react';
import { ThemeContextType } from '../types';

interface CalculatorProps {
  theme: ThemeContextType;
}

const Calculator: React.FC<CalculatorProps> = ({ theme }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');

  const handlePress = (val: string) => {
    theme.triggerHaptic();
    if (display === 'Error') {
      setDisplay(val);
      return;
    }
    setDisplay(prev => (prev === '0' ? val : prev + val));
  };

  const handleOp = (op: string) => {
    theme.triggerHaptic();
    setEquation(display + ' ' + op + ' ');
    setDisplay('0');
  };

  const calculate = () => {
    theme.triggerHaptic();
    try {
      const fullEq = equation + display;
      // Safe(r) eval for demo purposes. In prod, write a tokenizer.
      // eslint-disable-next-line
      const res = Function('"use strict";return (' + fullEq + ')')();
      setDisplay(String(res));
      setEquation('');
    } catch (e) {
      setDisplay('Error');
      setEquation('');
    }
  };

  const clear = () => {
    theme.triggerHaptic();
    setDisplay('0');
    setEquation('');
  };

  const deleteChar = () => {
    theme.triggerHaptic();
    setDisplay(prev => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  };

  const btnClass = "h-16 w-16 md:h-20 md:w-20 rounded-2xl flex items-center justify-center text-xl font-semibold shadow-lg backdrop-blur-md transition-all active:scale-95 select-none";
  const numBtn = `${theme.settings.darkMode ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-white text-gray-800 hover:bg-gray-50'}`;
  const opBtn = "bg-indigo-500 text-white hover:bg-indigo-600";
  const actionBtn = "bg-rose-500 text-white hover:bg-rose-600";

  return (
    <div className="flex flex-col items-center justify-center h-full w-full max-w-md mx-auto p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`w-full rounded-3xl p-6 shadow-2xl ${theme.settings.darkMode ? 'bg-gray-900/80' : 'bg-white/80'} backdrop-blur-xl border border-white/20`}
      >
        {/* Display */}
        <div className="mb-6 text-right space-y-2 p-4 rounded-xl bg-black/5 dark:bg-white/5 h-32 flex flex-col justify-end overflow-hidden">
          <div className="text-gray-500 text-sm h-6">{equation}</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={display}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className={`text-5xl font-bold truncate ${theme.settings.darkMode ? 'text-white' : 'text-gray-900'}`}
            >
              {display}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-4">
          <button onClick={clear} className={`${btnClass} ${actionBtn} col-span-2 w-full text-lg`}>AC</button>
          <button onClick={deleteChar} className={`${btnClass} ${actionBtn}`}><Delete size={24} /></button>
          <button onClick={() => handleOp('/')} className={`${btnClass} ${opBtn}`}>÷</button>

          <button onClick={() => handlePress('7')} className={`${btnClass} ${numBtn}`}>7</button>
          <button onClick={() => handlePress('8')} className={`${btnClass} ${numBtn}`}>8</button>
          <button onClick={() => handlePress('9')} className={`${btnClass} ${numBtn}`}>9</button>
          <button onClick={() => handleOp('*')} className={`${btnClass} ${opBtn}`}>×</button>

          <button onClick={() => handlePress('4')} className={`${btnClass} ${numBtn}`}>4</button>
          <button onClick={() => handlePress('5')} className={`${btnClass} ${numBtn}`}>5</button>
          <button onClick={() => handlePress('6')} className={`${btnClass} ${numBtn}`}>6</button>
          <button onClick={() => handleOp('-')} className={`${btnClass} ${opBtn}`}>-</button>

          <button onClick={() => handlePress('1')} className={`${btnClass} ${numBtn}`}>1</button>
          <button onClick={() => handlePress('2')} className={`${btnClass} ${numBtn}`}>2</button>
          <button onClick={() => handlePress('3')} className={`${btnClass} ${numBtn}`}>3</button>
          <button onClick={() => handleOp('+')} className={`${btnClass} ${opBtn}`}>+</button>

          <button onClick={() => handlePress('0')} className={`${btnClass} ${numBtn} col-span-2 w-full`}>0</button>
          <button onClick={() => handlePress('.')} className={`${btnClass} ${numBtn}`}>.</button>
          <button onClick={calculate} className={`${btnClass} ${opBtn} bg-green-500 hover:bg-green-600`}><Equal size={28} /></button>
        </div>
      </motion.div>
    </div>
  );
};

export default Calculator;
