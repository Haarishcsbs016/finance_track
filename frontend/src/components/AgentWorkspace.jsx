import React, { useState, useEffect } from 'react';
import { Terminal, RefreshCw, Trash2, ShieldAlert, BarChart2, PieChart, Shield, TrendingUp, Bell, Sparkles, Cpu, Layers } from 'lucide-react';

export default function AgentWorkspace({ token }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState('Overview');

  const agents = [
    {
      name: "Expense Analysis Agent",
      role: "Analyze Transactions",
      icon: BarChart2,
      color: "text-indigo-400 border-indigo-500/20 bg-indigo-500/5",
      description: "Monitors daily and monthly transactions. Calculates category breakdowns, identifies spending spikes, and extracts insights on category allocations.",
      systemPrompt: "Evaluate user transactions for unusual trends, categorize descriptions, and compare category totals against monthly income parameters."
    },
    {
      name: "Budget Planning Agent",
      role: "Limits & Goals",
      icon: PieChart,
      color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5",
      description: "Generates optimal category budgeting targets (e.g. 50/30/20 splits, student plans) based on user net income and goals.",
      systemPrompt: "Optimize spending allocations. Recommend specific adjustments to limits when spending patterns consistently mismatch configurations."
    },
    {
      name: "Saving Agent",
      role: "Optimizations",
      icon: Shield,
      color: "text-pink-400 border-pink-500/20 bg-pink-500/5",
      description: "Identifies specific cost-cutting measures, evaluates subscription drift, and recommends habits to hit saving milestones.",
      systemPrompt: "Scan item details (e.g. food delivery frequency) and output concrete action items (e.g. cook 2 more meals/week) to capture savings."
    },
    {
      name: "Prediction Agent",
      role: "Forecasting",
      icon: TrendingUp,
      color: "text-amber-400 border-amber-500/20 bg-amber-500/5",
      description: "Uses chronological trends to forecast month-end spend rates and calculates budget overrun risks.",
      systemPrompt: "Apply linear projections based on current average daily expenditures. Flag risk thresholds if projected totals approach income limits."
    },
    {
      name: "Notification Agent",
      role: "Alert System",
      icon: Bell,
      color: "text-blue-400 border-blue-500/20 bg-blue-500/5",
      description: "Triggers notifications, warning flags, and alert summaries when category expenditures exceed configured budget bounds.",
      systemPrompt: "Compare transaction updates against category limits. Generate Warning (>=80%) or Alert (>=100%) entries for user inbox."
    },
    {
      name: "Chatbot Agent",
      role: "User Interface",
      icon: Sparkles,
      color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
      description: "Converses with the user, retrieves grounded financial articles from RAG indexes, and outputs personalized suggestions.",
      systemPrompt: "Ground responses in RAG documents and integrate database statistics (income, spent, remaining) into conversations to maintain a helpful personal advisor tone."
    }
  ];

  const fetchLogs = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/agents/logs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setLogs(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    
    // Poll logs every 5 seconds to show active trace streams
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, [token]);

  const handleClearLogs = async () => {
    if (!confirm("Are you sure you want to clear agent trace histories?")) return;
    try {
      const response = await fetch('http://127.0.0.1:8000/api/agents/logs', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setLogs([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Cpu size={28} className="text-indigo-400 animate-spin-slow" />
            MCP Agent Workspace
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Observe the active Model Context Protocol (MCP) agent workflow running live diagnostics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchLogs} 
            className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-300 transition-all active:scale-95"
            title="Refresh logs"
          >
            <RefreshCw size={18} className={loading && logs.length === 0 ? "animate-spin text-indigo-400" : ""} />
          </button>
          {logs.length > 0 && (
            <button 
              onClick={handleClearLogs}
              className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all text-xs font-semibold flex items-center gap-1.5"
            >
              <Trash2 size={16} /> Clear Console
            </button>
          )}
        </div>
      </div>

      {/* Agents Graph / Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Agent Node Graph Map (Left panel) */}
        <div className="glass-panel lg:col-span-2 p-5 space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers size={18} className="text-indigo-400" />
              Active System Architecture
            </h2>
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-[10px] font-bold uppercase tracking-wider animate-pulse-subtle">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Orchestrator Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => {
              const IconComp = agent.icon;
              const isSelected = selectedAgent === agent.name;
              
              return (
                <div
                  key={agent.name}
                  onClick={() => setSelectedAgent(agent.name)}
                  className={`p-4 border rounded-2xl cursor-pointer transition-all duration-200 hover:border-indigo-500/40 relative overflow-hidden flex flex-col justify-between h-32 ${
                    isSelected 
                      ? 'border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/5' 
                      : 'border-slate-800 bg-slate-950/20'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h3 className="text-xs font-extrabold text-white tracking-wide">{agent.name}</h3>
                      <span className="text-[10px] text-slate-400 block font-semibold">{agent.role}</span>
                    </div>
                    <div className={`p-2 rounded-xl border ${agent.color}`}>
                      <IconComp size={16} />
                    </div>
                  </div>
                  
                  {/* Status Indicator */}
                  <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                    Ready
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Agent Specifications (Right panel) */}
        <div className="glass-panel lg:col-span-1 p-5 flex flex-col justify-between">
          {selectedAgent === 'Overview' ? (
            <div className="space-y-4 my-auto text-center p-6">
              <Cpu size={40} className="mx-auto text-indigo-500 mb-3" />
              <h3 className="text-sm font-bold text-white">Agent Specifications</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Click any agent node on the left dashboard to view its core responsibilities, operational parameters, and custom system prompt specifications.
              </p>
            </div>
          ) : (
            (() => {
              const agent = agents.find(a => a.name === selectedAgent);
              if (!agent) return null;
              const IconComp = agent.icon;
              
              return (
                <div className="space-y-4 h-full flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-extrabold text-white">{agent.name}</h3>
                        <span className="text-[10px] text-slate-400 font-semibold block">{agent.role}</span>
                      </div>
                      <div className={`p-2.5 rounded-xl border ${agent.color}`}>
                        <IconComp size={20} />
                      </div>
                    </div>
                    
                    <div className="space-y-3 pt-2">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Responsibility</span>
                        <p className="text-xs text-slate-300 font-medium leading-relaxed bg-slate-950/40 p-2.5 border border-slate-900 rounded-xl">
                          {agent.description}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">System Instructions</span>
                        <p className="text-xs text-indigo-300/80 font-mono leading-relaxed bg-indigo-950/20 p-2.5 border border-indigo-900/30 rounded-xl">
                          {agent.systemPrompt}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setSelectedAgent('Overview')}
                    className="w-full mt-4 py-2 border border-slate-800 rounded-xl text-[10px] font-bold uppercase text-slate-400 hover:bg-slate-900 transition-colors"
                  >
                    Back to System Overview
                  </button>
                </div>
              );
            })()
          )}
        </div>

      </div>

      {/* Terminal logs panel */}
      <div className="glass-panel flex flex-col overflow-hidden">
        <div className="glass-card-header bg-slate-900/20 flex items-center justify-between border-b border-slate-800">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Terminal size={18} className="text-indigo-400" />
            Collaboration Agent Output Console
          </h2>
          <span className="text-[10px] font-semibold text-slate-500">Auto-polling logs</span>
        </div>
        <div className="p-4 bg-slate-950/50 font-mono text-xs overflow-y-auto max-h-96 min-h-64 space-y-2.5">
          {logs.length === 0 ? (
            <div className="h-full py-16 flex flex-col items-center justify-center text-slate-600">
              <Terminal size={32} className="mb-2" />
              <p className="text-xs font-semibold">Console logs empty.</p>
              <p className="text-[10px] mt-1">Transaction entries spark agent activities. Add an expense to trigger traces.</p>
            </div>
          ) : (
            logs.map((log, idx) => {
              const time = log.timestamp.split('T')[1].split('.')[0]; // get HH:MM:SS
              
              return (
                <div key={idx} className="flex items-start gap-2 leading-relaxed animate-fade-in">
                  <span className="text-slate-600 flex-shrink-0">[{time}]</span>
                  <span className="text-indigo-400 font-bold flex-shrink-0">{log.agent_name}</span>
                  <span className="text-slate-500 font-semibold flex-shrink-0">&gt;</span>
                  <span className="text-yellow-400/90 font-bold flex-shrink-0">[{log.action}]</span>
                  <span className="text-slate-300 font-medium whitespace-pre-wrap">{log.message}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
