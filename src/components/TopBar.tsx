import logo from '../assets/logo.png';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Square, Minus, X, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentInfo, HistoryRecord } from '../types';

interface TopBarProps {
  onNew: () => void;
  onSave: () => void;
  onPrint: () => void;
  onClearResult: () => void;
  hasResult: boolean;
  studentInfo: StudentInfo;
  onStudentInfoUpdate: (updates: Partial<StudentInfo>) => void;
  history: HistoryRecord[];
}

interface DropdownItem {
  label?: string;
  action?: () => void;
  disabled?: boolean;
  divider?: boolean;
  active?: boolean;
}

const SEMESTERS = ['Semester 1', 'Semester 2'];
const YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4'];
const DEPARTMENTS = [
  'Computer Science & IT', 'Engineering', 'Business & Management',
  'Health Sciences', 'Education', 'Law', 'Social Sciences',
  'Natural Sciences', 'Agriculture', 'Arts & Humanities'
];
const PROGRAMS = [
  'BSc Computer Science', 'BSc Software Engineering', 'BSc Information Technology',
  'BEng Electrical Engineering', 'BEng Civil Engineering', 'BEng Mechanical Engineering',
  'BSc Business Administration', 'BSc Accounting & Finance', 'MBA',
  'BSc Nursing', 'Bachelor of Medicine', 'Bachelor of Education',
  'LLB Law', 'BSc Mathematics', 'BSc Biology', 'BSc Chemistry',
  'MSc Computer Science', 'MSc Data Science'
];

function getRecentCourses(history: HistoryRecord[]): string[] {
  if (!Array.isArray(history)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const r of history) {
    const code = r.studentInfo?.courseCode;
    if (code && !seen.has(code)) {
      seen.add(code);
      result.push(code);
      if (result.length >= 6) break;
    }
  }
  return result;
}

const Dropdown = ({
  x, items, onClose
}: {
  x: number;
  items: DropdownItem[];
  onClose: () => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.13 }}
      style={{ position: 'fixed', top: 40, left: x, zIndex: 9999, minWidth: 200 }}
      className="bg-gray-950 border border-gray-800 rounded-xl shadow-2xl py-1 overflow-hidden"
    >
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} className="my-1 border-t border-gray-800/70" />
        ) : (
          <button
            key={i}
            onClick={() => { if (!item.disabled && item.action) { item.action(); onClose(); } }}
            className={`w-full text-left px-4 py-1.5 text-[11px] font-medium flex items-center justify-between transition-colors ${
              item.disabled
                ? 'text-gray-700 cursor-not-allowed'
                : item.active
                ? 'text-accent-blue bg-accent-blue/10'
                : 'text-gray-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        )
      )}
    </motion.div>
  );
};

const SettingsDropdown = ({ x, onClose }: { x: number; onClose: () => void }) => {
  const [status, setStatus] = useState<{ provider: string; model: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/status').then(r => r.json()).then(setStatus).catch(() => setStatus({ provider: 'unknown', model: 'unknown' }));
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.13 }}
      style={{ position: 'fixed', top: 40, right: 120, zIndex: 9999, minWidth: 230 }}
      className="bg-gray-950 border border-gray-800 rounded-xl shadow-2xl p-4"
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
        <p className="text-[10px] text-gray-600">Loading…</p>
      )}
      <div className="mt-3 pt-3 border-t border-gray-800">
        <p className="text-[9px] text-gray-700 leading-relaxed">
          Switch providers by editing <span className="text-gray-500 font-mono">.env</span> and restarting.
        </p>
      </div>
    </motion.div>
  );
};

export const TopBar = ({
  onNew, onSave, onPrint, onClearResult,
  hasResult, studentInfo, onStudentInfoUpdate, history
}: TopBarProps) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [activeMenu, setActiveMenu] = useState<{ name: string; x: number } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (window.electron?.onMaximizedChange) window.electron.onMaximizedChange(setIsMaximized);
  }, []);

  const handleMenuClick = (name: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (activeMenu?.name === name) { setActiveMenu(null); return; }
    setShowSettings(false);
    const rect = e.currentTarget.getBoundingClientRect();
    setActiveMenu({ name, x: rect.left });
  };

  const closeMenu = useCallback(() => setActiveMenu(null), []);

  const recentCourses = getRecentCourses(history);

  const menus: Record<string, DropdownItem[]> = {
    File: [
      { label: 'New Session', action: () => { onNew(); } },
      { divider: true },
      { label: 'Save Results', action: onSave, disabled: !hasResult },
      { label: 'Print Report', action: onPrint, disabled: !hasResult },
    ],
    Edit: [
      { label: 'Clear Student Info', action: () => onStudentInfoUpdate({ name: '', regNo: '', program: '', year: '', courseCode: '', examDate: '' }) },
      { label: 'Clear Results', action: onClearResult, disabled: !hasResult },
      { divider: true },
      { label: 'Reset All', action: onNew },
    ],
    Course: recentCourses.length > 0
      ? recentCourses.map(code => ({
          label: code,
          action: () => onStudentInfoUpdate({ courseCode: code }),
          active: studentInfo.courseCode === code
        }))
      : [{ label: 'No recent courses — fill the form', disabled: true }],
    Semester: [
      ...SEMESTERS.map(s => ({ label: s, action: () => onStudentInfoUpdate({ year: s }), active: studentInfo.year === s })),
      { divider: true },
      ...YEARS.map(y => ({ label: y, action: () => onStudentInfoUpdate({ year: y }), active: studentInfo.year === y })),
    ],
    Department: DEPARTMENTS.map(d => ({
      label: d,
      action: () => onStudentInfoUpdate({ program: d }),
      active: studentInfo.program === d
    })),
    Program: PROGRAMS.map(p => ({
      label: p,
      action: () => onStudentInfoUpdate({ program: p }),
      active: studentInfo.program === p
    })),
  };

  const menuNames = ['File', 'Edit', 'Course', 'Semester', 'Department', 'Program'];

  return (
    <div
      className="h-10 bg-sidebar border-b border-gray-800 flex items-center px-4 gap-4 select-none"
      style={{ WebkitAppRegion: 'drag' }}
    >
      <div className="flex items-center gap-1.5 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
        <img src={logo} alt="Logo" className="w-8 h-8 object-contain" />

        <div className="flex gap-0.5 text-[11px] font-medium text-gray-400 ml-2">
          {menuNames.map(name => (
            <button
              key={name}
              onClick={(e) => handleMenuClick(name, e)}
              className={`px-2 py-1 rounded transition-colors ${
                activeMenu?.name === name ? 'text-white bg-white/10' : 'hover:text-white hover:bg-white/5'
              }`}
            >
              {name}
            </button>
          ))}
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
        <button
          onClick={() => { setShowSettings(v => !v); setActiveMenu(null); }}
          className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1 shadow-lg ${
            showSettings ? 'bg-gray-700 text-white' : 'bg-accent-blue text-white hover:bg-blue-600 shadow-accent-blue/10'
          }`}
        >
          <SlidersHorizontal size={10} />
          Settings
        </button>

        <div className="flex items-center gap-1 ml-2 border-l border-gray-700 pl-3">
          <button onClick={() => window.electron?.minimize?.()} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all">
            <Minus size={14} />
          </button>
          <button onClick={() => window.electron?.maximize?.()} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all flex items-center justify-center w-7 h-7">
            {isMaximized ? (
              <div className="relative w-[11px] h-[11px]">
                <div className="absolute top-0 right-0 w-[8px] h-[8px] border border-gray-400 rounded-[1px]" />
                <div className="absolute bottom-0 left-0 w-[8px] h-[8px] border border-gray-400 bg-sidebar rounded-[1px]" />
              </div>
            ) : <Square size={11} />}
          </button>
          <button onClick={() => window.electron?.close?.()} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded transition-all">
            <X size={14} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {activeMenu && (
          <Dropdown key={activeMenu.name} x={activeMenu.x} items={menus[activeMenu.name]} onClose={closeMenu} />
        )}
        {showSettings && (
          <SettingsDropdown key="settings" x={0} onClose={() => setShowSettings(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};
