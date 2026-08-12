import { useCallback } from 'react';
import { useClassroom } from '../classroom';
import type { Student, Quiz, ClassActivityLog } from '../../types';

/**
 * Teacher-side action handlers: lock, spotlight, quiz lifecycle,
 * canvas correction, presentation, student connection, etc.
 *
 * Consumes and dispatches through ClassroomProvider context.
 */
export function useTeacherActions() {
  const {
    students,
    setStudents,
    globalLock,
    setGlobalLock,
    setSpotlightId,
    quizzes,
    setQuizzes,
    activeQuiz,
    setActiveQuiz,
    setSimulatorStudentId,
    setActiveTab,
    classCode,
    setNewStudentName,
    teacherCanvasData,
    presentingStudentId,
    setPresentingStudentId,
    handleSendSystemNotification,
    handleSendActivityLog,
    playAlertSound,
    publishMessage,
    isStudentView,
  } = useClassroom();

  // --- Global / individual lock ---
  const handleToggleGlobalLock = useCallback(() => {
    const nextLock = !globalLock;
    setGlobalLock(nextLock);
    handleSendSystemNotification(
      `კლასი გლობალურად ${nextLock ? 'დაიბლოკა. მოსწავლეების ეკრანები შეჩერებულია' : 'განბლოკდა'}.`
    );
    publishMessage({
      type: 'teacher_lock',
      targetStudentId: 'global',
      isLocked: nextLock,
    });
  }, [globalLock, setGlobalLock, handleSendSystemNotification, publishMessage]);

  const handleToggleStudentLock = useCallback(
    (id: string) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          const nextLock = !s.isLocked;
          handleSendActivityLog(s.id, s.name, 'status_change', `ეკრანი ${nextLock ? 'დაიბლოკა' : 'განბლოკდა'}.`);
          publishMessage({ type: 'teacher_lock', targetStudentId: id, isLocked: nextLock });
          return { ...s, isLocked: nextLock };
        })
      );
    },
    [setStudents, handleSendActivityLog, publishMessage]
  );

  // --- Spotlight ---
  const handleSpotlight = useCallback(
    (id: string) => {
      setSpotlightId((prev) => {
        const nextId = prev === id ? null : id;
        if (nextId) {
          const s = students.find((item) => item.id === nextId);
          handleSendSystemNotification(`ფოკუსირება მოსწავლეზე: ${s?.name || nextId}.`);
        } else {
          handleSendSystemNotification('ფოკუსირება გაუქმდა.');
        }
        return nextId;
      });
    },
    [students, setSpotlightId, handleSendSystemNotification]
  );

  // --- Push task ---
  const handlePushTask = useCallback(() => {
    handleSendSystemNotification('ახალი მათემატიკური დავალება გაეგზავნა ყველა მოსწავლის ტაბლეტს.');
    // TODO: Replace alert() with toast notification (Phase D)
    alert('ახალი დავალება გაეგზავნა 20-ივე ტაბლეტს. მოსწავლეებს ახლა დამოუკიდებლად შეუძლიათ მუშაობა ამ დავალებაზე.');
  }, [handleSendSystemNotification]);

  // --- Connect student (manual from modal) ---
  const handleConnectStudent = useCallback(
    (name: string) => {
      if (!name.trim()) return;
      const newStudent: Student = {
        id: `std-${students.length + 1}`,
        name: name.trim(),
        status: 'online',
        progress: 0,
        drawingType: Math.floor(Math.random() * 5),
        isLocked: false,
        quizAnswers: {},
        chatHistory: [],
        studentCanvasData: null,
        teacherCorrectionData: null,
      };
      setStudents((prev) => [...prev, newStudent]);
      setNewStudentName('');
      handleSendSystemNotification(`მოსწავლე ${newStudent.name} დაუკავშირდა კლასს კოდით ${classCode}.`);
      handleSendActivityLog(newStudent.id, newStudent.name, 'student_join', 'შემოვიდა კლასში.');
      playAlertSound();
    },
    [students.length, classCode, setStudents, setNewStudentName, handleSendSystemNotification, handleSendActivityLog, playAlertSound]
  );

  // --- Copy join link ---
  const handleCopyLink = useCallback(() => {
    const joinUrl = `${window.location.origin}?role=student&code=${classCode}`;
    navigator.clipboard.writeText(joinUrl);
  }, [classCode]);

  // --- Teacher canvas correction ---
  const handleStudentCanvasUpdate = useCallback(
    (studentId: string, canvasData: string | null) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          publishMessage({ type: 'teacher_correction', targetStudentId: studentId, canvasData });
          return { ...s, teacherCorrectionData: canvasData };
        })
      );
    },
    [setStudents, publishMessage]
  );

  // --- Clear student canvas remotely ---
  const handleClearStudentCanvasRemotely = useCallback(
    (studentId: string) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          handleSendActivityLog(s.id, s.name, 'status_change', 'მასწავლებელმა გაასუფთავა მოსწავლის დაფა დისტანციურად.');
          publishMessage({ type: 'teacher_clear_canvas', targetStudentId: studentId });
          return { ...s, studentCanvasData: null, teacherCorrectionData: null };
        })
      );
    },
    [setStudents, handleSendActivityLog, publishMessage]
  );

  // --- Presentation toggle ---
  const handleTogglePresentation = useCallback(
    (studentId: string) => {
      setPresentingStudentId((prev) => {
        const nextId = prev === studentId ? null : studentId;
        const student = students.find((s) => s.id === studentId);
        if (nextId) {
          if (prev && prev !== studentId) {
            const prevStudent = students.find((s) => s.id === prev);
            handleSendActivityLog(prev, prevStudent?.name || prev, 'presentation_stop', 'დაასრულა ეკრანის პრეზენტაცია.');
          }
          handleSendSystemNotification(`მოსწავლე ${student?.name || studentId} წარადგენს თავის ეკრანს მთელ კლასთან.`);
          handleSendActivityLog(studentId, student?.name || studentId, 'presentation_start', 'დაიწყო ეკრანის პრეზენტაცია.');
        } else {
          handleSendSystemNotification('პრეზენტაციის რეჟიმი დასრულდა.');
          handleSendActivityLog(studentId, student?.name || studentId, 'presentation_stop', 'დაასრულა ეკრანის პრეზენტაცია.');
        }
        publishMessage({ type: 'teacher_present', presentingStudentId: nextId });
        return nextId;
      });
    },
    [students, setPresentingStudentId, handleSendSystemNotification, handleSendActivityLog, publishMessage]
  );

  // --- Student update handler (from simulator + student view) ---
  const handleUpdateStudent = useCallback(
    (id: string, updates: Partial<Student>) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;

          if (updates.status === 'need_help' && s.status !== 'need_help') {
            playAlertSound();
          }

          // Student view: publish updates over ntfy.sh
          if (isStudentView) {
            if ('studentCanvasData' in updates) {
              publishMessage({ type: 'student_canvas', studentId: id, canvasData: updates.studentCanvasData });
            }
            if ('status' in updates || 'progress' in updates) {
              publishMessage({
                type: 'student_status',
                studentId: id,
                status: updates.status || s.status,
                progress: updates.progress !== undefined ? updates.progress : s.progress,
              });
            }
            if ('quizAnswers' in updates) {
              publishMessage({ type: 'student_quiz', studentId: id, answers: updates.quizAnswers });
            }
            if (updates.chatHistory && updates.chatHistory.length > (s.chatHistory?.length || 0)) {
              const lastMsg = updates.chatHistory[updates.chatHistory.length - 1];
              if (lastMsg.sender === 'student') {
                publishMessage({ type: 'student_chat', studentId: id, text: lastMsg.text, time: lastMsg.time });
              }
            }
          }

          return { ...s, ...updates };
        })
      );
    },
    [setStudents, playAlertSound, isStudentView, publishMessage]
  );

  // --- Quiz actions ---
  const handleAddQuiz = useCallback(
    (quiz: Quiz) => {
      setQuizzes((prev) => [...prev, quiz]);
    },
    [setQuizzes]
  );

  const handleDeleteQuiz = useCallback(
    (id: string) => {
      setQuizzes((prev) => prev.filter((q) => q.id !== id));
    },
    [setQuizzes]
  );

  const handleActivateQuiz = useCallback(
    (id: string) => {
      setStudents((prev) => prev.map((s) => ({ ...s, quizAnswers: {} })));
      setQuizzes((prev) => prev.map((q) => ({ ...q, isActive: q.id === id })));

      const quiz = quizzes.find((q) => q.id === id);
      if (quiz) {
        setActiveQuiz({ ...quiz, isActive: true });
        handleSendSystemNotification(`გაეშვა ახალი ქვიზი მთელ კლასში: "${quiz.title}".`);
        publishMessage({ type: 'teacher_quiz_activate', quiz: { ...quiz, isActive: true } });
        setActiveTab('quizzes');
      }
    },
    [quizzes, setStudents, setQuizzes, setActiveQuiz, handleSendSystemNotification, publishMessage, setActiveTab]
  );

  const handleDeactivateQuiz = useCallback(() => {
    if (activeQuiz) {
      handleSendSystemNotification(`ქვიზი "${activeQuiz.title}" დასრულდა.`);
      setActiveQuiz(null);
      setQuizzes((prev) => prev.map((q) => ({ ...q, isActive: false })));
      publishMessage({ type: 'teacher_quiz_deactivate' });
    }
  }, [activeQuiz, handleSendSystemNotification, setActiveQuiz, setQuizzes, publishMessage]);

  // --- Open simulator ---
  const handleOpenSimulator = useCallback(
    (id: string) => {
      setSimulatorStudentId(id);
      setActiveTab('student_simulator');
    },
    [setSimulatorStudentId, setActiveTab]
  );

  return {
    handleToggleGlobalLock,
    handleToggleStudentLock,
    handleSpotlight,
    handlePushTask,
    handleConnectStudent,
    handleCopyLink,
    handleStudentCanvasUpdate,
    handleClearStudentCanvasRemotely,
    handleTogglePresentation,
    handleUpdateStudent,
    handleAddQuiz,
    handleDeleteQuiz,
    handleActivateQuiz,
    handleDeactivateQuiz,
    handleOpenSimulator,
  } as const;
}
