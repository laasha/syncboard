import React from 'react';
import { ClassroomProvider, useClassroom } from './features/classroom';
import { TeacherDashboard } from './features/teacher-controls';
import { StudentView } from './features/student-view';

function AppContent() {
  const { isStudentView } = useClassroom();

  if (isStudentView) {
    return <StudentView />;
  }

  return <TeacherDashboard />;
}

export default function App() {
  return (
    <ClassroomProvider>
      <AppContent />
    </ClassroomProvider>
  );
}
