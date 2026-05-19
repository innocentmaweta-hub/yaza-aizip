import React, { useState, useRef } from 'react';
import {
  LayoutGrid,
  PenLine,
  Save,
  History,
  HelpCircle,
  User,
  Zap
} from 'lucide-react';
import { motion } from 'motion/react';
import { ActiveView } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onSave: () => void;
  onHelp: () => void;
  hasResult: boolean;
}

interface TooltipState {
  label: string;
  y: number;
}

interface SidebarItemProps {
  icon: any;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  onTooltip: (state: TooltipState | null) => void;
}

const SidebarItem = ({ icon: Icon, label, active = false, disabled = false, onClick, onTooltip }: SidebarItemProps) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      onTooltip({ label, y: rect.top + rect.height / 2 });
    }
  };

  return (
    <div
      ref={ref}
      className="flex items-center justify-center py-2 px-3"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => onTooltip(null)}
    >
      <motion.button
        whileHover={disabled ? {} : { scale: 1.1, y: -2 }}
        whileTap={disabled ? {} : { scale: 0.95 }}
        onClick={disabled ? undefined : onClick}
        className={`relative p-3 rounded-2xl transition-all duration-300 ${
          disabled
            ? 'text-gray-700 cursor-not-allowed'
            : active
            ? 'bg-accent-blue text-white shadow-xl shadow-accent-blue/30 scale-105'
            : 'text-gray-400 hover:bg-white/5 hover:text-white hover:shadow-lg'
        }`}
      >
        <Icon size={22} strokeWidth={active ? 2.5 : 2} />
        {active && (
          <span className="absolute -right-0.5 -top-0.5 w-3 h-3 bg-accent-green rounded-full border-2 border-sidebar animate-pulse" />
        )}
      </motion.button>
    </div>
  );
};

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[10px] uppercase font-bold tracking-widest text-gray-500 mb-2 mt-6 px-4 text-center">
    {children}
  </div>
);

export const Sidebar = ({ activeView, onViewChange, onSave, onHelp, hasResult }: SidebarProps) => {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  return (
    <aside className="w-[90px] h-screen bg-sidebar border-r border-gray-800 flex flex-col py-6 relative">
      {tooltip && (
        <div
          className="fixed z-[9999] px-3 py-1.5 bg-gray-950/95 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-widest rounded-lg border border-white/10 shadow-2xl pointer-events-none"
          style={{ left: 98, top: tooltip.y - 12 }}
        >
          {tooltip.label}
        </div>
      )}

      <SectionLabel>Auto</SectionLabel>
      <div className="px-4 mb-4">
        <button className="w-12 h-12 bg-gray-800 border border-accent-blue rounded-xl flex items-center justify-center text-white hover:bg-gray-700 transition-colors">
          <span className="text-xl font-bold">A</span>
        </button>
      </div>

      <SectionLabel>General</SectionLabel>
      <div className="flex-1 overflow-y-auto">
        <SidebarItem
          icon={LayoutGrid}
          label="Dashboard"
          active={activeView === 'dashboard'}
          onClick={() => onViewChange('dashboard')}
          onTooltip={setTooltip}
        />
        <SidebarItem
          icon={Zap}
          label="Grade"
          active={activeView === 'grade'}
          onClick={() => onViewChange('grade')}
          onTooltip={setTooltip}
        />
        <SidebarItem
          icon={PenLine}
          label="Remark"
          active={activeView === 'remark'}
          onClick={() => onViewChange('remark')}
          onTooltip={setTooltip}
        />

        <SectionLabel>Tools</SectionLabel>
        <SidebarItem
          icon={Save}
          label="Save Results"
          disabled={!hasResult}
          onClick={onSave}
          onTooltip={setTooltip}
        />
        <SidebarItem
          icon={History}
          label="History"
          active={activeView === 'history'}
          onClick={() => onViewChange('history')}
          onTooltip={setTooltip}
        />
        <SidebarItem
          icon={HelpCircle}
          label="Help"
          onClick={onHelp}
          onTooltip={setTooltip}
        />

        <div className="px-4 mt-8">
          <button
            className="w-12 h-12 bg-gray-800 border border-accent-blue rounded-xl flex flex-col items-center justify-center text-white hover:bg-gray-700 transition-colors group"
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setTooltip({ label: 'Profile', y: rect.top + rect.height / 2 });
            }}
            onMouseLeave={() => setTooltip(null)}
          >
            <User size={18} className="text-gray-400 group-hover:text-white transition-colors" />
            <span className="text-[8px] text-gray-500 mt-0.5 group-hover:text-gray-300 uppercase font-bold tracking-tighter transition-colors">Profile</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
