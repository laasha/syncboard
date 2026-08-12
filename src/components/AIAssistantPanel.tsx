import React, { useState, useEffect } from 'react';
import { Sparkles, Send, Brain, Bot, Key, AlertTriangle, RefreshCw, BarChart2, CheckCircle2, ChevronRight, HelpCircle } from 'lucide-react';
import { Student, Quiz } from '../types';

interface AIAssistantPanelProps {
  students: Student[];
  onAddQuiz: (quiz: Quiz) => void;
  onSendSystemNotification: (message: string) => void;
}

export const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({
  students,
  onAddQuiz,
  onSendSystemNotification,
}) => {
  const [apiKey, setApiKey] = useState<string>('');
  const [isKeySaved, setIsKeySaved] = useState<boolean>(false);
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState<boolean>(false);
  const [briefing, setBriefing] = useState<string>('');
  
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<{ sender: 'ai' | 'teacher'; text: string; time: string }[]>([
    {
      sender: 'ai',
      text: 'გამარჯობა! მე ვარ თქვენი AI ასისტენტი. შემიძლია დაგეხმაროთ გაკვეთილის დაგეგმვაში, მოსწავლეებისთვის კითხვების გენერირებასა და კლასის პროგრესის ანალიზში.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  // Quiz generator state
  const [quizTopic, setQuizTopic] = useState<string>('სამკუთხედის გეომეტრია');
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState<boolean>(false);
  const [quizSuccessMessage, setQuizSuccessMessage] = useState<string>('');

  useEffect(() => {
    const savedKey = localStorage.getItem('SYNCBOARD_GEMINI_KEY') || '';
    if (savedKey) {
      setApiKey(savedKey);
      setIsKeySaved(true);
      return;
    }

    const envKey = ((import.meta as any).env?.VITE_GEMINI_API_KEY) || 
                   ((import.meta as any).env?.GEMINI_API_KEY) || 
                   (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || '';
    if (envKey) {
      setApiKey(envKey);
      setIsKeySaved(true);
      localStorage.setItem('SYNCBOARD_GEMINI_KEY', envKey);
    }
  }, []);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim()) {
      localStorage.setItem('SYNCBOARD_GEMINI_KEY', apiKey.trim());
      setIsKeySaved(true);
      onSendSystemNotification('Gemini API გასაღები წარმატებით შეინახა.');
    }
  };

  const handleClearKey = () => {
    localStorage.removeItem('SYNCBOARD_GEMINI_KEY');
    setApiKey('');
    setIsKeySaved(false);
    onSendSystemNotification('Gemini API გასაღები წაშლილია.');
  };

  const getAPIHeaders = () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (apiKey) {
      headers['X-Gemini-API-Key'] = apiKey;
    }
    return headers;
  };

  const generateClassBriefing = async () => {
    setIsGeneratingBriefing(true);
    try {
      const headers = getAPIHeaders();
      const response = await fetch('/api/briefing', {
        method: 'POST',
        headers,
        body: JSON.stringify({ students })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'მოხდა შეცდომა ანალიზისას.');
      }

      const data = await response.json();
      setBriefing(data.text || 'ვერ მოხერხდა პასუხის მიღება.');
      onSendSystemNotification('კლასის AI ანალიზი წარმატებით მომზადდა.');
    } catch (error: any) {
      console.error(error);
      setBriefing(`შეცდომა ანალიზისას: ${error?.message || error}`);
    } finally {
      setIsGeneratingBriefing(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, {
      sender: 'teacher',
      text: userMsg,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const headers = getAPIHeaders();
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: userMsg })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'კავშირის შეცდომა.');
      }

      const data = await response.json();
      setChatMessages(prev => [...prev, {
        sender: 'ai',
        text: data.text || 'ბოდიში, პასუხის გენერირება ვერ მოხერხდა.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (error: any) {
      setChatMessages(prev => [...prev, {
        sender: 'ai',
        text: `შეცდომა კავშირისას: ${error?.message || error}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateAIQuiz = async () => {
    if (!quizTopic.trim() || isGeneratingQuiz) return;
    setIsGeneratingQuiz(true);
    setQuizSuccessMessage('');
    try {
      const headers = getAPIHeaders();
      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers,
        body: JSON.stringify({ topic: quizTopic })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'ქვიზის შექმნის შეცდომა.');
      }

      const quizData = await response.json();
      
      const newQuiz: Quiz = {
        id: `quiz-ai-${Date.now()}`,
        title: quizData.title || `ქვიზი: ${quizTopic}`,
        questions: quizData.questions,
        isActive: false
      };

      onAddQuiz(newQuiz);
      setQuizSuccessMessage(`ქვიზი "${newQuiz.title}" წარმატებით შეიქმნა!`);
      onSendSystemNotification(`AI-მა შექმნა ახალი ქვიზი: "${newQuiz.title}"`);
    } catch (error: any) {
      console.error(error);
      alert(`ქვიზის გენერირების შეცდომა: ${error?.message || error}`);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };


  return (
    <div className="flex flex-col h-full bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-slate-200">
      
      {/* Panel Header */}
      <div className="p-4 bg-gradient-to-r from-violet-600/90 to-indigo-700/90 border-b border-indigo-500/30 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <Bot className="text-violet-200 animate-pulse" size={20} />
          <div>
            <h3 className="font-bold text-sm tracking-wide text-white font-sans uppercase">Gemini AI ასისტენტი</h3>
            <p className="text-[10px] text-violet-200/80">რეალურ დროში კოპილოტი მასწავლებლებისთვის</p>
          </div>
        </div>
        <Sparkles size={16} className="text-amber-300 animate-bounce" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        
        {/* API Key Section */}
        {!isKeySaved ? (
          <form onSubmit={handleSaveKey} className="bg-slate-950/80 p-4 rounded-xl border border-indigo-500/20 shadow-inner">
            <div className="flex items-start gap-2 text-indigo-400 mb-3">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold font-sans text-indigo-300">სერვერის API გასაღები აქტიურია</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  ინტელექტუალური ფუნქციები მუშაობს სერვერის გასაღებით. სურვილისამებრ, შეგიძლიათ შეიყვანოთ თქვენი პერსონალური გასაღები <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">Google AI Studio</a>-დან.
                </p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Key className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                <input 
                  type="password"
                  placeholder="პერსონალური API გასაღები (სურვილისამებრ)..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                />
              </div>
              <button 
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 rounded-lg active:scale-95 transition-transform"
              >
                შენახვა
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-slate-950/50 px-3 py-2 rounded-xl border border-indigo-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-indigo-400 font-medium">
              <CheckCircle2 size={14} className="text-emerald-500" />
              Gemini კავშირი აქტიურია
            </div>
            <button 
              onClick={handleClearKey}
              className="text-[10px] text-slate-500 hover:text-rose-400 transition-colors"
            >
              გასაღების წაშლა
            </button>
          </div>
        )}

        {/* Action 1: Live Briefing generator */}
        <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <BarChart2 className="text-indigo-400" size={16} />
              <h4 className="text-xs font-bold text-slate-200">კლასის მიმდინარე ანალიზი</h4>
            </div>
            <button
              onClick={generateClassBriefing}
              disabled={isGeneratingBriefing}
              className="p-1.5 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed"
            >
              {isGeneratingBriefing ? <RefreshCw className="animate-spin" size={12} /> : <Brain size={12} />}
              გაანალიზება
            </button>
          </div>

          {briefing ? (
            <div className="bg-slate-950/60 p-3 rounded-lg text-xs leading-relaxed text-slate-300 font-sans max-h-48 overflow-y-auto border border-slate-800 markdown-content">
              {briefing.split('\n').map((line, idx) => {
                if (line.startsWith('###') || line.startsWith('##')) {
                  return <h5 key={idx} className="font-bold text-indigo-400 mt-2 mb-1">{line.replace(/#/g, '').trim()}</h5>;
                }
                if (line.startsWith('-') || line.startsWith('*')) {
                  return <li key={idx} className="ml-3 list-disc my-0.5">{line.substring(1).trim()}</li>;
                }
                return <p key={idx} className="mb-1">{line}</p>;
              })}
            </div>
          ) : (
            <p className="text-[10px] text-slate-500 italic text-center py-2">
              დააჭირეთ ღილაკს კლასის ლაივ სტატუსების ანალიზისა და რეკომენდაციების მისაღებად
            </p>
          )}
        </div>

        {/* Action 2: Quiz Generator */}
        <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 shadow-md space-y-3">
          <div className="flex items-center gap-1.5">
            <HelpCircle className="text-indigo-400" size={16} />
            <h4 className="text-xs font-bold text-slate-200">ქვიზის AI გენერატორი</h4>
          </div>
          
          <div className="space-y-2">
            <div className="text-[10px] text-slate-500">მიუთითეთ თემა ქვიზის გენერაციისთვის:</div>
            <div className="flex gap-2">
              <input 
                type="text"
                placeholder="მაგ: კვადრატული განტოლება, კუთხეები..."
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                disabled={isGeneratingQuiz}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <button
                onClick={generateAIQuiz}
                disabled={isGeneratingQuiz}
                className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed"
              >
                {isGeneratingQuiz ? <RefreshCw className="animate-spin" size={12} /> : 'შექმნა'}
              </button>
            </div>
          </div>

          {quizSuccessMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
              <CheckCircle2 size={12} />
              <span>{quizSuccessMessage}</span>
            </div>
          )}
        </div>

        {/* Chat Assistant */}
        <div className="bg-slate-950/40 rounded-xl border border-slate-800 shadow-md flex flex-col h-64 overflow-hidden">
          <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300">კითხვა-პასუხი ასისტენტთან</span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm animate-pulse"></div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-3 flex flex-col">
            {chatMessages.map((msg, i) => (
              <div 
                key={i} 
                className={`max-w-[85%] text-xs p-2.5 rounded-xl ${
                  msg.sender === 'ai' 
                    ? 'bg-slate-900 text-slate-300 border border-slate-800 rounded-tl-none self-start' 
                    : 'bg-indigo-600 text-white rounded-tr-none self-end'
                }`}
              >
                <div>{msg.text}</div>
                <div className="text-[9px] text-right mt-1.5 opacity-55 font-mono">{msg.time}</div>
              </div>
            ))}
            {isChatLoading && (
              <div className="bg-slate-950/60 p-2.5 rounded-xl rounded-tl-none border border-slate-800 self-start text-xs text-slate-500 flex items-center gap-1.5">
                <RefreshCw size={12} className="animate-spin text-indigo-400" />
                ფიქრობს...
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="p-2 border-t border-slate-800 bg-slate-950/60 flex gap-2">
            <input 
              type="text"
              placeholder="დაწერეთ კითხვა..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={isChatLoading}
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-600 transition-colors"
            />
            <button 
              type="submit"
              disabled={isChatLoading || !chatInput.trim()}
              className="p-2 rounded-lg transition-transform active:scale-95 flex items-center justify-center shrink-0 bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed"
            >
              <Send size={12} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
