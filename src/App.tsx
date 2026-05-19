/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StudentForm } from './components/StudentForm';
import { UploadZone } from './components/UploadZone';
import { ResultsPanel } from './components/ResultsPanel';
import { StudentInfo, GradingResult } from './types';
import { Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [studentInfo, setStudentInfo] = useState<StudentInfo>({
    name: '',
    regNo: '',
    program: '',
    year: '',
    courseCode: '',
    examDate: ''
  });

  const [markingScheme, setMarkingScheme] = useState<{ base64: string, name: string } | null>(null);
  const [studentPaper, setStudentPaper] = useState<{ base64: string, name: string } | null>(null);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [loading, setLoading] = useState(false);

  // Listen for background AI updates sent from the UploadZone's Electron promise loop
  useEffect(() => {
    const handleAiUpdate = (e: Event) => {
      try {
        const customEvent = e as CustomEvent;
        const parsedData = typeof customEvent.detail === 'string'
          ? JSON.parse(customEvent.detail)
          : customEvent.detail;
        setResult(parsedData);

        // Map extracted student data from the background event payload into identity inputs
        if (parsedData?.extracted_info) {
          setStudentInfo({
            name: parsedData.extracted_info.name || '',
            program: parsedData.extracted_info.program || '',
            regNo: parsedData.extracted_info.regNo || '',
            year: parsedData.extracted_info.year || '',
            courseCode: parsedData.extracted_info.courseCode || '',
            examDate: parsedData.extracted_info.examDate || ''
          });
        }
      } catch (err) {
        console.error("Failed to parse background AI event data:", err);
      } finally {
        setLoading(false);
      }
    };

    window.addEventListener('ai-analysis-complete', handleAiUpdate);
    return () => window.removeEventListener('ai-analysis-complete', handleAiUpdate);
  }, []);

  const handleGrade = async () => {
    if (!markingScheme || !studentPaper) {
      alert("Please upload both the marking scheme and the student paper.");
      return;
    }

    setLoading(true);
    try {
      // Pack up all the data to send to Electron's main process
      const payload = {
        studentInfo,
        markingScheme: markingScheme.base64,
        studentPaper: studentPaper.base64
      };

      // Invoke the IPC channel exposed via preload.cjs
      const gradingResult = await window.electron.analyzePaper(payload);

      // Set the resulting structured JSON into state to view it in ResultsPanel
      setResult(gradingResult);
    } catch (error) {
      console.error("Grading failed:", error);
      alert("An error occurred during grading. Check the terminal console.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col bg-bg-dark h-screen overflow-hidden text-ink border-4 border-gray-900 shadow-2xl">
      <TopBar />

      <div className="flex-1 flex min-w-0 overflow-hidden">
        <Sidebar />

        <main className="flex-1 flex overflow-hidden">
          {/* Main Area (Center Splitter) */}
          <div className="flex-[3] flex flex-col p-4 gap-4 overflow-hidden">
            {/* Top Row: Marking Scheme + Identity Form */}
            <div className="flex gap-4 min-h-[180px]">
              <div className="w-[35%] shrink-0">
                <UploadZone
                  label="Marking Scheme"
                  hasFile={!!markingScheme}
                  onUpload={(base64, name) => setMarkingScheme({ base64, name })}
                  fileName={markingScheme?.name}
                  description="Upload Reference"
                  variant="compact"
                />
              </div>
              <div className="flex-1">
                <StudentForm info={studentInfo} onChange={setStudentInfo} />
              </div>
            </div>

            {/* Middle/Bottom: Student Paper Upload Area */}
            <div className="flex-1 flex flex-col min-h-0 bg-card rounded-3xl border border-gray-800 shadow-xl relative overflow-hidden">
              {/* Context Toolbar for the paper zone */}
              <div className="h-10 border-b border-gray-800/50 flex items-center justify-between px-4 bg-sidebar/20">
                <div className="flex gap-1">
                  {['L1', 'L2', 'L3'].map(l => (
                    <button key={l} className="w-7 h-7 flex items-center justify-center text-[10px] font-bold text-gray-500 hover:bg-gray-800 rounded transition-all">{l}</button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {['R1', 'R2', 'R3'].map(r => (
                    <button key={r} className="w-7 h-7 flex items-center justify-center text-[10px] font-bold text-gray-500 hover:bg-gray-800 rounded transition-all">{r}</button>
                  ))}
                </div>
              </div>

              <div className="flex-1 p-4 flex flex-col">
                <UploadZone
                  label="Student Answer Paper"
                  hasFile={!!studentPaper}
                  onUpload={(base64, name) => setStudentPaper({ base64, name })}
                  fileName={studentPaper?.name}
                  description="Large Surface for Student Paper Upload"
                  variant="large"
                />
              </div>

              {/* FAB Floating Menu matches your Python UI */}
              <div className="absolute bottom-6 right-6 flex flex-col gap-2 items-end">
                <AnimatePresence>
                  {studentPaper && !loading && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="flex flex-col gap-2"
                    >
                      {['Pan', 'Pen', 'Text', 'Rubber', 'Select', 'Shape'].map((tool, i) => (
                        <button key={tool} className="w-10 h-10 bg-gray-900/90 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center hover:bg-accent-blue hover:text-white hover:border-accent-blue transition-all group shadow-xl hover:shadow-accent-blue/30 active:scale-90">
                          <div className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleGrade}
                  disabled={loading || !markingScheme || !studentPaper}
                  className="w-14 h-14 bg-accent-blue rounded-full flex items-center justify-center shadow-2xl shadow-accent-blue/40 text-white disabled:grayscale disabled:opacity-50 hover:bg-blue-600 transition-colors"
                >
                  {loading ? (
                    <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play size={24} fill="currentColor" />
                  )}
                </motion.button>
              </div>
            </div>
          </div>

          {/* Results Panel (Right) */}
          <div className="w-[400px] p-4 shrink-0 overflow-hidden">
            <ResultsPanel result={result} loading={loading} onPrint={handlePrint} />
          </div>
        </main>
      </div>
    </div>
  );
}