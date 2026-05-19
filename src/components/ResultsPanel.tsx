import React from 'react';
import { GradingResult } from '../types';
import { ChevronRight, Award, AlertCircle, Printer } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  result: GradingResult | null;
  loading: boolean;
  onPrint: () => void;
}

export const ResultsPanel = ({ result, loading, onPrint }: Props) => {
  if (loading) {
    return (
      <div className="bg-card h-full rounded-3xl border border-gray-800 shadow-xl flex flex-col items-center justify-center p-8 text-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-accent-blue border-t-transparent rounded-full mb-4"
        />
        <h3 className="text-sm font-bold uppercase tracking-widest text-accent-blue">AI Analysis in Progress</h3>
        <p className="text-[10px] text-gray-500 mt-2 uppercase font-medium">Evaluating student paper against marking scheme...</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="bg-card h-full rounded-3xl border border-gray-800 shadow-xl flex flex-col items-center justify-center p-8 text-center border-dashed">
        <Award size={48} className="text-gray-800 mb-4" />
        <h3 className="text-sm font-bold uppercase tracking-widest text-gray-600">No Analysis Data</h3>
        <p className="text-[10px] text-gray-700 mt-2 uppercase font-medium">Upload documents and click "Evaluate" to begin</p>
      </div>
    );
  }

  return (
    <div className="bg-card h-full rounded-3xl border border-gray-800 shadow-xl flex flex-col overflow-hidden">
      <div className="p-6 border-b border-gray-800 bg-sidebar/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-4 bg-accent-green rounded-full" />
            <h2 className="text-sm font-bold uppercase tracking-widest text-gray-400">Analysis Summary</h2>
          </div>
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="bg-accent-green/10 px-3 py-1 rounded-full border border-accent-green/20"
          >
            <span className="text-[10px] font-bold text-accent-green uppercase font-mono">Verified by Gemini</span>
          </motion.div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-900/50 p-4 rounded-2xl border border-gray-800">
            <span className="text-[10px] uppercase font-bold text-gray-600 block mb-1">Total Score</span>
            <span className="text-3xl font-mono font-bold text-ink">{result.total_score}</span>
          </div>
          <div className="bg-gray-900/50 p-4 rounded-2xl border border-gray-800">
            <span className="text-[10px] uppercase font-bold text-gray-600 block mb-1">Final Grade</span>
            <span className={`text-3xl font-bold ${result.grade?.startsWith('A') ? 'text-accent-green' : 'text-accent-blue'}`}>{result.grade}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto desktop-scroll p-6 space-y-4">
        {result.questions?.map((q: any, idx: number) => (
          <motion.div
            key={idx}
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ x: 4, scale: 1.02 }}
            className="group bg-gray-950/40 p-5 rounded-2xl border border-white/5 hover:border-accent-blue/30 hover:bg-accent-blue/5 transition-all duration-300 shadow-lg hover:shadow-accent-blue/10"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-accent-blue rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-[10px] uppercase font-black tracking-tighter text-gray-500 group-hover:text-accent-blue transition-colors">Question {q.q}</span>
              </div>
              <span className="text-xs font-mono font-bold text-ink bg-gray-900 px-2 py-0.5 rounded border border-gray-800">{q.score} pts</span>
            </div>
            <p className="text-xs text-gray-400 group-hover:text-gray-200 leading-relaxed italic transition-colors font-medium">"{q.feedback}"</p>
          </motion.div>
        ))}

        <div className="mt-8 p-5 bg-accent-blue/[0.03] rounded-2xl border border-accent-blue/10 hover:border-accent-blue/20 transition-all group">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={16} className="text-accent-blue group-hover:scale-110 transition-transform" />
            <span className="text-[10px] uppercase font-black tracking-widest text-accent-blue">Summary Report</span>
          </div>
          <p className="text-[11px] text-gray-500 group-hover:text-gray-300 leading-relaxed font-medium transition-colors">{result.feedback}</p>
        </div>
      </div>

      <div className="p-6 border-t border-gray-800 bg-sidebar/50">
        <button
          onClick={onPrint}
          className="w-full bg-accent-blue text-white py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent-blue/20"
        >
          <Printer size={16} />
          Export Marked Paper
        </button>
      </div>
    </div>
  );
};