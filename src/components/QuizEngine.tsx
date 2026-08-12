import React, { useState } from 'react';
import { Quiz, Student, QuizQuestion } from '../types';
import { Play, Square, Award, BarChart2, Plus, Trash2, CheckCircle2, ChevronRight, HelpCircle, AlertCircle } from 'lucide-react';

interface QuizEngineProps {
  quizzes: Quiz[];
  activeQuiz: Quiz | null;
  students: Student[];
  onAddQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (id: string) => void;
  onActivateQuiz: (id: string) => void;
  onDeactivateQuiz: () => void;
  onSendSystemNotification: (message: string) => void;
}

export const QuizEngine: React.FC<QuizEngineProps> = ({
  quizzes,
  activeQuiz,
  students,
  onAddQuiz,
  onDeleteQuiz,
  onActivateQuiz,
  onDeactivateQuiz,
  onSendSystemNotification,
}) => {
  const [showCreator, setShowCreator] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newQuestions, setNewQuestions] = useState<QuizQuestion[]>([
    {
      id: 'q-1',
      question: 'რა არის სამკუთხედის კუთხეების ჯამი?',
      options: ['90°', '180°', '270°', '360°'],
      correctOptionIndex: 1,
    }
  ]);

  // Handle manual question option change
  const handleOptionChange = (qIndex: number, optIndex: number, val: string) => {
    setNewQuestions(prev => prev.map((q, idx) => {
      if (idx !== qIndex) return q;
      const newOpts = [...q.options];
      newOpts[optIndex] = val;
      return { ...q, options: newOpts };
    }));
  };

  const handleAddQuestion = () => {
    setNewQuestions(prev => [...prev, {
      id: `q-${Date.now()}-${prev.length + 1}`,
      question: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
    }]);
  };

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || newQuestions.some(q => !q.question.trim() || q.options.some(opt => !opt.trim()))) {
      alert('გთხოვთ შეავსოთ ყველა ველი (ქვიზის სათაური, კითხვები და ყველა პასუხის ვარიანტი)');
      return;
    }

    const quiz: Quiz = {
      id: `quiz-${Date.now()}`,
      title: newTitle.trim(),
      questions: newQuestions,
      isActive: false
    };

    onAddQuiz(quiz);
    setNewTitle('');
    setNewQuestions([{
      id: 'q-1',
      question: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
    }]);
    setShowCreator(false);
    onSendSystemNotification(`შეიქმნა ახალი ქვიზი: "${quiz.title}"`);
  };

  // Calculate live results for active quiz
  const getQuizResults = () => {
    if (!activeQuiz) return null;
    
    // Filter active students (exclude offline)
    const activeStudentsList = students.filter(s => s.status !== 'offline');
    const totalActive = activeStudentsList.length;
    
    const results = activeQuiz.questions.map(q => {
      const answers = students.reduce((acc: { [opt: string]: number }, student) => {
        if (student.quizAnswers && student.quizAnswers[q.id] !== undefined) {
          const ans = student.quizAnswers[q.id];
          acc[ans] = (acc[ans] || 0) + 1;
        }
        return acc;
      }, {});

      const totalAnswered = Object.values(answers).reduce((a: number, b: number) => a + b, 0);
      
      return {
        questionId: q.id,
        question: q.question,
        options: q.options,
        correctIndex: q.correctOptionIndex,
        answers,
        totalAnswered,
      };
    });

    const totalSubmissions = students.filter(s => {
      if (!s.quizAnswers) return false;
      return activeQuiz.questions.every(q => s.quizAnswers![q.id] !== undefined);
    }).length;

    return {
      results,
      totalActive,
      totalSubmissions,
    };
  };

  const stats = getQuizResults();

  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm text-slate-800">
      
      {/* Quiz Header */}
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50/50">
        <div>
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Award size={16} className="text-indigo-500" />
            სასწავლო ქვიზები & გამოკითხვები
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">გააგზავნეთ შეფასებები და აკონტროლეთ პასუხები რეალურ დროში</p>
        </div>
        
        {!activeQuiz && !showCreator && (
          <button 
            onClick={() => setShowCreator(true)}
            className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors active:scale-95"
          >
            <Plus size={14} /> ქვიზის შექმნა
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        
        {/* Creator Form */}
        {showCreator && (
          <form onSubmit={handleCreateQuiz} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4 animate-in fade-in-50">
            <div className="flex justify-between items-center border-b border-slate-200 pb-2">
              <span className="text-xs font-bold text-slate-700">ახალი ქვიზის შექმნა</span>
              <button 
                type="button" 
                onClick={() => setShowCreator(false)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                გაუქმება
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500">ქვიზის სათაური</label>
              <input 
                type="text"
                placeholder="მაგ: გეომეტრიის მოკლე შემოწმება"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-4">
              {newQuestions.map((q, qIndex) => (
                <div key={q.id} className="p-3 bg-white border border-gray-150 rounded-lg space-y-3 shadow-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-indigo-600">კითხვა #{qIndex + 1}</span>
                  </div>

                  <input 
                    type="text"
                    placeholder="ჩაწერეთ კითხვის შინაარსი..."
                    value={q.question}
                    onChange={(e) => setNewQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, question: e.target.value } : item))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-1.5">
                        <input 
                          type="radio" 
                          name={`correct-${qIndex}`}
                          checked={q.correctOptionIndex === optIndex}
                          onChange={() => setNewQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctOptionIndex: optIndex } : item))}
                          title="მონიშნეთ როგორც სწორი პასუხი"
                        />
                        <input 
                          type="text"
                          placeholder={`ვარიანტი ${String.fromCharCode(65 + optIndex)}`}
                          value={opt}
                          onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-white border border-gray-200 rounded-md text-[11px] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2">
              <button 
                type="button" 
                onClick={handleAddQuestion}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1"
              >
                <Plus size={14} /> კითხვის დამატება
              </button>

              <button 
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg active:scale-95 shadow-sm"
              >
                ქვიზის შენახვა
              </button>
            </div>
          </form>
        )}

        {/* Live Active Quiz Results view */}
        {activeQuiz && stats && (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5 space-y-4 animate-in slide-in-from-top-4">
            <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-indigo-500 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200/50">ლაივ რეჟიმი</span>
                <h4 className="text-base font-bold text-slate-800 mt-1">{activeQuiz.title}</h4>
              </div>
              <button 
                onClick={onDeactivateQuiz}
                className="flex items-center gap-1 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm hover:shadow active:scale-95 transition-all"
              >
                <Square size={12} fill="white" /> გამოკითხვის დასრულება
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">ონლაინ მოსწავლე</span>
                <p className="text-xl font-bold text-slate-700 mt-0.5">{stats.totalActive}</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">მიღებული პასუხი</span>
                <p className="text-xl font-bold text-indigo-600 mt-0.5">{stats.totalSubmissions}</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">პროცენტულობა</span>
                <p className="text-xl font-bold text-indigo-500 mt-0.5">
                  {stats.totalActive > 0 ? Math.round((stats.totalSubmissions / stats.totalActive) * 100) : 0}%
                </p>
              </div>
            </div>

            {/* Results breakdown per question */}
            <div className="space-y-5 pt-2">
              {stats.results.map((res, qIdx) => (
                <div key={res.questionId} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="bg-indigo-100 text-indigo-600 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{qIdx + 1}</span>
                    <p className="text-xs font-bold text-slate-800 leading-normal">{res.question}</p>
                  </div>

                  <div className="space-y-2.5">
                    {res.options.map((opt, optIdx) => {
                      const count = res.answers[String(optIdx)] || 0;
                      const percent = res.totalAnswered > 0 ? Math.round((count / res.totalAnswered) * 100) : 0;
                      const isCorrect = optIdx === res.correctIndex;
                      
                      return (
                        <div key={optIdx} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-semibold text-slate-600 px-1">
                            <span className="flex items-center gap-1">
                              {opt}
                              {isCorrect && <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />}
                            </span>
                            <span className="font-mono text-slate-400">{count} მოსწ. ({percent}%)</span>
                          </div>
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/40 relative">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                isCorrect 
                                  ? 'bg-emerald-500 shadow-sm shadow-emerald-200' 
                                  : 'bg-slate-400'
                              }`} 
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quiz Catalog list */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-500">ქვიზების ბიბლიოთეკა</h4>
          
          {quizzes.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-6 border border-dashed border-gray-200 rounded-xl">ბიბლიოთეკა ცარიელია. შექმენით ახალი ქვიზი ან გამოიყენეთ AI ასისტენტი გენერაციისთვის.</p>
          ) : (
            <div className="space-y-2.5">
              {quizzes.map((quiz) => (
                <div 
                  key={quiz.id} 
                  className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                    activeQuiz?.id === quiz.id
                      ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <h5 className="text-xs font-bold text-slate-700 truncate">{quiz.title}</h5>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1.5">
                      <span>კითხვების რაოდენობა: {quiz.questions.length}</span>
                      {activeQuiz?.id === quiz.id && (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span className="text-emerald-600 font-semibold">აქტიური</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeQuiz?.id !== quiz.id ? (
                      <button 
                        onClick={() => onActivateQuiz(quiz.id)}
                        disabled={activeQuiz !== null}
                        className={`flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-sm border active:scale-95 transition-all ${
                          activeQuiz !== null
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-500'
                        }`}
                        title="ქვიზის გაშვება მთელ კლასში"
                      >
                        <Play size={10} fill="currentColor" /> გაშვება
                      </button>
                    ) : (
                      <button 
                        onClick={onDeactivateQuiz}
                        className="flex items-center gap-1 bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all hover:bg-rose-100"
                        title="დასრულება"
                      >
                        <Square size={10} fill="currentColor" /> დასრულება
                      </button>
                    )}

                    <button 
                      onClick={() => onDeleteQuiz(quiz.id)}
                      disabled={activeQuiz?.id === quiz.id}
                      className={`p-1.5 rounded-lg transition-colors border ${
                        activeQuiz?.id === quiz.id
                          ? 'text-slate-300 border-slate-100 cursor-not-allowed'
                          : 'text-slate-400 border-slate-200 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100'
                      }`}
                      title="ქვიზის წაშლა"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
