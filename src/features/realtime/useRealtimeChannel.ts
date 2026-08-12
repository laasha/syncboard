import React, { useEffect, useRef } from 'react';
import { useClassroom } from '../classroom';

/**
 * Subscribes to ntfy.sh SSE channel for the active classCode.
 * Routes incoming messages to the correct handler based on `type`.
 * Cleans up EventSource on classCode change or unmount.
 */
export function useRealtimeChannel() {
  const {
    classCode,
    senderId,
    isStudentView,
    currentStudentId,
    setStudents,
    setTeacherCanvasData,
    setGlobalLock,
    setActiveQuiz,
    setPresentingStudentId,
    handleSendActivityLog,
    playAlertSound,
    teacherCanvasData,
    globalLock,
    activeQuiz,
    presentingStudentId,
    publishMessage,
  } = useClassroom();

  // Keep handler in ref to avoid reconnecting SSE on every state change
  const handlerRef = useRef<(msg: Record<string, unknown>) => void>(() => {});

  useEffect(() => {
    handlerRef.current = (msg: Record<string, unknown>) => {
      if (isStudentView) {
        handleStudentSideMessage(msg, {
          currentStudentId,
          setTeacherCanvasData,
          setStudents,
          setGlobalLock,
          setActiveQuiz,
          setPresentingStudentId,
        });
      } else {
        handleTeacherSideMessage(msg, {
          setStudents,
          handleSendActivityLog,
          playAlertSound,
          teacherCanvasData,
          globalLock,
          activeQuiz,
          presentingStudentId,
          publishMessage,
        });
      }
    };
  });

  useEffect(() => {
    if (!classCode) return;

    const topic = `sb-class-${classCode.toLowerCase()}`;
    const eventSource = new EventSource(`https://ntfy.sh/${topic}/sse`);

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as { message: string };
        const msg = JSON.parse(payload.message) as Record<string, unknown>;

        // Ignore own messages
        if (msg.senderId === senderId) return;

        handlerRef.current(msg);
      } catch {
        // Ignore malformed SSE events
      }
    };

    return () => {
      eventSource.close();
    };
  }, [classCode, senderId]);
}

// ---------------------------------------------------------------------------
// Student-side message handler (messages FROM teacher)
// ---------------------------------------------------------------------------

interface StudentHandlerDeps {
  currentStudentId: string | null;
  setTeacherCanvasData: React.Dispatch<React.SetStateAction<string | null>>;
  setStudents: React.Dispatch<React.SetStateAction<import('../../types').Student[]>>;
  setGlobalLock: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveQuiz: React.Dispatch<React.SetStateAction<import('../../types').Quiz | null>>;
  setPresentingStudentId: React.Dispatch<React.SetStateAction<string | null>>;
}

function handleStudentSideMessage(msg: Record<string, unknown>, deps: StudentHandlerDeps) {
  const { currentStudentId, setTeacherCanvasData, setStudents, setGlobalLock, setActiveQuiz, setPresentingStudentId } = deps;

  switch (msg.type) {
    case 'teacher_canvas':
      setTeacherCanvasData(msg.canvasData as string);
      break;

    case 'teacher_correction':
      if (msg.targetStudentId === currentStudentId) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === currentStudentId
              ? { ...s, teacherCorrectionData: msg.canvasData as string | null }
              : s
          )
        );
      }
      break;

    case 'teacher_lock':
      if (msg.targetStudentId === 'global') {
        setGlobalLock(msg.isLocked as boolean);
      } else if (msg.targetStudentId === currentStudentId) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === currentStudentId ? { ...s, isLocked: msg.isLocked as boolean } : s
          )
        );
      }
      break;

    case 'teacher_quiz_activate':
      setActiveQuiz(msg.quiz as import('../../types').Quiz);
      break;

    case 'teacher_quiz_deactivate':
      setActiveQuiz(null);
      break;

    case 'teacher_clear_canvas':
      if (msg.targetStudentId === currentStudentId) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === currentStudentId
              ? { ...s, studentCanvasData: null, teacherCorrectionData: null }
              : s
          )
        );
      }
      break;

    case 'teacher_present':
      setPresentingStudentId(msg.presentingStudentId as string | null);
      break;

    case 'teacher_chat':
      if (msg.targetStudentId === currentStudentId) {
        setStudents((prev) =>
          prev.map((s) => {
            if (s.id !== currentStudentId) return s;
            const newChat = [
              ...(s.chatHistory || []),
              { sender: 'teacher' as const, text: msg.text as string, time: msg.time as string },
            ];
            return { ...s, chatHistory: newChat };
          })
        );
      }
      break;
  }
}

// ---------------------------------------------------------------------------
// Teacher-side message handler (messages FROM students)
// ---------------------------------------------------------------------------

interface TeacherHandlerDeps {
  setStudents: React.Dispatch<React.SetStateAction<import('../../types').Student[]>>;
  handleSendActivityLog: (
    studentId: string,
    studentName: string,
    type: import('../../types').ClassActivityLog['type'],
    message: string
  ) => void;
  playAlertSound: () => void;
  teacherCanvasData: string | null;
  globalLock: boolean;
  activeQuiz: import('../../types').Quiz | null;
  presentingStudentId: string | null;
  publishMessage: (message: Record<string, unknown>) => Promise<void>;
}

function handleTeacherSideMessage(msg: Record<string, unknown>, deps: TeacherHandlerDeps) {
  const {
    setStudents,
    handleSendActivityLog,
    playAlertSound,
    teacherCanvasData,
    globalLock,
    activeQuiz,
    presentingStudentId,
    publishMessage,
  } = deps;

  switch (msg.type) {
    case 'student_join': {
      const studentId = msg.studentId as string;
      const studentName = msg.studentName as string;

      setStudents((prev) => {
        if (prev.some((s) => s.id === studentId)) return prev;
        handleSendActivityLog(studentId, studentName, 'student_join', 'შემოვიდა კლასში.');
        playAlertSound();
        return [
          ...prev,
          {
            id: studentId,
            name: studentName,
            status: 'online' as const,
            progress: 0,
            drawingType: Math.floor(Math.random() * 5),
            isLocked: false,
            quizAnswers: {},
            chatHistory: [],
            studentCanvasData: null,
            teacherCorrectionData: null,
          },
        ];
      });

      // Sync current class state to the newly joined student
      if (teacherCanvasData) {
        publishMessage({ type: 'teacher_canvas', canvasData: teacherCanvasData });
      }
      if (globalLock) {
        publishMessage({ type: 'teacher_lock', targetStudentId: 'global', isLocked: true });
      }
      if (activeQuiz) {
        publishMessage({ type: 'teacher_quiz_activate', quiz: activeQuiz });
      }
      if (presentingStudentId) {
        publishMessage({ type: 'teacher_present', presentingStudentId });
      }
      break;
    }

    case 'student_canvas':
      setStudents((prev) =>
        prev.map((s) =>
          s.id === (msg.studentId as string) ? { ...s, studentCanvasData: msg.canvasData as string } : s
        )
      );
      break;

    case 'student_status': {
      const sid = msg.studentId as string;
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== sid) return s;
          const newStatus = msg.status as string;
          if (newStatus === 'need_help' && s.status !== 'need_help') {
            handleSendActivityLog(s.id, s.name, 'help', 'მოსწავლემ აწია ხელი (დახმარება სჭირდება)');
            playAlertSound();
          } else if (newStatus === 'online' && s.status === 'need_help') {
            handleSendActivityLog(s.id, s.name, 'resolved', 'დახმარების მოთხოვნა გაუქმებულია');
          } else if (newStatus === 'idle' && s.status !== 'idle') {
            handleSendActivityLog(s.id, s.name, 'status_change', 'გადავიდა უმოქმედო რეჟიმში');
          } else if (newStatus === 'online' && s.status === 'idle') {
            handleSendActivityLog(s.id, s.name, 'status_change', 'დაუბრუნდა აქტიურ მუშაობას');
          }
          return { ...s, status: newStatus as import('../../types').Student['status'], progress: msg.progress as number };
        })
      );
      break;
    }

    case 'student_quiz':
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== (msg.studentId as string)) return s;
          handleSendActivityLog(s.id, s.name, 'quiz_submit', 'შეავსო ქვიზი');
          return {
            ...s,
            quizAnswers: msg.answers as Record<string, string>,
            progress: Math.min(100, s.progress + 15),
          };
        })
      );
      break;

    case 'student_chat':
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== (msg.studentId as string)) return s;
          handleSendActivityLog(s.id, s.name, 'help', `მოსწავლის შეტყობინება: "${msg.text}"`);
          playAlertSound();
          const newChat = [
            ...(s.chatHistory || []),
            { sender: 'student' as const, text: msg.text as string, time: msg.time as string },
          ];
          return { ...s, chatHistory: newChat };
        })
      );
      break;
  }
}
