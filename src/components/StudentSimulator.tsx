import React, { useState, useRef, useEffect } from 'react';
import { Student, Quiz, QuizQuestion } from '../types';
import { Pen, Eraser, Trash2, Send, Lock, Eye, AlertCircle, Sparkles, CheckCircle2, User, HelpCircle, ChevronRight, Share2 } from 'lucide-react';

interface StudentSimulatorProps {
  student: Student;
  activeQuiz: Quiz | null;
  teacherCanvasData: string | null;
  onUpdateStudent: (id: string, updates: Partial<Student>) => void;
  onSendActivityLog: (studentId: string, studentName: string, type: any, message: string) => void;
  onClose: () => void;
}

export const StudentSimulator: React.FC<StudentSimulatorProps> = ({
  student,
  activeQuiz,
  teacherCanvasData,
  onUpdateStudent,
  onSendActivityLog,
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeTool, setActiveTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState('#3b82f6'); // blue for student
  const [penWidth, setPenWidth] = useState(3);
  const [studentMsg, setStudentMsg] = useState('');

  // Handle local drawing and sync
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // If the student already has custom canvas data, load it
        if (student.studentCanvasData) {
          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          };
          img.src = student.studentCanvasData;
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }
  }, [student.id]); // Reload when changing student emulator

  const saveDrawing = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL();
      onUpdateStudent(student.id, { studentCanvasData: dataUrl });
    }
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (student.isLocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);

    if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 20;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
    }
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || student.isLocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      saveDrawing();
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      onUpdateStudent(student.id, { studentCanvasData: null });
    }
  };

  // Submit quiz answer
  const handleAnswerQuiz = (questionId: string, optionIndex: number) => {
    const currentAnswers = student.quizAnswers || {};
    const updatedAnswers = { ...currentAnswers, [questionId]: String(optionIndex) };
    
    onUpdateStudent(student.id, { quizAnswers: updatedAnswers });
    
    // Check if all questions are answered in activeQuiz
    if (activeQuiz) {
      const allAnswered = activeQuiz.questions.every(q => updatedAnswers[q.id] !== undefined);
      if (allAnswered) {
        onSendActivityLog(
          student.id,
          student.name,
          'quiz_submit',
          `მოსწავლემ შეავსო ქვიზი: "${activeQuiz.title}"`
        );
        // Automatically set progress to a higher number or 100 on quiz completion
        onUpdateStudent(student.id, { 
          quizAnswers: updatedAnswers,
          progress: Math.min(100, student.progress + 15)
        });
      }
    }
  };

  // Send message to teacher
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentMsg.trim()) return;

    const text = studentMsg.trim();
    const newChat = [...(student.chatHistory || []), {
      sender: 'student' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }];

    onUpdateStudent(student.id, { chatHistory: newChat });
    setStudentMsg('');

    onSendActivityLog(
      student.id,
      student.name,
      'help',
      `მოსწავლის შეტყობინება: "${text}"`
    );
  };

  // Quick action: Ask for help
  const handleToggleHelp = () => {
    const newStatus = student.status === 'need_help' ? 'online' : 'need_help';
    onUpdateStudent(student.id, { status: newStatus });
    
    if (newStatus === 'need_help') {
      onSendActivityLog(student.id, student.name, 'help', `მოსწავლემ აწია ხელი (დახმარება სჭირდება)`);
    } else {
      onSendActivityLog(student.id, student.name, 'resolved', `დახმარების მოთხოვნა გაუქმებულია`);
    }
  };

  // Quick action: Toggle Idle
  const handleToggleIdle = () => {
    const newStatus = student.status === 'idle' ? 'online' : 'idle';
    onUpdateStudent(student.id, { status: newStatus });
    onSendActivityLog(
      student.id, 
      student.name, 
      'status_change', 
      `მოსწავლე გადავიდა რეჟიმზე: ${newStatus === 'idle' ? 'უმოქმედო' : 'აქტიური'}`
    );
  };

  // Parse teacher data
  let teacherBg = null;
  let teacherObjects: any[] = [];
  let isPresentation = false;
  let presenterName = '';
  let presenterTeacherCorrection = null;

  if (teacherCanvasData) {
    try {
      const p = JSON.parse(teacherCanvasData);
      teacherBg = p.bg;
      teacherObjects = p.objects || [];
      isPresentation = !!p.isPresentation;
      presenterName = p.presenterName || '';
      presenterTeacherCorrection = p.teacherCorrection || null;
    } catch(e) {
      teacherBg = teacherCanvasData;
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-indigo-500/20 rounded-2xl overflow-hidden shadow-xl text-slate-100 font-sans">
      
      {/* Emulator Header */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="bg-indigo-500/10 text-indigo-400 p-2 rounded-xl border border-indigo-500/20">
            <User size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm text-slate-200">{student.name}</h3>
              <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 font-semibold uppercase">სიმულატორი</span>
            </div>
            <p className="text-[10px] text-slate-500">მოსწავლის ტაბლეტის რეალური ხედი</p>
          </div>
        </div>
        
        <button 
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-lg active:scale-95 transition-all"
        >
          დახურვა
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Device lock warning */}
        {student.isLocked && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl flex items-center gap-3 animate-pulse">
            <Lock size={18} className="shrink-0" />
            <div className="text-xs leading-relaxed">
              <span className="font-bold">ტაბლეტი დაბლოკილია!</span> მასწავლებელმა დაბლოკა თქვენი ეკრანი. დაფაზე ხატვა და ქვიზებზე პასუხის გაცემა დროებით შეზღუდულია.
            </div>
          </div>
        )}

        {/* Emulator Quick Controls */}
        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 grid grid-cols-3 gap-2 text-xs">
          <button 
            onClick={handleToggleHelp}
            className={`py-2 rounded-lg font-semibold flex flex-col items-center justify-center gap-1 border transition-all active:scale-95 ${
              student.status === 'need_help'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertCircle size={14} />
            <span>ხელის აწევა</span>
          </button>
          
          <button 
            onClick={handleToggleIdle}
            className={`py-2 rounded-lg font-semibold flex flex-col items-center justify-center gap-1 border transition-all active:scale-95 ${
              student.status === 'idle'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye size={14} />
            <span>უმოქმედო</span>
          </button>
          
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-1 text-center flex flex-col justify-center items-center">
            <span className="text-[10px] text-slate-500 font-semibold">პროგრესი</span>
            <div className="flex items-center gap-1 mt-1">
              <button 
                onClick={() => onUpdateStudent(student.id, { progress: Math.max(0, student.progress - 5) })}
                className="w-5 h-5 bg-slate-800 rounded text-slate-300 flex items-center justify-center hover:bg-slate-700 active:scale-95"
              >-</button>
              <span className="font-bold font-mono text-[11px] min-w-[24px]">{student.progress}%</span>
              <button 
                onClick={() => onUpdateStudent(student.id, { progress: Math.min(100, student.progress + 5) })}
                className="w-5 h-5 bg-slate-800 rounded text-slate-300 flex items-center justify-center hover:bg-slate-700 active:scale-95"
              >+</button>
            </div>
          </div>
        </div>

        {/* Local Drawing Canvas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">ჩემი სამუშაო დაფა</span>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button 
                onClick={() => setActiveTool('pen')} 
                className={`p-1.5 rounded transition-colors ${activeTool === 'pen' ? 'bg-indigo-600/30 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                title="ფანქარი"
              >
                <Pen size={12} />
              </button>
              <button 
                onClick={() => setActiveTool('eraser')} 
                className={`p-1.5 rounded transition-colors ${activeTool === 'eraser' ? 'bg-indigo-600/30 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                title="საშლელი"
              >
                <Eraser size={12} />
              </button>
              <div className="w-px h-3 bg-slate-800 mx-1"></div>
              <button 
                onClick={clearCanvas} 
                className="p-1.5 text-rose-400 hover:text-rose-500 rounded" 
                title="გასუფთავება"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>

          <div className="relative bg-slate-950 rounded-xl border border-slate-800 shadow-inner overflow-hidden aspect-[4/3] flex items-center justify-center">
            {/* Live broadcasted content from teacher as a background guide */}
            {teacherCanvasData && !isPresentation && (
              <div className="absolute inset-0 w-full h-full p-2 z-0 mix-blend-screen opacity-30 pointer-events-none">
                {teacherBg && <img src={teacherBg} alt="Teacher Background" className="w-full h-full object-contain" />}
                {teacherObjects.map((obj: any) => (
                  <div 
                    key={obj.id} 
                    className="absolute bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[6px] rounded p-0.5"
                    style={{ 
                      left: `${(obj.x / 672) * 100}%`, 
                      top: `${(obj.y / 600) * 100}%`, 
                      width: `${(obj.width / 672) * 100}%`, 
                      height: `${(obj.height / 600) * 100}%` 
                    }}
                  >
                    {obj.type === 'presentation' ? `PPT ${obj.currentSlide}` : 'Image'}
                  </div>
                ))}
              </div>
            )}
            
            <canvas 
              ref={canvasRef}
              width={600}
              height={450}
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={stopDrawing}
              onPointerOut={stopDrawing}
              className={`absolute inset-0 w-full h-full rounded-xl touch-none z-10 ${
                student.isLocked || isPresentation
                  ? 'cursor-not-allowed' 
                  : activeTool === 'pen' 
                    ? 'cursor-crosshair' 
                    : 'cursor-cell'
              }`}
            />

            {/* Teacher Direct Corrections Overlay */}
            {student.teacherCorrectionData && !isPresentation && (
              <img 
                src={student.teacherCorrectionData} 
                alt="Teacher Corrections" 
                className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20 opacity-95" 
              />
            )}

            {student.isLocked && !isPresentation && (
              <div className="absolute inset-0 bg-slate-950/70 z-25 flex flex-col items-center justify-center text-slate-500 gap-1.5 pointer-events-none">
                <Lock size={24} className="text-slate-600" />
                <span className="text-xs">დაფა დაბლოკილია მასწავლებლის მიერ</span>
              </div>
            )}

            {/* Student Screen Presentation Overlay */}
            {isPresentation && (
              <div className="absolute inset-0 bg-slate-950/95 z-30 flex flex-col items-center justify-center p-4 text-center">
                <div className="bg-indigo-500/10 text-indigo-400 p-2.5 rounded-full border border-indigo-500/20 mb-2 animate-pulse">
                  <Share2 size={20} />
                </div>
                <h4 className="text-xs font-bold text-slate-200">{presenterName} წარადგენს ნაშრომს</h4>
                <p className="text-[9px] text-slate-500 mt-1 max-w-[200px] leading-relaxed">მასწავლებელმა გააზიარა მოსწავლის ეკრანი მთელ კლასთან.</p>
                
                {/* Board Preview */}
                <div className="mt-3 bg-slate-900 border border-slate-800 rounded-lg relative overflow-hidden w-full max-w-[200px] aspect-[4/3] flex items-center justify-center shadow-inner">
                  {teacherBg ? (
                    <img src={teacherBg} alt="Presented Student Drawing" className="w-full h-full object-contain" />
                  ) : (
                    <div className="text-[9px] text-slate-600">დაფა ცარიელია</div>
                  )}
                  {presenterTeacherCorrection && (
                    <img src={presenterTeacherCorrection} alt="Presenter Teacher Correction" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Active Quiz Answers Section */}
        {activeQuiz ? (
          <div className="bg-gradient-to-br from-indigo-950/60 to-slate-950/80 p-4 rounded-xl border border-indigo-500/20 shadow-md space-y-3">
            <div className="flex items-center gap-1.5">
              <Sparkles className="text-indigo-400 animate-pulse" size={14} />
              <h4 className="text-xs font-bold text-slate-200">აქტიური ქვიზი: {activeQuiz.title}</h4>
            </div>

            <div className="space-y-3 divide-y divide-slate-800/60">
              {activeQuiz.questions.map((q, qIndex) => {
                const answer = student.quizAnswers?.[q.id];
                return (
                  <div key={q.id} className={`pt-3 ${qIndex === 0 ? 'pt-0' : ''}`}>
                    <p className="text-xs font-medium text-slate-300 mb-2">{qIndex + 1}. {q.question}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {q.options.map((opt, optIndex) => {
                        const isSelected = answer === String(optIndex);
                        return (
                          <button
                            key={optIndex}
                            disabled={student.isLocked}
                            onClick={() => handleAnswerQuiz(q.id, optIndex)}
                            className={`px-3 py-2 rounded-lg text-left text-[11px] font-semibold border transition-all ${
                              isSelected 
                                ? 'bg-indigo-600 border-indigo-500 text-white shadow-md' 
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                            } ${student.isLocked ? 'cursor-not-allowed opacity-50' : ''}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-slate-950/20 p-4 rounded-xl border border-dashed border-slate-800 text-center py-6">
            <HelpCircle size={20} className="text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-500">ამჟამად აქტიური ქვიზები არ არის</p>
            <p className="text-[10px] text-slate-600 mt-1">როდესაც მასწავლებელი გამოაგზავნის ქვიზს, ის აქ გამოჩნდება</p>
          </div>
        )}

        {/* Direct help chat history */}
        <div className="bg-slate-950/40 rounded-xl border border-slate-800 flex flex-col h-48 overflow-hidden">
          <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300">მიწერა მასწავლებელთან</span>
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 flex flex-col">
            {student.chatHistory && student.chatHistory.length > 0 ? (
              student.chatHistory.map((chat, idx) => (
                <div 
                  key={idx} 
                  className={`max-w-[85%] text-[11px] p-2 rounded-lg ${
                    chat.sender === 'student'
                      ? 'bg-slate-900 border border-slate-800 text-slate-300 rounded-tr-none self-end'
                      : 'bg-indigo-600 text-white rounded-tl-none self-start'
                  }`}
                >
                  <p>{chat.text}</p>
                  <span className="text-[8px] text-right mt-1 opacity-50 block font-mono">{chat.time}</span>
                </div>
              ))
            ) : (
              <p className="text-[10px] text-slate-500 italic text-center my-auto">შეტყობინებები არ არის. დასვით კითხვა გაკვეთილის შესახებ.</p>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="p-2 border-t border-slate-800 bg-slate-950/60 flex gap-2">
            <input 
              type="text"
              placeholder="დაწერეთ კითხვა..."
              value={studentMsg}
              onChange={(e) => setStudentMsg(e.target.value)}
              className="flex-1 px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-600"
            />
            <button 
              type="submit" 
              disabled={!studentMsg.trim()}
              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:bg-slate-800 disabled:text-slate-600"
            >
              <Send size={12} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
