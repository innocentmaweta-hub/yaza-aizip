import logo from '../assets/logo.png';
import React, { useState, useEffect, useRef } from 'react';
import { Search, Square, Minus, X, FilePlus, Zap, PenLine, Download, Clock, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TopBarProps {
  onNew: () => void;
  onGrade: () => void;
  onRemark: () => void;
  onSave: () => void;
  onHistory: () => void;
  canGrade: boolean;
  hasResult: boolean;
  isLoading: boolean;
}

interface MenuBtn {
  label: string;
  icon: any;
  action: () => void;
  disabled?: boolean;
  highlight?: boolean;
}

const SettingsDropdown = ({ onClose }: { onClose: () => void }) => {
  const [status, setStatus] = useState<{ provider: string; model: string } | null>(null);

  useEffect(() => {
    fetch('/api/status')
      .then(r => r.json())
      .then(setStatus)
      .catch(() => setStatus({ provider: 'unknown', model: 'unknown' }));
  }, []);

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute top-full mt-1 left-0 z-50 bg-gray-950 border border-gray-800 rounded-xl shadow-2xl p-4 min-w-[220px]"
    >
      <p className="text-[9px] uppercase font-black tracking-widest text-gray-600 mb-3">AI Provider</p>
      {status ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-gray-500 font-medium">Provider</span>
            <span className="text-[10px] font-bold text-accent-green uppercase tracking-wider">{status.provider}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-gray-500 font-medium">Model</span>
            <span className="text-[10px] font-bold text-gray-300 font-mono">{status.model}</span>
          </div>
        </div>
      ) : (
        <div className="text-[10px] text-gray-600">Loading…</div>
      )}
      <div className="mt-3 pt-3 border-t border-gray-800">
        <p className="text-[9px] text-gray-700 leading-relaxed">
          Switch providers by editing your <span className="text-gray-500 font-mono">.env</span> file and restarting the server.
        </p>
      </div>
    </motion.div>
  );
};

export const TopBar = ({ onNew, onGrade, onRemark, onSave, onHistory, canGrade, hasResult, isLoading }: TopBarProps) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.electron?.onMaximizedChange) {
      window.electron.onMaximizedChange(setIsMaximized);
    }
  }, []);

  const handleMinimize = () => window.electron?.minimize?.();
  const handleMaximize = () => window.electron?.maximize?.();
  const handleClose = () => window.electron?.close?.();

  const menuButtons: MenuBtn[] = [
    { label: 'New', icon: FilePlus, action: onNew },
    { label: 'Grade', icon: Zap, action: onGrade, disabled: !canGrade || isLoading, highlight: canGrade && !isLoading },
    { label: 'Remark', icon: PenLine, action: onRemark },
    { label: 'Save', icon: Download, action: onSave, disabled: !hasResult },
    { label: 'History', icon: Clock, action: onHistory },
  ];

  return (
    <div
      className="h-10 bg-sidebar border-b border-gray-800 flex items-center px-4 gap-4 select-none"
      style={{ WebkitAppRegion: 'drag' }}
    >
      <div className="flex items-center gap-1.5 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
        <img src={logo} alt="Logo" className="w-8 h-8 object-contain" />

        <div className="flex gap-0.5 text-[11px] font-medium text-gray-400 ml-2">
          {menuButtons.map(({ label, icon: Icon, action, disabled, highlight }) => (
            <button
              key={label}
              onClick={disabled ? undefined : action}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-all ${
                disabled
                  ? 'text-gray-700 cursor-not-allowed'
                  : highlight
                  ? 'text-accent-blue hover:bg-accent-blue/10 hover:text-blue-400'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={11} />
              {label}
            </button>
          ))}

          <div ref={settingsRef} className="relative">
            <button
              onClick={() => setShowSettings(v => !v)}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-all ${
                showSettings ? 'text-white bg-white/5' : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <SlidersHorizontal size={11} />
              Settings
              <ChevronDown size={9} className={`transition-transform ${showSettings ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {showSettings && <SettingsDropdown onClose={() => setShowSettings(false)} />}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex-1 flex justify-center">
        <div className="relative w-full max-w-lg" style={{ WebkitAppRegion: 'no-drag' }}>
          <Search className="absolute left-3 top-1.5 text-gray-500" size={12} />
          <input
            type="text"
            placeholder="Search documents, results, or history"
            className="w-full bg-[#252526] border border-[#3e3e42] rounded-md py-1 pl-9 pr-3 text-[11px] focus:border-accent-blue focus:outline-none transition-all text-ink"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Mode
        </button>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Batch
        </button>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Update
        </button>

        <div className="flex items-center gap-1 ml-2 border-l border-gray-700 pl-3">
          <button onClick={handleMinimize} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all">
            <Minus size={14} />
          </button>
          <button onClick={handleMaximize} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all flex items-center justify-center w-7 h-7">
            {isMaximized ? (
              <div className="relative w-[11px] h-[11px]">
                <div className="absolute top-0 right-0 w-[8px] h-[8px] border border-gray-400 rounded-[1px]" />
                <div className="absolute bottom-0 left-0 w-[8px] h-[8px] border border-gray-400 bg-sidebar rounded-[1px]" />
              </div>
            ) : (
              <Square size={11} />
            )}
          </button>
          <button onClick={handleClose} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded transition-all">
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
