export interface QuestionResult {
  q: number;
  score: string;
  feedback: string;
}

export interface GradingResult {
  total_score: string;
  grade: string;
  questions: QuestionResult[];
  feedback: string;
}

export interface StudentInfo {
  name: string;
  regNo: string;
  program: string;
  year: string;
  courseCode: string;
  examDate: string;
}
