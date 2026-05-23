import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, Trash2, BookOpen, User, ShieldAlert, ArrowRight } from 'lucide-react';

export default function ChatbotPage({ token }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSources, setActiveSources] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  
  const chatEndRef = useRef(null);

  const suggestedPrompts = [
    "How can I save ₹3000 every month?",
    "Why am I spending too much on food?",
    "Suggest a monthly budget for a student."
  ];

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/chatbot/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [token]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const msgText = textToSend || input;
    if (!msgText.trim()) return;

    if (!textToSend) setInput('');
    setLoading(true);
    
    const userMsg = { role: 'user', content: msgText, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setActiveSources([]);

    const historyPayload = messages.map(m => ({
      role: m.role,
      content: m.content
    }));

    try {
      const response = await fetch('http://127.0.0.1:8000/api/chatbot/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: msgText,
          history: historyPayload
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        const assistantMsg = {
          role: 'assistant',
          content: data.response,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, assistantMsg]);
        
        if (data.sources && data.sources.length > 0) {
          setActiveSources(data.sources);
        }
      } else {
        throw new Error("Chat query failed.");
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm sorry, I'm having trouble connecting to my central financial processing server. Please try again in a moment.",
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm("Are you sure you want to clear your conversation history?")) return;
    try {
      const response = await fetch('http://127.0.0.1:8000/api/chatbot/history', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setMessages([]);
        setActiveSources([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 h-[calc(100vh-10rem)] flex flex-col animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Sparkles size={26} className="text-brand-500 animate-pulse-subtle" />
            AI Mentor
          </h1>
          <p className="text-slate-400 text-sm mt-1">Receive personalized advice, saving plans, and budgeting tips grounded in literature.</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="p-2.5 bg-[#131d30] border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-450 hover:text-red-400 transition-all flex items-center gap-1.5 text-xs font-bold uppercase shadow-sm"
          >
            <Trash2 size={16} /> Clear Chat
          </button>
        )}
      </div>

      {/* Main Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        
        {/* Left Columns: Chat bubbles */}
        <div className="lg:col-span-3 glass-panel flex flex-col h-full overflow-hidden">
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#131d30]/20">
            {historyLoading ? (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-8 h-8 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mb-3"></div>
                <p className="text-slate-400 text-xs font-semibold">Retrieving conversation history...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-6">
                <div className="p-4 bg-brand-500/10 rounded-3xl border border-brand-500/20 text-brand-500">
                  <Sparkles size={36} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Start your Financial Mentorship</h3>
                  <p className="text-slate-400 text-xs leading-relaxed font-semibold">
                    Ask questions about your budget risk, strategies to save, or student expenditure limits. 
                    The advisor integrates your actual database records and loaded finance guides to provide customized advice.
                  </p>
                </div>
                
                {/* Suggested starters */}
                <div className="w-full grid grid-cols-1 gap-2 pt-2 animate-pulse-subtle">
                  {suggestedPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(prompt)}
                      className="p-3 bg-[#0e1424] border border-slate-800 rounded-xl text-left text-xs font-bold text-slate-355 hover:border-brand-500/40 hover:text-brand-500 transition-all flex items-center justify-between group active:scale-99"
                    >
                      {prompt}
                      <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div 
                      key={idx} 
                      className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                    >
                      {/* Avatar */}
                      <div className={`w-8 h-8 rounded-full border flex-shrink-0 flex items-center justify-center text-xs ${
                        isUser 
                          ? 'bg-brand-500/10 border-brand-500/20 text-brand-500' 
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      }`}>
                        {isUser ? <User size={14} /> : <Sparkles size={14} />}
                      </div>

                      {/* Content Bubble */}
                      <div className={`p-4 rounded-2xl text-xs leading-relaxed border font-semibold ${
                        isUser 
                          ? 'bg-brand-500/10 border-brand-500/20 text-slate-100 rounded-tr-none shadow-md shadow-brand-500/5' 
                          : 'bg-[#0e1424] border-slate-800 text-slate-300 rounded-tl-none whitespace-pre-line shadow-sm shadow-slate-100/5'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  );
                })}

                {/* Loading Bubble */}
                {loading && (
                  <div className="flex gap-3 mr-auto max-w-[85%]">
                    <div className="w-8 h-8 rounded-full border bg-emerald-500/10 border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <Sparkles size={14} className="animate-spin" />
                    </div>
                    <div className="p-4 bg-[#0e1424] border border-slate-800 rounded-2xl rounded-tl-none flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                  </div>
                )}
                
                <div ref={chatEndRef}></div>
              </div>
            )}
          </div>

          {/* Input text-bar */}
          <div className="p-4 border-t border-slate-800 bg-[#0e1424]/60 flex items-center gap-3">
            <input
              type="text"
              placeholder="Ask your mentor, e.g. How can I save ₹2,000 this month?"
              className="flex-1 glass-input text-xs"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
              disabled={loading}
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="p-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:hover:bg-brand-600 disabled:active:scale-100 flex-shrink-0"
            >
              <Send size={16} />
            </button>
          </div>

        </div>

        {/* Right Column: Grounding Citations */}
        <div className="lg:col-span-1 glass-panel flex flex-col h-full overflow-hidden">
          <div className="glass-card-header bg-[#0e1424]/60">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen size={16} className="text-brand-500" />
              Reference Sources
            </h2>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-4 bg-[#131d30]/20">
            {activeSources.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-550 p-4">
                <BookOpen size={32} className="text-slate-700 mb-2.5" />
                <p className="text-xs font-semibold text-slate-400">No active citations</p>
                <p className="text-[9px] mt-1 text-slate-550">Citations populate here when chatbot retrieves factual information from RAG documents.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-[9px] text-brand-500 font-bold uppercase tracking-wider block">
                  Grounding Sources ({activeSources.length})
                </span>
                {activeSources.map((src, idx) => (
                  <div key={idx} className="p-3.5 bg-[#0e1424] border border-slate-800 rounded-xl space-y-1.5">
                    <div className="flex justify-between items-center text-[9px] font-bold">
                      <span className="text-slate-250 truncate pr-2">{src.title}</span>
                      <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.25 rounded-xl">
                        {(src.score * 100).toFixed(0)}% Match
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium leading-relaxed font-sans line-clamp-4">
                      "{src.text}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
