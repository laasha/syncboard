import React from 'react';
import { Student } from '../types';
import { Hand, UserCheck, Clock, MonitorOff, Lock, Maximize2, User, Share2 } from 'lucide-react';

interface StudentThumbProps {
  student: Student;
  isGlobalLock: boolean;
  onSpotlight: (id: string) => void;
  onToggleLock: (id: string) => void;
  isSpotlighted: boolean;
  teacherCanvasData?: string | null;
  presentingStudentId?: string | null;
  onOpenSimulator?: (id: string) => void;
}

const statusConfig = {
  active: { color: 'bg-emerald-500', icon: UserCheck, text: 'აქტიური' },
  idle: { color: 'bg-amber-400', icon: Clock, text: 'უმოქმედო' },
  need_help: { color: 'bg-rose-500', icon: Hand, text: 'დახმარება სჭირდება' },
  offline: { color: 'bg-gray-400', icon: MonitorOff, text: 'ოფლაინ' },
};

export const StudentThumb: React.FC<StudentThumbProps> = ({ 
  student, 
  isGlobalLock, 
  onSpotlight, 
  onToggleLock,
  isSpotlighted,
  teacherCanvasData,
  presentingStudentId,
  onOpenSimulator
}) => {
  const status = statusConfig[student.status];
  const Icon = status.icon;
  const locked = isGlobalLock || student.isLocked;

  // Simulate different drawing outputs based on drawingType
  const renderDrawing = () => {
    if (student.status === 'offline') return null;
    
    switch(student.drawingType) {
      case 0: return <path d="M10 50 Q 30 10 50 50 T 90 50" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 1: return <path d="M20 20 L 80 80 M 20 80 L 80 20" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 2: return <circle cx="50" cy="50" r="30" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 3: return <rect x="20" y="20" width="60" height="60" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 4: return <path d="M10 80 C 40 10, 65 10, 95 80 S 150 150, 180 80" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      default: return null;
    }
  };

  // Parse teacher data
  let parsedBg = null;
  let parsedObjects: any[] = [];
  let isParsedCanvas = false;
  let parsedTeacherCorrection = null;
  
  if (teacherCanvasData) {
     try {
        const p = JSON.parse(teacherCanvasData);
        parsedBg = p.bg;
        parsedObjects = p.objects || [];
        parsedTeacherCorrection = p.teacherCorrection || null;
        isParsedCanvas = true;
     } catch(e) {
        parsedBg = teacherCanvasData;
        isParsedCanvas = true;
     }
  }

  return (
    <div 
      className={`group relative flex flex-col pt-2 pb-1 px-2 rounded-xl border transition-all duration-200 overflow-hidden cursor-pointer
      ${presentingStudentId === student.id 
        ? 'ring-2 ring-emerald-500 border-emerald-500 shadow-md bg-emerald-50/10' 
        : isSpotlighted 
          ? 'ring-2 ring-indigo-500 border-indigo-500 shadow-md scale-105 z-10' 
          : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-sm'}`}
      onClick={(e) => {
        e.stopPropagation();
        onSpotlight(student.id);
      }}
    >
      {/* Header Info */}
      <div className="flex items-center justify-between mb-1.5 z-10 relative">
        <span 
          className="text-xs font-semibold text-slate-800 truncate pr-2 flex-1 group-hover:text-indigo-600 transition-colors flex items-center gap-1"
          title={student.name}
        >
          {student.name}
          {presentingStudentId === student.id && (
            <Share2 size={10} className="text-emerald-500 animate-pulse" title="წარადგენს ნაშრომს" />
          )}
        </span>
        <div className="flex items-center space-x-1.5 shrink-0">
          {student.status !== 'offline' && (
            <div className="text-[10px] font-bold text-slate-400 mr-1">{student.progress}%</div>
          )}
          {locked && <Lock size={12} className="text-rose-500 cursor-help drop-shadow-sm" title="ეკრანი დაბლოკილია" />}
          <div className={`w-2.5 h-2.5 rounded-full shadow-sm ring-1 ring-white ${status.color}`} title={status.text} />
        </div>
      </div>
      
      {/* Progress Bar Mini */}
      {student.status !== 'offline' && (
        <div className="h-1 w-full bg-slate-100 rounded-full mb-2 z-10 relative overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-1000 ${
              student.progress > 80 ? 'bg-emerald-400' : 
              student.progress > 40 ? 'bg-indigo-400' : 'bg-amber-400'
            }`} 
            style={{ width: `${student.progress}%` }} 
          />
        </div>
      )}
      
      {/* Canvas Area */}
      <div className="relative flex-1 bg-gray-50 rounded border border-gray-100 flex items-center justify-center min-h-[60px] overflow-hidden">
        {student.status === 'offline' ? (
          <MonitorOff size={16} className="text-gray-300" />
        ) : (
          <>
            {isParsedCanvas ? (
               <div className={`absolute inset-0 w-full h-full p-1 z-0 mix-blend-multiply ${locked ? 'opacity-30' : 'opacity-90'} overflow-hidden relative flex items-center justify-center`}>
                 {parsedBg && <img src={parsedBg} alt="Teacher Canvas" className="absolute w-full h-full object-contain" />}
                 
                 {/* Student's own drawing on top of teacher background */}
                 {student.studentCanvasData ? (
                   <img src={student.studentCanvasData} alt={`${student.name} Drawing`} className="absolute inset-0 w-full h-full object-contain z-5" />
                 ) : (
                   <svg viewBox="0 0 100 100" className={`absolute inset-0 w-full h-full p-2 z-5 text-slate-700`}>
                     {renderDrawing()}
                   </svg>
                 )}

                 {parsedTeacherCorrection && (
                   <img src={parsedTeacherCorrection} alt="Teacher Corrections" className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10 opacity-90" />
                 )}
                 {parsedObjects.map((obj: any) => (
                    <div 
                      key={obj.id} 
                      className="absolute rounded border border-indigo-200 shadow-sm flex items-center justify-center bg-white/80 overflow-hidden text-center backdrop-blur-sm"
                      style={{ 
                        left: `${(obj.x / 672) * 100}%`, 
                        top: `${(obj.y / 600) * 100}%`, 
                        width: `${(obj.width / 672) * 100}%`, 
                        height: `${(obj.height / 600) * 100}%`,
                        fontSize: '6px'
                      }}
                    >
                      {obj.type === 'presentation' ? (
                         <span className="font-bold text-indigo-700 opacity-80 leading-none">
                           PPT<br/>{obj.currentSlide}
                         </span>
                      ) : (
                         <img src={obj.src} className="w-full h-full object-contain mix-blend-multiply" />
                      )}
                    </div>
                 ))}
               </div>
            ) : (
              <>
                {student.studentCanvasData ? (
                  <img src={student.studentCanvasData} alt={`${student.name} Drawing`} className="absolute inset-0 w-full h-full object-contain" />
                ) : (
                  <svg viewBox="0 0 100 100" className={`w-full h-full p-2 z-0 ${locked ? 'text-gray-300 opacity-20' : 'text-slate-700'}`}>
                    {renderDrawing()}
                  </svg>
                )}
                {student.teacherCorrectionData && (
                  <img 
                    src={student.teacherCorrectionData} 
                    alt={`${student.name} Corrections`} 
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10 opacity-90" 
                  />
                )}
              </>
            )}
            
            {teacherCanvasData && !locked && (
               <div className="absolute top-1 right-1 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm opacity-90 pointer-events-none z-10 flex items-center gap-1">
                 <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div> LIVE
               </div>
            )}
            
            {locked && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="bg-rose-100/80 p-2 rounded-full backdrop-blur-sm shadow-sm ring-1 ring-rose-200">
                  <Lock size={16} className="text-rose-600" />
                </div>
              </div>
            )}
          </>
        )}
        
        {/* Overlay Actions on Hover */}
        <div className="absolute inset-0 bg-white/95 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all flex flex-col items-center justify-center gap-2 backdrop-blur-sm z-20">
          <button 
            onClick={(e) => { e.stopPropagation(); onSpotlight(student.id); }}
            className="text-[10px] font-bold bg-indigo-50 text-indigo-700 w-28 py-2 rounded-lg hover:bg-indigo-100 flex items-center justify-center gap-1.5 transition-colors active:scale-95 shadow-sm border border-indigo-100"
          >
            <Maximize2 size={11} /> ფოკუსი
          </button>
          
          <button 
            onClick={(e) => { 
                e.stopPropagation(); 
                if (onOpenSimulator) onOpenSimulator(student.id);
            }}
            className="text-[10px] font-bold bg-violet-600 text-white w-28 py-2 rounded-lg hover:bg-violet-750 flex items-center justify-center gap-1.5 transition-colors active:scale-95 shadow-sm"
          >
            <User size={11} /> სიმულაცია
          </button>
          
          <button 
            onClick={(e) => { 
                e.stopPropagation(); 
                if (!isGlobalLock) onToggleLock(student.id); 
            }}
            disabled={isGlobalLock}
            className={`text-[10px] font-bold w-28 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors active:scale-95 shadow-sm ${
              isGlobalLock 
                ? 'bg-rose-50 text-rose-400 cursor-not-allowed border border-rose-100'
                : student.isLocked 
                  ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 border border-rose-200' 
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
            title={isGlobalLock ? 'კლასი გლობალურად დაბლოკილია' : 'სტუდენტის ეკრანის დაბლოკვა'}
          >
            <Lock size={11} /> {isGlobalLock ? 'ბლოკი' : student.isLocked ? 'განბლოკვა' : 'დაბლოკვა'}
          </button>
        </div>
      </div>
      
      {/* Needs Help Indicator */}
      {student.status === 'need_help' && (
        <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none transform translate-x-2 -translate-y-2">
          <div className="absolute inset-0 bg-rose-500 rounded-full animate-ping opacity-20"></div>
        </div>
      )}
    </div>
  );
};
