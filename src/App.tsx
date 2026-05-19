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
import { HistoryPanel } from './components/HistoryPanel';
import { RemarkPanel } from './components/RemarkPanel';
import { HelpModal } from './components/HelpModal';
import { PostsPage } from './components/PostsPage';
import { StudentInfo, GradingResult, HistoryRecord, ActiveView } from './types';
import { Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const HISTORY_KEY = 'grading_history';

function loadHistory(): HistoryRecord[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(records: HistoryRecord[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
}

export default function App() {
  const [studentInfo, setStudentInfo] = useState<StudentInfo>({
    name: '', regNo: '', program: '', year: '', courseCode: '', examDate: ''
  });

  const [markingScheme, setMarkingScheme] = useState<{ base64: string; name: string } | null>(null);
  const [studentPaper, setStudentPaper] = useState<{ base64: string; name: string } | null>(null);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [history, setHistory] = useState<HistoryRecord[]>(loadHistory);
  const [examinerRemarks, setExaminerRemarks] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const handleGrade = async () => {
    if (!markingScheme || !studentPaper) {
      alert("Please upload both the marking scheme and the student paper.");
      return;
    }

    setLoading(true);
    try {
      const payload = { studentInfo, markingScheme: markingScheme.base64, studentPaper: studentPaper.base64 };

      let gradingResult: GradingResult;
      if (window.electron?.analyzePaper) {
        gradingResult = await window.electron.analyzePaper(payload);
      } else {
        const response = await fetch('/api/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        gradingResult = await response.json();
      }

      if (gradingResult.error) {
        alert(`Grading failed: ${gradingResult.message}`);
        return;
      }

      setResult(gradingResult);
      setActiveView('dashboard');

      if (gradingResult.extracted_info) {
        setStudentInfo(prev => ({
          name: gradingResult.extracted_info?.name || prev.name,
          program: gradingResult.extracted_info?.program || prev.program,
          regNo: gradingResult.extracted_info?.regNo || prev.regNo,
          year: gradingResult.extracted_info?.year || prev.year,
          courseCode: gradingResult.extracted_info?.courseCode || prev.courseCode,
          examDate: gradingResult.extracted_info?.examDate || prev.examDate
        }));
      }
    } catch (error) {
      console.error("Grading failed:", error);
      alert("An error occurred during grading. Check the console for details.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) {
      alert("No grading result to save. Grade a paper first.");
      return;
    }

    const record: HistoryRecord = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString(),
      studentInfo,
      result: { ...result, feedback: result.feedback + (examinerRemarks ? `\n\nExaminer Remarks: ${examinerRemarks}` : '') }
    };

    const updated = [record, ...history].slice(0, 50);
    setHistory(updated);
    saveHistory(updated);

    const blob = new Blob([JSON.stringify({ studentInfo, result, examinerRemarks }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grading_${studentInfo.name || 'student'}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadRecord = (record: HistoryRecord) => {
    setStudentInfo(record.studentInfo);
    setResult(record.result);
    setActiveView('dashboard');
  };

  const handleDeleteRecord = (id: string) => {
    const updated = history.filter(r => r.id !== id);
    setHistory(updated);
    saveHistory(updated);
  };

  const handleSaveRemarks = () => {
    if (examinerRemarks.trim()) {
      alert("Remarks saved. Use 'Save Results' to include them in the export.");
    }
    setActiveView('dashboard');
  };

  const handleNew = () => {
    if (result || markingScheme || studentPaper) {
      if (!window.confirm("Start a new session? Current work will be cleared.")) return;
    }
    setStudentInfo({ name: '', regNo: '', program: '', year: '', courseCode: '', examDate: '' });
    setMarkingScheme(null);
    setStudentPaper(null);
    setResult(null);
    setExaminerRemarks('');
    setActiveView('dashboard');
  };

  const handlePrint = () => window.print();

  return (
    <div className="flex flex-col bg-bg-dark h-screen overflow-hidden text-ink border-4 border-gray-900 shadow-2xl">
      <TopBar
        onNew={handleNew}
        onSave={handleSave}
        onPrint={handlePrint}
        onClearResult={() => setResult(null)}
        hasResult={!!result}
        studentInfo={studentInfo}
        onStudentInfoUpdate={(updates) => setStudentInfo(prev => ({ ...prev, ...updates }))}
        history={history}
      />

      <div className="flex-1 flex min-w-0 overflow-hidden">
        <Sidebar
          activeView={activeView}
          onViewChange={setActiveView}
          onSave={handleSave}
          onHelp={() => setShowHelp(true)}
          hasResult={!!result}
        />

        <main className="flex-1 flex overflow-hidden">
          {activeView === 'dashboard' ? (
            <PostsPage history={history} onGrade={() => setActiveView('grade')} />
          ) : activeView === 'history' ? (
            <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
              <HistoryPanel
                history={history}
                onLoad={handleLoadRecord}
                onDelete={handleDeleteRecord}
              />
            </div>
          ) : activeView === 'remark' ? (
            <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
              <RemarkPanel
                remarks={examinerRemarks}
                onChange={setExaminerRemarks}
                onSave={handleSaveRemarks}
                studentName={studentInfo.name}
              />
            </div>
          ) : (
            <>
              <div className="flex-[3] flex flex-col p-4 gap-4 overflow-hidden">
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

                <div className="flex-1 flex flex-col min-h-0 bg-card rounded-3xl border border-gray-800 shadow-xl relative overflow-hidden">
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

                  <div className="absolute bottom-6 right-6 flex flex-col gap-2 items-end">
                    <AnimatePresence>
                      {studentPaper && !loading && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                          className="flex flex-col gap-2"
                        >
                          {['Pan', 'Pen', 'Text', 'Rubber', 'Select', 'Shape'].map((tool) => (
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

              <div className="w-[400px] p-4 shrink-0 overflow-hidden">
                <ResultsPanel result={result} loading={loading} onPrint={handlePrint} />
              </div>
            </>
          )}
        </main>
      </div>

      <AnimatePresence>
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      </AnimatePresence>
    </div>
  );
}
