import React, { useState, useRef, useEffect } from 'react';
import { Pen, Eraser, Type, MousePointer2, Image as ImageIcon, Undo, Trash2, X, AlertCircle, FilePlus, FileText, ChevronLeft, ChevronRight, File, Share2, Square, Circle, Minus, Download } from 'lucide-react';
import { Student } from '../types';

interface TeacherBoardProps {
  spotlightedStudent: Student | null;
  onClearSpotlight: () => void;
  slideMode: boolean; // true = Teacher pushing task, false = Monitoring
  isBroadcasting: boolean;
  onCanvasUpdate?: (data: string) => void;
  onStudentCanvasUpdate?: (studentId: string, data: string | null) => void;
  onClearStudentCanvasRemotely?: (studentId: string) => void;
  presentingStudentId?: string | null;
  onTogglePresentation?: (studentId: string) => void;
}

export type BoardObject = {
  id: string;
  type: 'image' | 'presentation';
  src?: string;
  filename?: string;
  slideCount?: number;
  currentSlide?: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

const InteractableObject = ({ obj, activeTool, isSelected, onSelect, onUpdate, onRemove }: any) => {
  const startDrag = (e: React.PointerEvent) => {
    if (activeTool !== 'select') return;
    e.stopPropagation();
    onSelect();
    
    let startX = e.clientX;
    let startY = e.clientY;
    let initialX = obj.x;
    let initialY = obj.y;

    const onMove = (moveEvent: PointerEvent) => {
      onUpdate(obj.id, {
        x: initialX + (moveEvent.clientX - startX),
        y: initialY + (moveEvent.clientY - startY)
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    onSelect();
    let startX = e.clientX;
    let startY = e.clientY;
    let initialW = obj.width;
    let initialH = obj.height;

    const onMove = (moveEvent: PointerEvent) => {
      onUpdate(obj.id, {
        width: Math.max(50, initialW + (moveEvent.clientX - startX)),
        height: Math.max(50, initialH + (moveEvent.clientY - startY))
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div 
      style={{ left: obj.x, top: obj.y, width: obj.width, height: obj.height }}
      className={`absolute z-30 transition-shadow ${activeTool === 'select' ? 'cursor-move' : ''} ${isSelected ? 'ring-2 ring-indigo-500 shadow-xl' : 'hover:ring-2 hover:ring-indigo-300'}`}
      onPointerDown={startDrag}
    >
       {obj.type === 'image' && (
         <img src={obj.src} alt="Uploaded" className="w-full h-full object-contain bg-white rounded shadow-sm border border-slate-200 pointer-events-none" draggable={false} />
       )}
       {obj.type === 'presentation' && (
         <div className="w-full h-full bg-white rounded-lg shadow-sm border border-indigo-200 flex flex-col overflow-hidden pointer-events-none">
            <div className="bg-gradient-to-r from-indigo-50 to-white px-3 py-2 border-b border-indigo-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-indigo-500 shrink-0" />
                <span className="text-xs font-semibold text-slate-700 truncate max-w-[150px]">{obj.filename}</span>
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center bg-slate-50 border-b border-slate-100 relative overflow-hidden">
               {/* Decorative background grid for slide */}
               <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=')] opacity-30" />
               <span className="text-4xl font-bold text-slate-300 relative z-10 drop-shadow-sm">
                 Slide {obj.currentSlide}
               </span>
            </div>
         </div>
       )}
       {isSelected && activeTool === 'select' && (
          <>
             <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm border border-slate-200 p-1.5 flex flex-row items-center justify-center gap-1 rounded-lg shadow-lg" onPointerDown={e => e.stopPropagation()}>
                {obj.type === 'presentation' && (
                  <>
                     <button title="წინა სლაიდი" className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 active:scale-95 transition-all" onClick={() => onUpdate(obj.id, { currentSlide: Math.max(1, obj.currentSlide - 1) })}><ChevronLeft size={16}/></button>
                     <span className="text-xs font-bold text-slate-600 px-2 min-w-[50px] text-center">{obj.currentSlide} / {obj.slideCount}</span>
                     <button title="შემდეგი სლაიდი" className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 active:scale-95 transition-all mr-2" onClick={() => onUpdate(obj.id, { currentSlide: Math.min(obj.slideCount, obj.currentSlide + 1) })}><ChevronRight size={16}/></button>
                     <div className="w-px h-4 bg-slate-200 mx-1"></div>
                  </>
                )}
                <button title="წაშლა" onClick={() => onRemove(obj.id)} className="p-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 active:scale-95 transition-all">
                  <Trash2 size={16} />
                </button>
             </div>
             
             {/* Resize Handle */}
             <div onPointerDown={startResize} className="absolute -bottom-2 -right-2 w-5 h-5 bg-indigo-600 rounded-full cursor-nwse-resize shadow-md border-2 border-white z-40 hover:scale-110 active:bg-indigo-700 transition-colors" />
          </>
       )}
    </div>
  )
}

export const TeacherBoard: React.FC<TeacherBoardProps> = ({ 
  spotlightedStudent, 
  onClearSpotlight,
  slideMode,
  isBroadcasting,
  onCanvasUpdate,
  onStudentCanvasUpdate,
  onClearStudentCanvasRemotely,
  presentingStudentId,
  onTogglePresentation
}) => {
  const [activeTool, setActiveTool] = useState('pen');
  const [penColor, setPenColor] = useState('#4f46e5'); // indigo
  const [penWidth, setPenWidth] = useState(4);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [boardObjects, setBoardObjects] = useState<BoardObject[]>([]);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, []);
  const teacherPrivateCanvasRef = useRef<string | null>(null);
  const teacherPrivateObjectsRef = useRef<BoardObject[]>([]);
  const prevSpotlightedIdRef = useRef<string | null>(null);
  const startPosRef = useRef({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  // Helper to draw simulated student drawings
  const drawMockDrawingToCanvas = (ctx: CanvasRenderingContext2D, type: number, w: number, h: number) => {
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const sx = (val: number) => (val / 100) * w;
    const sy = (val: number) => (val / 100) * h;
    
    if (type === 0) {
      ctx.moveTo(sx(10), sy(50));
      ctx.quadraticCurveTo(sx(30), sy(10), sx(50), sy(50));
      ctx.quadraticCurveTo(sx(70), sy(90), sx(90), sy(50));
      ctx.stroke();
    } else if (type === 1) {
      ctx.moveTo(sx(20), sy(20));
      ctx.lineTo(sx(80), sy(80));
      ctx.moveTo(sx(20), sy(80));
      ctx.lineTo(sx(80), sy(20));
      ctx.stroke();
    } else if (type === 2) {
      ctx.arc(sx(50), sy(50), sx(30), 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === 3) {
      ctx.rect(sx(20), sy(20), sx(60), sx(60));
      ctx.stroke();
    } else if (type === 4) {
      ctx.moveTo(sx(10), sy(80));
      ctx.bezierCurveTo(sx(40), sy(10), sx(65), sy(10), sx(95), sy(80));
      ctx.stroke();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentId = spotlightedStudent?.id || null;
    const prevId = prevSpotlightedIdRef.current;
    if (currentId === prevId) return;

    if (currentId !== null && prevId === null) {
      // Transitioning from Teacher Private Board to Spotlight Mode
      // 1. Save teacher's private board
      teacherPrivateCanvasRef.current = canvas.toDataURL();
      teacherPrivateObjectsRef.current = boardObjects;
      
      // 2. Clear canvas & objects for spotlight mode
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setBoardObjects([]);
      setHistory([]);

      // 3. Load student's existing teacher corrections (if any)
      if (spotlightedStudent && spotlightedStudent.teacherCorrectionData) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = spotlightedStudent.teacherCorrectionData;
      }
    } else if (currentId === null && prevId !== null) {
      // Transitioning from Spotlight Mode back to Teacher Private Board
      // 1. Clear canvas & objects
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setBoardObjects(teacherPrivateObjectsRef.current);
      setHistory([]);

      // 2. Restore teacher's private board canvas drawing
      if (teacherPrivateCanvasRef.current) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = teacherPrivateCanvasRef.current;
      }
    } else if (currentId !== null && prevId !== null && currentId !== prevId) {
      // Transitioning from one student spotlight to another student spotlight
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setBoardObjects([]);
      setHistory([]);

      if (spotlightedStudent && spotlightedStudent.teacherCorrectionData) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = spotlightedStudent.teacherCorrectionData;
      }
    }

    prevSpotlightedIdRef.current = currentId;
  }, [spotlightedStudent?.id]);
  const updateTeacherCanvas = () => {
    if (onCanvasUpdate && canvasRef.current) {
      onCanvasUpdate(JSON.stringify({
        bg: canvasRef.current.toDataURL(),
        objects: boardObjects
      }));
    }
  };

  useEffect(() => {
    updateTeacherCanvas();
  }, [boardObjects]);

  const saveState = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        setHistory(prev => {
          const newHist = [...prev, ctx.getImageData(0, 0, canvas.width, canvas.height)];
          if (newHist.length > 20) newHist.shift(); // keep last 20
          return newHist;
        });
      }
    }
  };

  const undo = () => {
    if (history.length > 0) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const prevState = history[history.length - 1];
          ctx.putImageData(prevState, 0, 0);
          setHistory(prev => prev.slice(0, -1));
          if (spotlightedStudent && onStudentCanvasUpdate) {
            onStudentCanvasUpdate(spotlightedStudent.id, canvas.toDataURL());
          } else {
            updateTeacherCanvas();
          }
        }
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          const max = 300;
          if (w > max || h > max) {
            const ratio = Math.min(max / w, max / h);
            w *= ratio;
            h *= ratio;
          }
          setBoardObjects(prev => [...prev, {
            id: Math.random().toString(),
            type: 'image',
            src: event.target?.result as string,
            x: 100, y: 100, width: w, height: h
          }]);
          setActiveTool('select');
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      setBoardObjects(prev => [...prev, {
        id: Math.random().toString(),
        type: 'presentation',
        filename: file.name,
        slideCount: Math.floor(Math.random() * 10) + 5,
        currentSlide: 1,
        x: 100, y: 100, width: 400, height: 300
      }]);
      setActiveTool('select');
    }
    e.target.value = '';
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Ignore multi-touch generic panning strokes
    if (e.pointerType === 'touch' && !e.isPrimary) return;

    if (activeTool === 'text') {
      const text = window.prompt('შეიყვანეთ ტექსტი:');
      if (text !== null && text.trim() !== '') {
        saveState();
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rect = canvas.getBoundingClientRect();
          const scaleX = canvas.width / rect.width;
          const scaleY = canvas.height / rect.height;
          
          const x = (e.clientX - rect.left) * scaleX;
          const y = (e.clientY - rect.top) * scaleY;

          ctx.globalCompositeOperation = 'source-over';
          ctx.font = '60px Inter, sans-serif'; 
          ctx.fillStyle = penColor;
          ctx.fillText(text, x, y + 60); // Adjust Y to align baseline
          updateTeacherCanvas();
        }
      }
      setActiveTool('pen');
      return;
    }

    if (
      activeTool !== 'pen' &&
      activeTool !== 'eraser' &&
      activeTool !== 'rect' &&
      activeTool !== 'circle' &&
      activeTool !== 'line'
    ) return;

    saveState();

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    startPosRef.current = { x, y };
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setIsDrawing(true);

    ctx.beginPath();
    ctx.moveTo(x, y);

    if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 30;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
    }
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTool === 'pen' || activeTool === 'eraser') {
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
      ctx.beginPath();
      
      const startX = startPosRef.current.x;
      const startY = startPosRef.current.y;

      if (activeTool === 'line') {
        ctx.moveTo(startX, startY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else if (activeTool === 'rect') {
        ctx.strokeRect(startX, startY, x - startX, y - startY);
      } else if (activeTool === 'circle') {
        const radius = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2));
        ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      snapshotRef.current = null;
      if (spotlightedStudent && onStudentCanvasUpdate && canvasRef.current) {
        onStudentCanvasUpdate(spotlightedStudent.id, canvasRef.current.toDataURL());
      } else {
        updateTeacherCanvas();
      }
    }
  };

  const clearCanvas = () => {
    if(window.confirm('დარწმუნებული ხართ, რომ გსურთ დაფის გასუფთავება?')) {
      const canvas = canvasRef.current;
      if (canvas) {
        saveState();
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
        if (spotlightedStudent && onStudentCanvasUpdate) {
          onStudentCanvasUpdate(spotlightedStudent.id, null);
        } else {
          updateTeacherCanvas();
        }
      }
    }
  };

  const exportToPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    tempCtx.fillStyle = '#ffffff';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tempCtx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `syncboard-lesson-${new Date().toISOString().slice(0,10)}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
  };

  const renderStudentDrawing = (type: number) => {
    switch(type) {
      case 0: return <path d="M10 50 Q 30 10 50 50 T 90 50" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 1: return <path d="M20 20 L 80 80 M 20 80 L 80 20" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 2: return <circle cx="50" cy="50" r="30" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 3: return <rect x="20" y="20" width="60" height="60" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      case 4: return <path d="M10 80 C 40 10, 65 10, 95 80 S 150 150, 180 80" stroke="currentColor" fill="transparent" strokeWidth="2" />;
      default: return null;
    }
  };

  return (
    <div className={`flex flex-col h-full bg-white rounded-2xl border ${isBroadcasting && !spotlightedStudent ? 'border-emerald-400 ring-4 ring-emerald-50' : 'border-gray-200'} shadow-sm overflow-hidden relative transition-all duration-300`}>
      
      {/* Board Header */}
      <div className={`px-4 py-3 border-b flex items-center justify-between ${
        spotlightedStudent 
          ? 'bg-indigo-50 border-indigo-100' 
          : isBroadcasting 
            ? 'bg-emerald-50 border-emerald-100' 
            : 'bg-slate-50'
      }`}>
        <div className="flex items-center gap-2">
          {spotlightedStudent ? (
            <>
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-sm font-semibold text-indigo-900">
                დაკვირვება: {spotlightedStudent.name}-ის ეკრანი
              </span>
            </>
          ) : isBroadcasting ? (
             <>
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-sm font-semibold text-emerald-900">
                 თქვენი ეკრანი ზიარდება მთელ კლასში რეალურ დროში
               </span>
             </>
          ) : (
            <span className="text-sm font-semibold text-slate-700">მასწავლებლის მთავარი დაფა (პირადი)</span>
          )}
        </div>
        
        {spotlightedStudent && (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onTogglePresentation && onTogglePresentation(spotlightedStudent.id)}
              className={`text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm ${
                presentingStudentId === spotlightedStudent.id
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <Share2 size={12} />
              {presentingStudentId === spotlightedStudent.id ? 'გაზიარების შეწყვეტა' : 'კლასისთვის გაზიარება'}
            </button>
            <button 
              onClick={() => {
                if (window.confirm(`ნამდვილად გსურთ ${spotlightedStudent.name}-ის დაფის დისტანციურად გასუფთავება?`)) {
                  onClearStudentCanvasRemotely && onClearStudentCanvasRemotely(spotlightedStudent.id);
                  // Also clear our own drawing canvas
                  const canvas = canvasRef.current;
                  if (canvas) {
                    const ctx = canvas.getContext('2d');
                    ctx?.clearRect(0, 0, canvas.width, canvas.height);
                  }
                }
              }}
              className="text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-250/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Trash2 size={12} />
              დაფის გასუფთავება
            </button>
            <div className="w-px h-5 bg-indigo-150 mx-1"></div>
            <button 
              onClick={onClearSpotlight}
              className="text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
            >
              <X size={13} /> დახურვა
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Toolbar */}
        <div className="w-16 border-r border-gray-100 bg-white flex flex-col items-center py-4 gap-3 z-10 overflow-y-auto overflow-x-hidden">
          <ToolButton icon={MousePointer2} active={activeTool === 'select'} onClick={() => setActiveTool('select')} title="მონიშვნა" />
          <ToolButton icon={Pen} active={activeTool === 'pen'} onClick={() => setActiveTool('pen')} title="ფანქარი" />
          <ToolButton icon={Eraser} active={activeTool === 'eraser'} onClick={() => setActiveTool('eraser')} title="საშლელი" />
          <ToolButton icon={Type} active={activeTool === 'text'} onClick={() => setActiveTool('text')} title="ტექსტი (აირჩიეთ და დააკლიკეთ დაფაზე)" />
          
          <div className="relative">
            <input type="file" id="file-upload" className="hidden" accept="image/*,.pdf,.pptx" onChange={handleFileUpload} />
            <ToolButton icon={FilePlus} active={activeTool === 'upload'} onClick={() => document.getElementById('file-upload')?.click()} title="ფაილის წამოწყება (Image, PDF, PPTX)" />
          </div>

          <div className="h-px w-8 bg-gray-100 my-1" />
          <ToolButton icon={Minus} active={activeTool === 'line'} onClick={() => setActiveTool('line')} title="წრფე (ხაზის გავლება)" />
          <ToolButton icon={Square} active={activeTool === 'rect'} onClick={() => setActiveTool('rect')} title="მართკუთხედი" />
          <ToolButton icon={Circle} active={activeTool === 'circle'} onClick={() => setActiveTool('circle')} title="წრეწირი" />

          <div className="h-px w-8 bg-gray-100 my-1" />

          {/* Color Palette */}
          <div className="flex flex-col gap-2 my-1">
            {['#1e293b', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'].map(c => (
              <button 
                key={c}
                onClick={() => setPenColor(c)}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${penColor === c ? 'border-gray-900 scale-110 shadow-sm' : 'border-transparent hover:scale-110'}`}
                style={{ backgroundColor: c }}
                title={`ფერი: ${c}`}
              />
            ))}
          </div>

          <div className="h-px w-8 bg-gray-100 my-1" />

          {/* Line Width */}
          <div className="flex flex-col gap-3 items-center my-1 w-full">
            {[2, 4, 8].map(w => (
              <button
                key={w}
                onClick={() => setPenWidth(w)}
                className={`w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors ${penWidth === w ? 'bg-slate-100 ring-1 ring-slate-300' : ''}`}
                title={`სისქე: ${w}px`}
              >
                <div className="bg-slate-700 rounded-full" style={{ width: w + 2, height: w + 2 }} />
              </button>
            ))}
          </div>
          
          <div className="h-px w-8 bg-gray-100 my-1" />
          
          <ToolButton icon={Undo} onClick={undo} title="უკან დაბრუნება (Undo)" />
          <ToolButton icon={Download} onClick={exportToPng} title="დაფის ექსპორტი (PNG)" />
          <ToolButton icon={Trash2} variant="danger" onClick={clearCanvas} title="გასუფთავება" />
        </div>

        {/* Canvas Area */}
        <div className="flex-1 bg-gray-50/50 relative flex items-center justify-center p-8 overflow-hidden">
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=')] opacity-60" />
          
          <div 
            className={`bg-white w-full h-full max-w-2xl max-h-[600px] border shadow-md md:rounded-2xl relative z-10 transition-all duration-300 overflow-hidden ${isBroadcasting && !spotlightedStudent ? 'border-emerald-400 shadow-emerald-200/50 ring-4 ring-emerald-50' : 'border-slate-300'}`}
            onPointerDown={() => setSelectedObjectId(null)}
          >
            {/* Draggable Objects Layer */}
            {boardObjects.map(obj => (
              <InteractableObject
                key={obj.id}
                obj={obj}
                activeTool={activeTool}
                isSelected={selectedObjectId === obj.id}
                onSelect={() => setSelectedObjectId(obj.id)}
                onUpdate={(id: string, updates: any) => {
                  setBoardObjects(prev => prev.map(o => o.id === id ? { ...o, ...updates } : o));
                }}
                onRemove={(id: string) => {
                  setBoardObjects(prev => prev.filter(o => o.id !== id));
                  setSelectedObjectId(null);
                }}
              />
            ))}

            {spotlightedStudent && (
              <div className="absolute inset-0 w-full h-full p-8 pointer-events-none z-10 flex items-center justify-center bg-slate-50/10">
                {spotlightedStudent.studentCanvasData ? (
                  <img src={spotlightedStudent.studentCanvasData} alt="Student Drawing" className="w-full h-full object-contain opacity-80" />
                ) : (
                  <svg viewBox="0 0 100 100" className="w-full h-full text-slate-700 opacity-30">
                    {renderStudentDrawing(spotlightedStudent.drawingType)}
                  </svg>
                )}
              </div>
            )}
            
            <canvas 
              ref={canvasRef}
              width={1200}
              height={900}
              className={`absolute inset-0 w-full h-full rounded-xl touch-none z-20 ${activeTool === 'pen' || activeTool === 'eraser' ? 'cursor-crosshair' : activeTool === 'text' ? 'cursor-text' : 'cursor-default'}`}
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={stopDrawing}
              onPointerOut={stopDrawing}
            />

            {!spotlightedStudent ? (
                <div className="absolute inset-0 flex flex-col items-center pt-24 text-center p-8 z-10 pointer-events-none select-none">
                  <h2 className="text-3xl font-bold text-slate-800 mb-4 tracking-tight">გეომეტრიის დავალება: სამკუთხედები</h2>
                  <p className="text-slate-500 mb-8 max-w-md mx-auto">დახაზეთ ტოლფერდა სამკუთხედი და აღნიშნეთ მისი ტოლი გვერდები. გამოთვალეთ უცნობი წვეროს კუთხე, თუ ერთ-ერთი ფუძესთან მდებარე კუთხე 50°-ია.</p>
                  
                  {/* Faded placeholder guide */}
                  <div className="w-48 h-48 mx-auto border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-300">
                    <Pen size={32} className="opacity-20" />
                  </div>
                  
                  {isBroadcasting && (
                    <div className="mt-12 opacity-80 text-emerald-600 text-[15px] font-semibold animate-pulse bg-emerald-50 py-2 px-6 rounded-full">
                      ყველა თქვენი მოქმედება მოსწავლეების ეკრანებზე ახლა რეალურ დროში აისახება 
                    </div>
                  )}
                </div>
            ) : (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-indigo-900/90 backdrop-blur px-4 py-2 rounded-full border border-indigo-500/30 text-white pointer-events-none select-none z-30 flex items-center gap-2 shadow-lg text-xs font-semibold">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping"></div>
                  <span>შენიშვნებს მხოლოდ {spotlightedStudent.name} დაინახავს</span>
                </div>
             )}
          </div>
          
          {spotlightedStudent?.status === 'need_help' && (
             <div className="absolute bottom-4 right-4 bg-white px-4 py-3 rounded-lg shadow-lg border border-rose-100 flex items-start gap-3 z-20 animate-in slide-in-from-bottom-4">
               <AlertCircle className="text-rose-500 shrink-0 mt-0.5" size={18} />
               <div>
                 <p className="text-sm font-medium text-slate-800">{spotlightedStudent.name} ითხოვს დახმარებას</p>
                 <button className="text-xs text-indigo-600 mt-1 font-medium hover:underline">პირადი აუდიოკავშირის დაწყება</button>
               </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ToolButton = ({ icon: Icon, active, variant = 'default', onClick, title }: { icon: any, active?: boolean, variant?: 'default' | 'danger', onClick?: () => void, title?: string }) => {
  const baseClasses = "w-12 h-12 rounded-xl transition-all duration-200 flex items-center justify-center relative group cursor-pointer active:scale-95";
  
  let stateClasses = "text-slate-400 hover:text-slate-700 hover:bg-slate-100";
  if (active) stateClasses = "bg-indigo-100 text-indigo-600 shadow-inner";
  if (variant === 'danger') stateClasses = "text-rose-400 hover:text-rose-600 hover:bg-rose-50";

  return (
    <button className={`${baseClasses} ${stateClasses}`} onClick={onClick} title={title}>
      <Icon size={20} strokeWidth={active ? 2.5 : 2} />
      {title && (
         <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-slate-800 text-white text-xs whitespace-nowrap rounded font-medium opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
           {title}
         </div>
      )}
    </button>
  );
};
