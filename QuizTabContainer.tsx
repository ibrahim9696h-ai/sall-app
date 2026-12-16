import React from 'react';
import { QuizQuestion } from '../types/curriculum';
import { ASSESSMENT_EXAMS } from '../data/examsAndCapsules';
import { QuizBank } from './QuizBank';

interface QuizTabContainerProps {
  fallbackQuestions: QuizQuestion[];
  gradeName: string;
  selectedGradeId: string;
  selectedTerm: 1 | 2 | 3 | 'all';
  onOpenCertificate: (score: number, total: number) => void;
}

export const QuizTabContainer: React.FC<QuizTabContainerProps> = (props) => {
  return <QuizBank assessmentExams={ASSESSMENT_EXAMS} {...props} />;
};

export default QuizTabContainer;
