import React, { useRef } from 'react';
import { Upload, FileText, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  label: string;
  hasFile: boolean;
  fileName?: string;
  onUpload: (base64: string, name: string) => void;
  description?: string;
  variant?: 'compact' | 'large';
}

export const UploadZone = ({ label, hasFile, fileName, onUpload, description, variant = 'compact' }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const fileData = reader.result as string;

        // Pass the file up to your parent component's original state handler
        onUpload(fileData, file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const isLarge = variant === 'large';

  return (
    <div className={`bg-card p-6 rounded-3xl border border-gray-800 shadow-xl overflow-hidden relative group h-full flex flex-col transition-all duration-500 hover:border-gray-700 hover:shadow-2xl hover:shadow-accent-blue/5`}>
      <div className="flex items-center gap-2 mb-4 shrink-0 px-1">
        <motion.div
          animate={{ scale: hasFile ? [1, 1.2, 1] : 1 }}
          className={`w-2.5 h-5 ${hasFile ? 'bg-accent-green shadow-[0_0_10px_rgba(0,255,0,0.5)]' : 'bg-accent-blue shadow-[0_0_10px_rgba(37,99,235,0.5)]'} rounded-full transition-all duration-300`}
        />
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 group-hover:text-gray-200 transition-colors">{label}</h2>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*,application/pdf,text/plain"
      />

      <motion.div
        whileHover={{ scale: 1.01, borderColor: hasFile ? '#22c55e' : '#2563eb' }}
        whileTap={{ scale: 0.99 }}
        onClick={() => fileInputRef.current?.click()}
        className={`relative flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${hasFile
          ? 'border-accent-green/50 bg-accent-green/5 group-hover:bg-accent-green/10'
          : 'border-gray-800 hover:bg-accent-blue/5 group-hover:border-accent-blue/40'
          } ${isLarge ? 'min-h-[220px]' : 'min-h-[140px]'}`}
      >
        <AnimatePresence mode="wait">
          {hasFile ? (
            <motion.div
              key="success"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.1, opacity: 0 }}
              className="flex flex-col items-center"
            >
              <CheckCircle2 size={isLarge ? 48 : 32} className="text-accent-green mb-3" />
              <span className="text-[11px] font-mono font-bold text-accent-green uppercase max-w-[200px] truncate text-center">{fileName}</span>
              <span className="text-[9px] text-gray-500 mt-2 uppercase font-bold tracking-tighter">Click to replace</span>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center text-center p-4"
            >
              <Upload size={isLarge ? 48 : 32} className="text-gray-600 mb-3 group-hover:text-accent-blue transition-colors" />
              <span className="font-bold text-xs text-gray-400 group-hover:text-gray-300 transition-colors">
                {description || "Click or drop file to upload"}
              </span>
              <span className="text-[10px] text-gray-600 mt-2 uppercase font-medium">Images, PDF, or Text</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};