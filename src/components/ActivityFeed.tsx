import React from 'react';
import { ClassActivityLog } from '../types';
import { Clock, Activity, AlertCircle, CheckCircle2, Award, RefreshCw, Trash2, ArrowUpRight } from 'lucide-react';

interface ActivityFeedProps {
  logs: ClassActivityLog[];
  onClearLogs: () => void;
  onSpotlightStudent: (id: string) => void;
}

const logConfig = {
  help: { color: 'text-rose-600 bg-rose-100/70 border-rose-200/50', icon: AlertCircle, label: 'დახმარება' },
  resolved: { color: 'text-emerald-600 bg-emerald-100/70 border-emerald-200/50', icon: CheckCircle2, label: 'მოგვარდა' },
  quiz_submit: { color: 'text-amber-600 bg-amber-100/70 border-amber-200/50', icon: Award, label: 'ქვიზი' },
  status_change: { color: 'text-indigo-600 bg-indigo-100/70 border-indigo-200/50', icon: RefreshCw, label: 'სტატუსი' },
  progress_update: { color: 'text-blue-600 bg-blue-100/70 border-blue-200/50', icon: Activity, label: 'პროგრესი' },
  system: { color: 'text-slate-600 bg-slate-100 border-slate-200', icon: Clock, label: 'სისტემა' },
};

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  logs,
  onClearLogs,
  onSpotlightStudent
}) => {
  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm text-slate-800">
      
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50/50">
        <div>
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Activity size={16} className="text-indigo-500" />
            აქტივობების რეალური ნაკადი
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">მოსწავლეების მოქმედებების ქრონოლოგიური აღრიცხვა</p>
        </div>
        
        {logs.length > 0 && (
          <button 
            onClick={onClearLogs}
            className="text-[10px] font-bold text-slate-400 hover:text-rose-500 hover:bg-rose-50 border border-slate-200 hover:border-rose-100 p-1.5 rounded-lg transition-all flex items-center gap-1 active:scale-95"
            title="ლოგების გასუფთავება"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>

      {/* Logs Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400">
            <Clock size={24} className="text-slate-300 animate-pulse mb-2" />
            <p className="text-xs font-semibold text-slate-400">აქტივობები ჯერ არ ფიქსირდება</p>
            <p className="text-[10px] text-slate-500 mt-0.5">მოსწავლეების მოქმედებები აქ გამოჩნდება</p>
          </div>
        ) : (
          [...logs].reverse().map((log) => {
            const config = logConfig[log.type] || logConfig.system;
            const Icon = config.icon;

            return (
              <div 
                key={log.id}
                className="group p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 transition-all flex items-start gap-2.5 justify-between relative shadow-sm"
              >
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <div className={`p-1.5 rounded-lg border ${config.color} shrink-0 mt-0.5`}>
                    <Icon size={12} />
                  </div>
                  
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-700 leading-normal flex items-center gap-1.5">
                      {log.studentName && <span className="text-slate-800">{log.studentName}:</span>}
                      <span className="font-normal text-slate-500">{log.message}</span>
                    </p>
                    <span className="text-[8px] text-slate-400 font-mono mt-1.5 block">{log.timestamp}</span>
                  </div>
                </div>

                {log.studentId && (
                  <button
                    onClick={() => onSpotlightStudent(log.studentId!)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-indigo-50 text-indigo-600 rounded-lg flex items-center gap-0.5 text-[9px] font-bold border border-indigo-100 hover:border-indigo-200 shrink-0 self-center"
                    title={`მოსწავლე ${log.studentName}-ის ეკრანის ფოკუსირება`}
                  >
                    ფოკუსი <ArrowUpRight size={10} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
