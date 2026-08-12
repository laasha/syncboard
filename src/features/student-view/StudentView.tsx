import { useClassroom } from '../classroom';
import { useRealtimeChannel } from '../realtime';
import { StudentJoinScreen } from './StudentJoinScreen';
import { StudentDashboard } from './StudentDashboard';

/**
 * Root component for student-side views.
 * Routes between join screen and connected dashboard.
 */
export function StudentView() {
  // Activate realtime SSE subscription
  useRealtimeChannel();

  const { currentStudentId } = useClassroom();

  if (!currentStudentId) {
    return <StudentJoinScreen />;
  }

  return <StudentDashboard />;
}
