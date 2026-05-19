export interface QuestionResult {
  q: number;
  score: string;
  feedback: string;
}

export interface ExtractedInfo {
  name: string;
  regNo: string;
  program: string;
  year: string;
  courseCode: string;
  examDate: string;
}

export interface GradingResult {
  total_score: string;
  grade: string;
  questions: QuestionResult[];
  feedback: string;
  extracted_info?: ExtractedInfo;
  error?: boolean;
  message?: string;
}

export interface StudentInfo {
  name: string;
  regNo: string;
  program: string;
  year: string;
  courseCode: string;
  examDate: string;
}

export interface HistoryRecord {
  id: string;
  date: string;
  studentInfo: StudentInfo;
  result: GradingResult;
}

export type ActiveView = 'dashboard' | 'grade' | 'remark' | 'history';
