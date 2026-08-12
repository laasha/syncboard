import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import QRCode from 'qrcode';
import type { Student, Quiz, ClassActivityLog } from '../../types';
import { MOCK_STUDENTS } from '../../mockData';
import { INITIAL_QUIZZES } from '../quiz/quizSeedData';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useAudioAlert } from '../../hooks/useAudioAlert';
import { useActivityLog } from '../activity-log';

// ---------------------------------------------------------------------------
// Context Shape
// ---------------------------------------------------------------------------

interface ClassroomContextValue {
  // Students
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  displayedStudents: Student[];

  // Filters & selection
  statusFilter: 'all' | 'need_help' | 'idle';
  setStatusFilter: React.Dispatch<React.SetStateAction<'all' | 'need_help' | 'idle'>>;
  spotlightId: string | null;
  setSpotlightId: React.Dispatch<React.SetStateAction<string | null>>;
  spotlightedStudent: Student | null;
  simulatorStudentId: string | null;
  setSimulatorStudentId: React.Dispatch<React.SetStateAction<string | null>>;
  selectedSimulatorStudent: Student;

  // Class controls
  globalLock: boolean;
  setGlobalLock: React.Dispatch<React.SetStateAction<boolean>>;
  isBroadcasting: boolean;
  setIsBroadcasting: React.Dispatch<React.SetStateAction<boolean>>;
  teacherCanvasData: string | null;
  setTeacherCanvasData: React.Dispatch<React.SetStateAction<string | null>>;
  presentingStudentId: string | null;
  setPresentingStudentId: React.Dispatch<React.SetStateAction<string | null>>;

  // Timer
  timeLeft: number;
  setTimeLeft: React.Dispatch<React.SetStateAction<number>>;
  formatTime: (seconds: number) => string;

  // Stats
  activeCount: number;
  helpCount: number;
  classProgress: number;
  broadcastData: string | null;

  // Connection
  classCode: string;
  setClassCode: React.Dispatch<React.SetStateAction<string>>;
  qrCodeDataUrl: string;
  isConnectModalOpen: boolean;
  setIsConnectModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  copied: boolean;
  setCopied: React.Dispatch<React.SetStateAction<boolean>>;
  newStudentName: string;
  setNewStudentName: React.Dispatch<React.SetStateAction<string>>;

  // Tabs
  activeTab: 'ai_assistant' | 'quizzes' | 'activity_logs' | 'student_simulator';
  setActiveTab: React.Dispatch<React.SetStateAction<'ai_assistant' | 'quizzes' | 'activity_logs' | 'student_simulator'>>;

  // Quiz
  quizzes: Quiz[];
  setQuizzes: React.Dispatch<React.SetStateAction<Quiz[]>>;
  activeQuiz: Quiz | null;
  setActiveQuiz: React.Dispatch<React.SetStateAction<Quiz | null>>;

  // Logs
  logs: ClassActivityLog[];
  setLogs: React.Dispatch<React.SetStateAction<ClassActivityLog[]>>;

  // Activity log helpers
  handleSendSystemNotification: (message: string) => void;
  handleSendActivityLog: (
    studentId: string,
    studentName: string,
    type: ClassActivityLog['type'],
    message: string
  ) => void;

  // Audio
  playAlertSound: () => void;

  // Student view identifiers
  isStudentView: boolean;
  urlClassCode: string;
  currentStudentId: string | null;
  setCurrentStudentId: React.Dispatch<React.SetStateAction<string | null>>;
  currentStudentName: string;
  setCurrentStudentName: React.Dispatch<React.SetStateAction<string>>;
  senderId: string;

  // Realtime messaging
  publishMessage: (message: Record<string, unknown>) => Promise<void>;

  // Reset
  handleResetClass: () => void;
}

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface ClassroomProviderProps {
  children: React.ReactNode;
}

export function ClassroomProvider({ children }: ClassroomProviderProps) {
  const playAlertSound = useAudioAlert();

  // --- URL parsing ---
  const queryParams = useMemo(
    () => new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''),
    []
  );
  const isStudentView = queryParams.get('role') === 'student';
  const urlClassCode = queryParams.get('code') || '';

  // --- Students ---
  const [students, setStudents] = useLocalStorage<Student[]>(
    'sb_students',
    MOCK_STUDENTS.map((s) => ({
      ...s,
      quizAnswers: {},
      chatHistory: [],
      studentCanvasData: null,
      teacherCorrectionData: null,
    }))
  );

  // --- Filters & selection ---
  const [statusFilter, setStatusFilter] = useState<'all' | 'need_help' | 'idle'>('all');
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [simulatorStudentId, setSimulatorStudentId] = useState<string | null>('std-1');

  // --- Class controls ---
  const [globalLock, setGlobalLock] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [teacherCanvasData, setTeacherCanvasData] = useState<string | null>(null);
  const [presentingStudentId, setPresentingStudentId] = useState<string | null>(null);

  // --- Timer ---
  const [timeLeft, setTimeLeft] = useState(600);
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timerId = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timerId);
  }, [timeLeft]);

  const formatTime = useCallback((seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }, []);

  // --- Tabs ---
  const [activeTab, setActiveTab] = useState<
    'ai_assistant' | 'quizzes' | 'activity_logs' | 'student_simulator'
  >('ai_assistant');

  // --- Quizzes ---
  const [quizzes, setQuizzes] = useLocalStorage<Quiz[]>('sb_quizzes', INITIAL_QUIZZES);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);

  // --- Logs ---
  const [logs, setLogs] = useLocalStorage<ClassActivityLog[]>('sb_logs', [
    {
      id: 'log-init',
      type: 'system',
      message: 'SyncBoard მართვის სისტემა ჩაიტვირთა წარმატებით. კლასი მზად არის სამუშაოდ.',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    },
  ]);

  const { handleSendSystemNotification, handleSendActivityLog } = useActivityLog(setLogs);

  // --- Connection ---
  const [classCode, setClassCode] = useState(() => {
    if (isStudentView && urlClassCode) return urlClassCode.toUpperCase();
    return `SB-${Math.floor(1000 + Math.random() * 9000)}`;
  });

  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  useEffect(() => {
    const generateQrCode = async () => {
      try {
        const joinUrl = `${window.location.origin}?role=student&code=${classCode}`;
        const url = await QRCode.toDataURL(joinUrl, {
          width: 300,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        setQrCodeDataUrl(url);
      } catch (err) {
        console.error('Failed to generate QR code:', err);
      }
    };
    generateQrCode();
  }, [classCode]);

  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');

  // --- Student view session ---
  const [currentStudentId, setCurrentStudentId] = useState<string | null>(() => {
    return typeof window !== 'undefined' ? sessionStorage.getItem('sb_student_id') : null;
  });
  const [currentStudentName, setCurrentStudentName] = useState(() => {
    return typeof window !== 'undefined' ? sessionStorage.getItem('sb_student_name') || '' : '';
  });
  const [senderId] = useState(() => Math.random().toString(36).substring(2, 11));

  // --- Realtime publish ---
  const publishMessage = useCallback(
    async (message: Record<string, unknown>) => {
      if (!classCode) return;
      const topic = `sb-class-${classCode.toLowerCase()}`;
      try {
        await fetch(`https://ntfy.sh/${topic}`, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ ...message, senderId }),
        });
      } catch (e) {
        console.error('Failed to publish message:', e);
      }
    },
    [classCode, senderId]
  );

  // --- Simulation interval ---
  useEffect(() => {
    const intervalId = setInterval(() => {
      setStudents((prev) =>
        prev.map((student) => {
          if (student.status === 'offline' || student.isLocked || globalLock || student.id === simulatorStudentId) {
            return student;
          }

          const rand = Math.random();
          const newStudent = { ...student };

          if (rand > 0.9 && newStudent.progress < 100) {
            const added = Math.floor(Math.random() * 8) + 2;
            newStudent.progress = Math.min(100, newStudent.progress + added);
            if (newStudent.progress === 100) {
              handleSendActivityLog(newStudent.id, newStudent.name, 'progress_update', 'მოსწავლემ დაასრულა დავალება 100%-ით!');
            }
          }

          if (rand > 0.96 && newStudent.status !== 'need_help') {
            newStudent.status = 'need_help';
            handleSendActivityLog(newStudent.id, newStudent.name, 'help', 'მოსწავლემ აწია ხელი (დახმარება სჭირდება)');
            playAlertSound();
          }

          if (rand < 0.04 && newStudent.status === 'idle') {
            newStudent.status = 'online';
            handleSendActivityLog(newStudent.id, newStudent.name, 'status_change', 'დაუბრუნდა აქტიურ მუშაობას');
          }

          if (rand > 0.04 && rand < 0.08 && newStudent.status === 'online') {
            newStudent.status = 'idle';
            handleSendActivityLog(newStudent.id, newStudent.name, 'status_change', 'გადავიდა უმოქმედო რეჟიმში');
          }

          // Background quiz answering simulation
          if (activeQuiz && newStudent.quizAnswers) {
            const unanswered = activeQuiz.questions.filter((q) => newStudent.quizAnswers![q.id] === undefined);
            if (unanswered.length > 0 && Math.random() > 0.7) {
              const targetQuestion = unanswered[Math.floor(Math.random() * unanswered.length)];
              let chosenOption = targetQuestion.correctOptionIndex;
              if (Math.random() > 0.8) {
                const incorrectOptions = targetQuestion.options.map((_, i) => i).filter((i) => i !== targetQuestion.correctOptionIndex);
                chosenOption = incorrectOptions[Math.floor(Math.random() * incorrectOptions.length)];
              }
              const newAnswers = { ...newStudent.quizAnswers, [targetQuestion.id]: String(chosenOption) };
              newStudent.quizAnswers = newAnswers;

              const allAnswered = activeQuiz.questions.every((q) => newAnswers[q.id] !== undefined);
              if (allAnswered) {
                handleSendActivityLog(newStudent.id, newStudent.name, 'quiz_submit', `შეავსო ქვიზი: "${activeQuiz.title}"`);
                newStudent.progress = Math.min(100, newStudent.progress + 15);
              }
            }
          }

          return newStudent;
        })
      );
    }, 4500);

    return () => clearInterval(intervalId);
  }, [activeQuiz, simulatorStudentId, globalLock, setStudents, handleSendActivityLog, playAlertSound]);

  // --- Broadcast teacher canvas ---
  useEffect(() => {
    if (!isStudentView && isBroadcasting && teacherCanvasData) {
      publishMessage({ type: 'teacher_canvas', canvasData: teacherCanvasData });
    }
  }, [teacherCanvasData, isBroadcasting, isStudentView, publishMessage]);

  // --- Reset ---
  const handleResetClass = useCallback(() => {
    if (
      window.confirm(
        'ნამდვილად გსურთ მონაცემების საწყის მდგომარეობაში დაბრუნება (ყველა ნახატის, ახალი მოსწავლის და ქვიზების წაშლა)?'
      )
    ) {
      localStorage.removeItem('sb_students');
      localStorage.removeItem('sb_quizzes');
      localStorage.removeItem('sb_logs');
      setStudents(
        MOCK_STUDENTS.map((s) => ({
          ...s,
          quizAnswers: {},
          chatHistory: [],
          studentCanvasData: null,
          teacherCorrectionData: null,
        }))
      );
      setQuizzes(INITIAL_QUIZZES);
      setLogs([
        {
          id: 'log-init',
          type: 'system',
          message: 'SyncBoard მართვის სისტემა ჩაიტვირთა წარმატებით. კლასი მზად არის სამუშაოდ.',
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        },
      ]);
      setSpotlightId(null);
      setPresentingStudentId(null);
      setActiveQuiz(null);
      handleSendSystemNotification('მონაცემები წარმატებით გადაიტვირთა საწყის ეტაპზე.');
    }
  }, [setStudents, setQuizzes, setLogs, handleSendSystemNotification]);

  // --- Computed values ---
  const spotlightedStudent = useMemo(() => students.find((s) => s.id === spotlightId) ?? null, [students, spotlightId]);
  const selectedSimulatorStudent = useMemo(() => students.find((s) => s.id === simulatorStudentId) ?? students[0], [students, simulatorStudentId]);
  const activeCount = useMemo(() => students.filter((s) => s.status !== 'offline').length, [students]);
  const helpCount = useMemo(() => students.filter((s) => s.status === 'need_help').length, [students]);
  const classProgress = useMemo(
    () => (students.length > 0 ? Math.round(students.reduce((acc, curr) => acc + curr.progress, 0) / students.length) : 0),
    [students]
  );

  const presentingStudent = useMemo(() => students.find((s) => s.id === presentingStudentId), [students, presentingStudentId]);
  const broadcastData = useMemo(() => {
    if (presentingStudentId) {
      return JSON.stringify({
        bg: presentingStudent?.studentCanvasData || null,
        objects: [],
        isPresentation: true,
        presenterName: presentingStudent?.name,
        teacherCorrection: presentingStudent?.teacherCorrectionData || null,
      });
    }
    return isBroadcasting ? teacherCanvasData : null;
  }, [presentingStudentId, presentingStudent, isBroadcasting, teacherCanvasData]);

  const displayedStudents = useMemo(
    () => students.filter((s) => (statusFilter === 'all' ? true : s.status === statusFilter)),
    [students, statusFilter]
  );

  // --- Context value (memoized to prevent unnecessary re-renders) ---
  const value = useMemo<ClassroomContextValue>(
    () => ({
      students,
      setStudents,
      displayedStudents,
      statusFilter,
      setStatusFilter,
      spotlightId,
      setSpotlightId,
      spotlightedStudent,
      simulatorStudentId,
      setSimulatorStudentId,
      selectedSimulatorStudent,
      globalLock,
      setGlobalLock,
      isBroadcasting,
      setIsBroadcasting,
      teacherCanvasData,
      setTeacherCanvasData,
      presentingStudentId,
      setPresentingStudentId,
      timeLeft,
      setTimeLeft,
      formatTime,
      activeCount,
      helpCount,
      classProgress,
      broadcastData,
      classCode,
      setClassCode,
      qrCodeDataUrl,
      isConnectModalOpen,
      setIsConnectModalOpen,
      copied,
      setCopied,
      newStudentName,
      setNewStudentName,
      activeTab,
      setActiveTab,
      quizzes,
      setQuizzes,
      activeQuiz,
      setActiveQuiz,
      logs,
      setLogs,
      handleSendSystemNotification,
      handleSendActivityLog,
      playAlertSound,
      isStudentView,
      urlClassCode,
      currentStudentId,
      setCurrentStudentId,
      currentStudentName,
      setCurrentStudentName,
      senderId,
      publishMessage,
      handleResetClass,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps — intentionally broad deps for context stability
    [
      students, displayedStudents, statusFilter, spotlightId, spotlightedStudent,
      simulatorStudentId, selectedSimulatorStudent, globalLock, isBroadcasting,
      teacherCanvasData, presentingStudentId, timeLeft, activeCount, helpCount,
      classProgress, broadcastData, classCode, qrCodeDataUrl, isConnectModalOpen,
      copied, newStudentName, activeTab, quizzes, activeQuiz, logs,
      currentStudentId, currentStudentName, senderId, isStudentView, urlClassCode,
      publishMessage, handleResetClass, handleSendSystemNotification, handleSendActivityLog,
      playAlertSound, formatTime,
    ]
  );

  return <ClassroomContext.Provider value={value}>{children}</ClassroomContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useClassroom(): ClassroomContextValue {
  const ctx = useContext(ClassroomContext);
  if (!ctx) {
    throw new Error('useClassroom must be used within a ClassroomProvider');
  }
  return ctx;
}
