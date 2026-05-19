import React from 'react';
import { StudentInfo } from '../types';

interface Props {
  info: StudentInfo;
  onChange: (info: StudentInfo) => void;
}

export const StudentForm = ({ info, onChange }: Props) => {
  const handleChange = (field: keyof StudentInfo, value: string) => {
    onChange({ ...info, [field]: value });
  };

  const inputClass = "w-full bg-sidebar border border-gray-800 rounded-lg py-2 px-3 text-sm focus:border-accent-blue focus:outline-none transition-all placeholder:text-gray-600";
  
  return (
    <div className="bg-card p-6 rounded-3xl border border-gray-800 shadow-xl space-y-1">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-4 bg-accent-blue rounded-full" />
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-400">Identity Panel</h2>
      </div>

      <input
        type="text"
        placeholder="Student Name"
        className={inputClass}
        value={info.name}
        onChange={(e) => handleChange('name', e.target.value)}
      />
      
      <input
        type="text"
        placeholder="Program of Study"
        className={inputClass}
        value={info.program}
        onChange={(e) => handleChange('program', e.target.value)}
      />

      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="Registration Number"
          className={inputClass}
          value={info.regNo}
          onChange={(e) => handleChange('regNo', e.target.value)}
        />
        <input
          type="text"
          placeholder="Year of Study"
          className={inputClass}
          value={info.year}
          onChange={(e) => handleChange('year', e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="Course Code"
          className={inputClass}
          value={info.courseCode}
          onChange={(e) => handleChange('courseCode', e.target.value)}
        />
        <input
          type="date"
          placeholder="Date of Exams"
          className={`${inputClass} text-gray-400`}
          value={info.examDate}
          onChange={(e) => handleChange('examDate', e.target.value)}
        />
      </div>
    </div>
  );
};
