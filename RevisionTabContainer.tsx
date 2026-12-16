import React from 'react';
import { EXAM_CAPSULES } from '../data/examsAndCapsules';
import { FinalRevision } from './FinalRevision';

interface RevisionTabContainerProps {
  selectedGradeId: string;
}

export const RevisionTabContainer: React.FC<RevisionTabContainerProps> = ({
  selectedGradeId
}) => {
  return <FinalRevision capsules={EXAM_CAPSULES} selectedGradeId={selectedGradeId} />;
};

export default RevisionTabContainer;
