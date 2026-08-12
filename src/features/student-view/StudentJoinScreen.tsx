import { motion } from 'motion/react';
import { Activity, ChevronRight } from 'lucide-react';
import { useClassroom } from '../classroom';
import type { Student } from '../../types';

/**
 * Student onboarding screen — enter class code + name to join.
 * Shown when `?role=student` is in URL but no sessionStorage student ID exists.
 */
export function StudentJoinScreen() {
  const {
    classCode,
    setClassCode,
    urlClassCode,
    newStudentName,
    setNewStudentName,
    setStudents,
    setCurrentStudentId,
    setCurrentStudentName,
    publishMessage,
  } = useClassroom();

  const handleStudentJoin = (name: string) => {
    if (!name.trim() || !classCode.trim()) return;
    const studentId = `std-ext-${Math.random().toString(36).substring(2, 9)}`;
    sessionStorage.setItem('sb_student_id', studentId);
    sessionStorage.setItem('sb_student_name', name.trim());
    setCurrentStudentId(studentId);
    setCurrentStudentName(name.trim());

    const newStudent: Student = {
      id: studentId,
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

    setStudents([newStudent]);

    publishMessage({
      type: 'student_join',
      studentId,
      studentName: name.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans text-slate-100 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#1e1b4b,transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,#0f172a,transparent_60%)] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="inline-flex bg-gradient-to-br from-indigo-500 to-violet-600 p-4 rounded-2xl shadow-lg shadow-indigo-500/20 border border-indigo-400/20 mb-2">
            <Activity className="text-white animate-pulse" size={32} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 to-indigo-300 bg-clip-text text-transparent">
            SyncBoard
          </h1>
          <p className="text-sm text-slate-400">ინოვაციური სასწავლო სივრცე</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              კლასის კოდი
            </label>
            <input
              type="text"
              readOnly={!!urlClassCode}
              placeholder="მაგ: SB-1234"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
              className={`w-full px-4 py-3 bg-slate-950 border rounded-2xl text-sm font-mono tracking-widest text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors ${
                urlClassCode ? 'opacity-70 cursor-not-allowed border-slate-800' : 'border-slate-800'
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              თქვენი სახელი
            </label>
            <input
              type="text"
              autoFocus
              placeholder="მაგ: მარიამი, ნიკოლოზი..."
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && newStudentName.trim() && handleStudentJoin(newStudentName)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            onClick={() => handleStudentJoin(newStudentName)}
            disabled={!newStudentName.trim() || !classCode.trim()}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-750 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-indigo-950/45 border border-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
          >
            <span>კლასში შესვლა</span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="text-center">
          <p className="text-[10px] text-slate-500">
            სწრაფი და სინქრონული კავშირი მასწავლებლის დაფასთან რეალურ დროში.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
