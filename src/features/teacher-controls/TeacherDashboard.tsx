import { motion, AnimatePresence } from 'motion/react';
import {
  Activity, Timer, LayoutGrid, Users, QrCode, Lock, Unlock,
  Send, Settings, RefreshCw, Bot, Award, User, X, Copy, Check,
} from 'lucide-react';

import { useClassroom } from '../classroom';
import { useRealtimeChannel } from '../realtime';
import { useTeacherActions } from '../teacher-controls';
import { AuthGate } from '../auth';
import { TeacherBoard } from '../../components/TeacherBoard';
import { StudentThumb } from '../../components/StudentThumb';
import { AIAssistantPanel } from '../../components/AIAssistantPanel';
import { QuizEngine } from '../../components/QuizEngine';
import { ActivityFeed } from '../../components/ActivityFeed';
import { StudentSimulator } from '../../components/StudentSimulator';


/**
 * Teacher dashboard — the full classroom management UI.
 * Composes: Header, Teacher Board, Student Grid, Tabbed Control Panel, Connect Modal.
 */
export function TeacherDashboard() {
  // Subscribe to realtime ntfy.sh events
  useRealtimeChannel();

  const {
    students,
    displayedStudents,
    statusFilter,
    setStatusFilter,
    spotlightId,
    setSpotlightId,
    spotlightedStudent,
    selectedSimulatorStudent,
    setSimulatorStudentId,
    globalLock,
    isBroadcasting,
    setIsBroadcasting,
    setTeacherCanvasData,
    presentingStudentId,
    timeLeft,
    formatTime,
    activeCount,
    helpCount,
    classProgress,
    broadcastData,
    classCode,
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
    activeQuiz,
    logs,
    setLogs,
    handleSendSystemNotification,
    handleSendActivityLog,
    handleResetClass,
  } = useClassroom();

  const {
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
  } = useTeacherActions();

  const onCopyLink = () => {
    handleCopyLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AuthGate>
      <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100 overflow-hidden select-none">

      {/* Top Header Navigation */}
      <header className="h-16 bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between border-b border-slate-800 shrink-0 z-20 gap-2 shadow-lg">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="bg-gradient-to-br from-indigo-500 to-violet-600 p-2 rounded-xl flex shrink-0 shadow-lg shadow-indigo-500/20 border border-indigo-400/20">
              <Activity className="text-white drop-shadow" size={18} strokeWidth={2.5} />
            </div>
            <h1 className="font-bold text-base md:text-lg tracking-tight truncate hidden sm:block text-slate-100 font-sans">
              SyncBoard <span className="text-indigo-400 font-normal ml-0.5">კოპილოტი</span>
            </h1>
          </div>

          <div className="hidden xl:flex items-center gap-3 bg-slate-950/80 border border-slate-800/80 px-3 py-1.5 rounded-full shrink-0 shadow-inner mt-0.5">
            <span className="text-xs font-semibold text-slate-300">მათემატიკა 101</span>
            <div className="flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse shadow-sm shadow-emerald-400"></span>
              {activeCount}/{students.length} ონლაინ
            </div>
            {helpCount > 0 && (
              <div
                onClick={() => setStatusFilter('need_help')}
                className="flex items-center gap-1.5 text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full cursor-pointer hover:bg-rose-500/20 transition-colors border border-rose-500/20 shadow-sm"
                title="გაფილტვრა - დახმარება სჭირდება"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></div>
                {helpCount} ითხოვს დახმარებას
              </div>
            )}
          </div>
        </div>

        {/* Center: Timer & Progress */}
        <div className="hidden md:flex items-center gap-4 bg-slate-950/40 py-1.5 px-4 rounded-full border border-slate-800 shadow-sm shrink-0">
          <div className="flex items-center gap-2 text-slate-300 font-bold font-mono text-sm">
            <Timer size={16} className={timeLeft < 60 ? 'text-rose-500 animate-pulse' : 'text-indigo-400'} />
            <span className={timeLeft < 60 ? 'text-rose-500' : ''}>{formatTime(timeLeft)}</span>
          </div>
          <div className="h-4 w-px bg-slate-800"></div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300 font-semibold w-28 lg:w-36">
            <span className="shrink-0 tracking-tight text-slate-500">პროგრესი:</span>
            <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden shadow-inner border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500 ease-out relative"
                style={{ width: `${classProgress}%` }}
              >
                <div className="absolute inset-0 bg-white/20 w-full animate-pulse"></div>
              </div>
            </div>
            <span className="shrink-0 text-[10px] text-slate-400 font-mono w-6 text-right">{classProgress}%</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsConnectModalOpen(true)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 lg:px-4 lg:py-2 rounded-xl text-xs font-bold border border-slate-700 shadow-sm transition-all duration-200 active:scale-95"
          >
            <QrCode size={14} className="text-indigo-400" />
            <span className="hidden sm:inline">კავშირი (QR)</span>
          </button>

          <button
            onClick={handleToggleGlobalLock}
            className={`flex items-center gap-1.5 px-3 py-1.5 lg:px-4 lg:py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              globalLock
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-lg shadow-rose-950/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
          >
            {globalLock ? <Lock size={14} className="animate-pulse" /> : <Unlock size={14} />}
            <span className="hidden sm:inline">{globalLock ? 'კლასის განბლოკვა' : 'კლასის დაბლოკვა'}</span>
          </button>

          <button
            onClick={handlePushTask}
            className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-750 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-lg shadow-indigo-950/30 border border-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap active:scale-95"
          >
            <Send size={14} strokeWidth={2.5} />
            დავალება
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left Side: Teacher's Main Board Focus */}
        <div className="w-full lg:w-[42%] xl:w-[44%] p-4 flex flex-col shrink-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h2 className="text-sm flex items-center gap-2 font-bold text-slate-300 tracking-wide">
              <LayoutGrid size={16} className="text-indigo-400" />
              მასწავლებლის მთავარი დაფა
            </h2>
            <button
              onClick={() => setIsBroadcasting(!isBroadcasting)}
              className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 font-bold border transition-colors ${
                isBroadcasting
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
              }`}
            >
              <Settings size={12} className={isBroadcasting ? 'animate-spin-slow text-emerald-400' : ''} />
              {isBroadcasting ? 'ეკრანის გაზიარება ჩართულია' : 'ეკრანის გაზიარება'}
            </button>
          </div>

          <div className="flex-1 min-h-0">
            <TeacherBoard
              spotlightedStudent={spotlightedStudent}
              onClearSpotlight={() => setSpotlightId(null)}
              slideMode={!spotlightedStudent}
              isBroadcasting={isBroadcasting}
              onCanvasUpdate={setTeacherCanvasData}
              onStudentCanvasUpdate={handleStudentCanvasUpdate}
              onClearStudentCanvasRemotely={handleClearStudentCanvasRemotely}
              presentingStudentId={presentingStudentId}
              onTogglePresentation={handleTogglePresentation}
            />
          </div>
        </div>

        {/* Center Side: Student Monitoring Grid */}
        <div className="flex-1 bg-slate-900/40 border-x border-slate-800/80 flex flex-col min-w-0">
          <div className="px-5 py-3 border-b border-slate-800/60 flex items-center justify-between bg-slate-900/20 shrink-0">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <Users size={14} className="text-indigo-400" />
              მოსწავლეების მონიტორინგის პანელი
            </h3>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetClass}
                className="text-[10px] font-bold text-slate-400 hover:text-rose-400 flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-800 hover:border-rose-950 bg-slate-950 hover:bg-rose-950/20 transition-all active:scale-95 cursor-pointer"
                title="მონაცემების საწყის მდგომარეობაში დაბრუნება"
              >
                <RefreshCw size={11} />
                <span>გადატვირთვა</span>
              </button>
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-950 p-1 rounded-lg border border-slate-850 shadow-inner">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${statusFilter === 'all' ? 'bg-slate-800 text-slate-200' : 'hover:bg-slate-900'}`}
                >
                  ყველა
                </button>
                <button
                  onClick={() => setStatusFilter('need_help')}
                  className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 ${statusFilter === 'need_help' ? 'bg-rose-950/50 text-rose-400' : 'hover:bg-slate-900 text-slate-400'}`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> დახმარება
                </button>
                <button
                  onClick={() => setStatusFilter('idle')}
                  className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 ${statusFilter === 'idle' ? 'bg-amber-950/50 text-amber-400' : 'hover:bg-slate-900 text-slate-400'}`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div> უმოქმედო
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 scroll-smooth">
            <motion.div layout="position" className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
              <AnimatePresence>
                {displayedStudents.map((student) => (
                  <motion.div
                    key={student.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                  >
                    <StudentThumb
                      student={student}
                      isGlobalLock={globalLock}
                      isSpotlighted={spotlightId === student.id}
                      onSpotlight={handleSpotlight}
                      onToggleLock={handleToggleStudentLock}
                      teacherCanvasData={broadcastData}
                      presentingStudentId={presentingStudentId}
                      onOpenSimulator={handleOpenSimulator}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>

        {/* Right Side: Tabbed Control Center & Panels */}
        <div className="w-[30%] lg:w-[28%] xl:w-[25%] p-4 bg-slate-950 flex flex-col shrink-0 gap-3 border-l border-slate-900">

          {/* Tab Selection buttons */}
          <div className="grid grid-cols-4 bg-slate-900 p-1 rounded-xl border border-slate-800 text-slate-400 shrink-0">
            <button
              onClick={() => setActiveTab('ai_assistant')}
              className={`py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
                activeTab === 'ai_assistant'
                  ? 'bg-slate-800 text-indigo-400 font-bold shadow-md'
                  : 'hover:text-slate-200'
              }`}
              title="AI ასისტენტი"
            >
              <Bot size={16} />
              <span className="text-[9px] font-sans">AI ასისტ.</span>
            </button>

            <button
              onClick={() => setActiveTab('quizzes')}
              className={`py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
                activeTab === 'quizzes'
                  ? 'bg-slate-800 text-indigo-400 font-bold shadow-md'
                  : 'hover:text-slate-200'
              }`}
              title="ქვიზები"
            >
              <Award size={16} />
              <span className="text-[9px] font-sans">ქვიზი</span>
            </button>

            <button
              onClick={() => setActiveTab('activity_logs')}
              className={`py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
                activeTab === 'activity_logs'
                  ? 'bg-slate-800 text-indigo-400 font-bold shadow-md'
                  : 'hover:text-slate-200'
              }`}
              title="ლოგები"
            >
              <Activity size={16} />
              <span className="text-[9px] font-sans">ლოგები</span>
            </button>

            <button
              onClick={() => setActiveTab('student_simulator')}
              className={`py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
                activeTab === 'student_simulator'
                  ? 'bg-slate-800 text-indigo-400 font-bold shadow-md'
                  : 'hover:text-slate-200'
              }`}
              title="მოსწავლის ხედის სიმულატორი"
            >
              <User size={16} />
              <span className="text-[9px] font-sans">მოსწავლე</span>
            </button>
          </div>

          {/* Render Active Panel */}
          <div className="flex-1 min-h-0">
            {activeTab === 'ai_assistant' && (
              <AIAssistantPanel
                students={students}
                onAddQuiz={handleAddQuiz}
                onSendSystemNotification={handleSendSystemNotification}
              />
            )}

            {activeTab === 'quizzes' && (
              <QuizEngine
                quizzes={quizzes}
                activeQuiz={activeQuiz}
                students={students}
                onAddQuiz={handleAddQuiz}
                onDeleteQuiz={handleDeleteQuiz}
                onActivateQuiz={handleActivateQuiz}
                onDeactivateQuiz={handleDeactivateQuiz}
                onSendSystemNotification={handleSendSystemNotification}
              />
            )}

            {activeTab === 'activity_logs' && (
              <ActivityFeed
                logs={logs}
                onClearLogs={() => setLogs([])}
                onSpotlightStudent={handleSpotlight}
              />
            )}

            {activeTab === 'student_simulator' &&
              (selectedSimulatorStudent ? (
                <StudentSimulator
                  student={selectedSimulatorStudent}
                  activeQuiz={activeQuiz}
                  teacherCanvasData={broadcastData}
                  onUpdateStudent={handleUpdateStudent}
                  onSendActivityLog={handleSendActivityLog}
                  onClose={() => setSimulatorStudentId(null)}
                />
              ) : (
                <div className="h-full bg-slate-900/40 border border-slate-800 rounded-2xl flex flex-col items-center justify-center p-6 text-center text-slate-500">
                  <User size={24} className="text-slate-600 mb-2 animate-bounce" />
                  <p className="text-xs font-semibold">მოსწავლე არ არის შერჩეული</p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    დააწკაპუნეთ ნებისმიერი მოსწავლის ბარათზე და აირჩიეთ &quot;სიმულაცია&quot;
                  </p>
                  <div className="w-full mt-5">
                    <label className="text-[10px] text-slate-400 font-bold block mb-1">სწრაფი არჩევა</label>
                    <select
                      onChange={(e) => setSimulatorStudentId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-850 rounded-lg text-xs text-slate-300"
                    >
                      <option value="">აირჩიეთ მოსწავლე...</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Connect & QR Code Modal */}
      <AnimatePresence>
        {isConnectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-slate-900/90 border border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl backdrop-blur-xl relative"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <QrCode size={20} className="animate-pulse" />
                  <div>
                    <h3 className="font-bold text-sm tracking-wide">კლასთან დაკავშირება</h3>
                    <p className="text-[10px] text-indigo-200/90">ახალი მოსწავლეების შემოსვლა გაკვეთილზე</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsConnectModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* QR Code & Join Code Panel */}
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="bg-white p-4 rounded-2xl shadow-inner border border-slate-200 w-40 h-40 flex items-center justify-center relative group">
                    {qrCodeDataUrl ? (
                      <img src={qrCodeDataUrl} alt="Class Join QR Code" className="w-full h-full object-contain" />
                    ) : (
                      <div className="flex items-center justify-center text-slate-400 text-xs">
                        <RefreshCw size={20} className="animate-spin text-indigo-500 mr-2" />
                        <span>იტვირთება QR კოდი...</span>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 max-w-[250px] leading-relaxed">
                    მოსწავლეებს შეუძლიათ დაასკანერონ ეს კოდი ტაბლეტის კამერით, რათა მყისიერად შემოვიდნენ გაკვეთილზე.
                  </p>
                </div>

                {/* Join code display */}
                <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">კლასის კოდი</span>
                    <span className="text-xl font-extrabold text-slate-200 tracking-wider font-mono">{classCode}</span>
                  </div>
                  <button
                    onClick={onCopyLink}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-xs font-bold border border-indigo-500/20 active:scale-95 transition-all"
                  >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copied ? 'დაკოპირდა' : 'ბმულის კოპირება'}</span>
                  </button>
                </div>

                <div className="h-px bg-slate-800" />

                {/* Simulation: Add student */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300">მოსწავლის დაკავშირების სიმულატორი</h4>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    ჩაწერეთ სახელი ახალი მოსწავლის შემოსასვლელად (სადემონსტრაციოდ).
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="მაგ: ანდრია, მარიამი..."
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && newStudentName.trim() && handleConnectStudent(newStudentName)}
                      className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                    <button
                      onClick={() => handleConnectStudent(newStudentName)}
                      disabled={!newStudentName.trim()}
                      className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-750 text-white font-bold text-xs px-4 rounded-xl active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      შემოსვლა
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </AuthGate>
  );
}
