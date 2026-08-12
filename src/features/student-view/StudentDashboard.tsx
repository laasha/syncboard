import { useClassroom } from '../classroom';
import { useTeacherActions } from '../teacher-controls';
import { StudentSimulator } from '../../components/StudentSimulator';

/**
 * Connected student dashboard — shows the whiteboard, quiz, and chat interface.
 * Renders after student has successfully joined via StudentJoinScreen.
 */
export function StudentDashboard() {
  const {
    students,
    currentStudentId,
    setCurrentStudentId,
    setCurrentStudentName,
    activeQuiz,
    broadcastData,
    handleSendActivityLog,
  } = useClassroom();

  const { handleUpdateStudent } = useTeacherActions();

  const currentStudent = students.find((s) => s.id === currentStudentId) || students[0];

  return (
    <div className="min-h-screen bg-slate-950 p-4 font-sans text-slate-100 flex items-center justify-center">
      <div className="w-full max-w-4xl h-[calc(100vh-2rem)]">
        <StudentSimulator
          student={currentStudent}
          activeQuiz={activeQuiz}
          teacherCanvasData={broadcastData}
          onUpdateStudent={handleUpdateStudent}
          onSendActivityLog={handleSendActivityLog}
          onClose={() => {
            if (window.confirm('ნამდვილად გსურთ კლასიდან გასვლა?')) {
              sessionStorage.removeItem('sb_student_id');
              sessionStorage.removeItem('sb_student_name');
              setCurrentStudentId(null);
              setCurrentStudentName('');
            }
          }}
        />
      </div>
    </div>
  );
}
