import logo from '../assets/logo.png';
import React, { useState, useEffect } from 'react';
import { Search, Square, Minus, X } from 'lucide-react';

export const TopBar = () => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    // Listen for the window state updates from Electron
    if (window.electron?.onMaximizedChange) {
      window.electron.onMaximizedChange((maximizedState) => {
        setIsMaximized(maximizedState);
      });
    }
  }, []);

  const handleMinimize = () => window.electron?.minimize?.();
  const handleMaximize = () => window.electron?.maximize?.();
  const handleClose = () => window.electron?.close?.();

  return (
    <div
      className="h-10 bg-sidebar border-b border-gray-800 flex items-center px-4 gap-4 select-none"
      style={{ WebkitAppRegion: 'drag' }}
    >
      {/* Left side menus */}
      <div className="flex items-center gap-1.5 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
        <img
          src={logo}
          alt="Logo"
          className="w-8 h-8 object-contain"
        />
    {/*   <div className="w-5 h-5 bg-accent-blue rounded-md flex items-center justify-center p-1">
          <div className="w-full h-full border-2 border-white rounded-full" />
        </div>   */}
          <div className="flex gap-3 text-[11px] font-medium text-gray-400 ml-2">
          {['File', 'Edit', 'Selection', 'View', 'Go', 'Run'].map(item => (
            <button key={item} className="hover:text-white hover:bg-white/5 px-2 py-1 rounded transition-colors">{item}</button>
          ))}
        </div>
      </div>

      {/* Center Search bar */}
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

      {/* Right side functional buttons and window controls */}
      <div className="flex items-center gap-2 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Button 1
        </button>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Button 2
        </button>
        <button className="px-3 py-1 bg-accent-blue text-white text-[11px] font-bold rounded-md hover:bg-blue-600 transition-all shadow-lg shadow-accent-blue/10">
          Update
        </button>

        {/* Window controls */}
        <div className="flex items-center gap-1 ml-2 border-l border-gray-700 pl-3">
          <button
            onClick={handleMinimize}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all"
          >
            <Minus size={14} />
          </button>

          {/* Dynamically switching Maximize / Restore Icon */}
          <button
            onClick={handleMaximize}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all flex items-center justify-center w-7 h-7"
          >
            {isMaximized ? (
              /* Custom Overlapping Squares (Restore Down Icon) */
              <div className="relative w-[11px] h-[11px]">
                <div className="absolute top-0 right-0 w-[8px] h-[8px] border border-gray-400 rounded-[1px]" />
                <div className="absolute bottom-0 left-0 w-[8px] h-[8px] border border-gray-400 bg-sidebar rounded-[1px]" />
              </div>
            ) : (
              /* Standard Square (Maximize Icon) */
              <Square size={11} />
            )}
          </button>

          <button
            onClick={handleClose}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded transition-all transition-colors duration-100"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};