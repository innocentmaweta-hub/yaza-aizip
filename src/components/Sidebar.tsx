import React from 'react';
import { 
  LayoutGrid, 
  FileSearch, 
  Save, 
  History, 
  HelpCircle,
  User
} from 'lucide-react';
import { motion } from 'motion/react';

const SidebarItem = ({ icon: Icon, active = false, label }: { icon: any, active?: boolean, label: string }) => (
  <div className="group relative flex items-center justify-center py-2 px-3">
    <motion.button
      whileHover={{ scale: 1.1, y: -2 }}
      whileTap={{ scale: 0.95 }}
      className={`relative p-3 rounded-2xl transition-all duration-300 ${
        active 
          ? 'bg-accent-blue text-white shadow-xl shadow-accent-blue/30 scale-105' 
          : 'text-gray-400 hover:bg-white/5 hover:text-white hover:shadow-lg'
      }`}
    >
      <Icon size={22} strokeWidth={active ? 2.5 : 2} />
      {active && (
        <span className="absolute -right-0.5 -top-0.5 w-3 h-3 bg-accent-green rounded-full border-2 border-sidebar animate-pulse" />
      )}
    </motion.button>
    <div className="absolute left-full ml-4 px-3 py-1.5 bg-gray-950/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 group-hover:translate-x-1 pointer-events-none transition-all duration-200 z-50 border border-white/10 shadow-2xl">
      {label}
    </div>
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[10px] uppercase font-bold tracking-widest text-gray-500 mb-2 mt-6 px-4 text-center">
    {children}
  </div>
);

export const Sidebar = () => {
  return (
    <aside className="w-[90px] h-screen bg-sidebar border-r border-gray-800 flex flex-col py-6">
      <SectionLabel>Auto</SectionLabel>
      <div className="px-4 mb-4">
        <button className="w-12 h-12 bg-gray-800 border border-accent-blue rounded-xl flex items-center justify-center text-white hover:bg-gray-700 transition-colors">
          <span className="text-xl font-bold">A</span>
        </button>
      </div>

      <SectionLabel>General</SectionLabel>
      <div className="flex-1 overflow-y-auto desktop-scroll">
        <SidebarItem icon={FileSearch} label="OCR Analysis" />
        <SidebarItem icon={LayoutGrid} label="Dashboard" />
        
        <SectionLabel>Tools</SectionLabel>
        <SidebarItem icon={Save} label="Save Results" />
        <SidebarItem icon={History} label="History" />
        <SidebarItem icon={HelpCircle} label="Help" />
        
        <div className="px-4 mt-8">
          <button className="w-12 h-12 bg-gray-800 border border-accent-blue rounded-xl flex flex-col items-center justify-center text-white hover:bg-gray-700 transition-colors group">
             <User size={18} className="text-gray-400 group-hover:text-white transition-colors" />
             <span className="text-[8px] text-gray-500 mt-0.5 group-hover:text-gray-300 uppercase font-bold tracking-tighter transition-colors">Profile</span>
          </button>
        </div>
      </div>
    </aside>
  );
};