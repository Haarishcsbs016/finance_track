import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, Wallet, AlertTriangle, AlertCircle, ArrowUpRight, 
  Plus, RefreshCw, Calendar, Tag, BarChart3, Activity, Sparkles 
} from 'lucide-react';

export default function Dashboard({ user, token, onNavigate, onAddExpenseClick }) {
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategoryHover, setActiveCategoryHover] = useState(null);
  const [activeTrendPoint, setActiveTrendPoint] = useState(null);

  // Dynamic theme hex code state
  const [brandHex, setBrandHex] = useState("#4f46e5");

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [expRes, budRes, logRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/expenses', { headers }),
        fetch('http://127.0.0.1:8000/api/budgets', { headers }),
        fetch('http://127.0.0.1:8000/api/agents/logs', { headers })
      ]);

      if (expRes.ok && budRes.ok && logRes.ok) {
        const expData = await expRes.json();
        const budData = await budRes.json();
        const logData = await logRes.json();
        
        setExpenses(expData);
        setBudgets(budData);
        setLogs(logData.slice(0, 4)); // Get latest 4 logs
      }
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  // Read brand color hex from CSS Custom Property dynamically
  useEffect(() => {
    const updateBrandHex = () => {
      const hex = getComputedStyle(document.documentElement).getPropertyValue('--brand-600-hex').trim();
      if (hex) {
        setBrandHex(hex);
      }
    };
    updateBrandHex();
    // Brief delay to ensure CSS variable is applied
    const timer = setTimeout(updateBrandHex, 100);
    return () => clearTimeout(timer);
  }, [expenses, budgets]);

  // Calculations
  const income = user?.monthly_income || 0;
  
  // Expenses this month
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthExpenses = expenses.filter(e => e.date.startsWith(currentMonthStr));
  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = income - totalSpent;
  
  // Category colors mapping (Using Brand Accent as primary)
  const categoryColors = {
    "Food": brandHex || "#4f46e5", // Dynamic theme primary color
    "Travel": "#10b981",          // Green
    "Shopping": "#db2777",        // Pink
    "Education": "#d97706",       // Amber
    "Entertainment": "#7c3aed",   // Purple
    "Bills": "#2563eb",           // Blue
    "Others": "#64748b",          // Slate
  };

  // Group by category
  const categorySummary = {};
  currentMonthExpenses.forEach(e => {
    const cat = e.category || "Others";
    categorySummary[cat] = (categorySummary[cat] || 0) + e.amount;
  });

  const categoryArray = Object.keys(categorySummary).map(cat => ({
    name: cat,
    value: categorySummary[cat],
    color: categoryColors[cat] || "#64748b"
  })).sort((a, b) => b.value - a.value);

  // Spend prediction (simple linear forecast)
  const currentDay = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyAverage = totalSpent / (currentDay || 1);
  const projectedSpend = dailyAverage * daysInMonth;
  const isBudgetRisk = projectedSpend > income;

  // Custom SVG Donut calculations
  const totalCategoryVal = categoryArray.reduce((sum, c) => sum + c.value, 0);
  const radius = 50;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  
  let currentOffset = 0;
  const donutSegments = categoryArray.map(cat => {
    const percentage = totalCategoryVal > 0 ? cat.value / totalCategoryVal : 0;
    const strokeLength = percentage * circumference;
    const offset = currentOffset;
    currentOffset += strokeLength;
    return {
      ...cat,
      strokeLength,
      strokeOffset: circumference - offset,
      percentage
    };
  });

  // Trend Line data (last 7 days)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const formattedLabel = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
    last7Days.push({ dateStr, label: formattedLabel, value: 0 });
  }

  expenses.forEach(e => {
    const idx = last7Days.findIndex(day => day.dateStr === e.date);
    if (idx !== -1) {
      last7Days[idx].value += e.amount;
    }
  });

  // Calculate coordinates for SVG line path (Width: 380, Height: 120, padding: 25)
  const chartW = 380;
  const chartH = 120;
  const paddingX = 35;
  const paddingY = 20;
  const maxVal = Math.max(...last7Days.map(d => d.value), 1000);

  const points = last7Days.map((day, idx) => {
    const x = paddingX + (idx * (chartW - 2 * paddingX) / 6);
    const y = (chartH - paddingY) - (day.value * (chartH - 2 * paddingY) / maxVal);
    return { x, y, label: day.label, value: day.value, dateStr: day.dateStr };
  });

  const linePath = points.length > 0 
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length-1].x} ${chartH - paddingY} L ${points[0].x} ${chartH - paddingY} Z`
    : '';

  // Generate Simple personalized insights bullet list
  const getSimpleInsights = () => {
    const insights = [];
    if (totalSpent === 0) {
      insights.push("No transactions logged. Get started by entering an expense in the Ledger Log.");
      insights.push("Setup a monthly budget planner template to track category thresholds.");
      return insights;
    }
    
    if (isBudgetRisk) {
      insights.push(`Your spending rate is high. Projected month-end is ₹${Math.round(projectedSpend)}, exceeding your ₹{income} income.`);
    } else {
      insights.push("Excellent run-rate! Your projected monthly spending fits within your income buffer.");
    }
    
    if (categoryArray.length > 0) {
      const topCat = categoryArray[0];
      const pct = (topCat.value / totalSpent) * 100;
      if (topCat.name === "Food" && pct > 25) {
        insights.push(`Your Food expenses represent ${pct.toFixed(0)}% of total spends. Cooking at home can save up to 15% immediately.`);
      } else if (topCat.name === "Shopping" && pct > 20) {
        insights.push(`Shopping accounts for ${pct.toFixed(0)}% of spends. We recommend implementing a 24-hour waiting rule for non-essentials.`);
      } else {
        insights.push(`Your largest spending category is ${topCat.name} (₹${topCat.value}).`);
      }
    }
    
    const nearOver = budgets.filter(b => b.spent_amount >= b.limit_amount * 0.8 && b.limit_amount > 0);
    if (nearOver.length > 0) {
      insights.push(`Warning: You have used over 80% of budget allocations in ${nearOver.map(b => b.category).join(', ')}.`);
    } else {
      insights.push("All category budgets are currently within safe limits.");
    }
    
    return insights;
  };

  const simpleInsights = getSimpleInsights();

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white font-sans flex items-center gap-2">
            <Activity className="text-brand-500" />
            Dashboard Console
          </h1>
          <p className="text-slate-400 text-sm mt-1">Hello, {user?.name}. Here is a clean view of your financial ledgers.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchDashboardData} 
            className="p-2.5 bg-[#131d30] border border-slate-800 rounded-xl hover:bg-[#1c283f] text-slate-300 transition-all active:scale-95 shadow-sm"
            title="Refresh statistics"
          >
            <RefreshCw size={18} className={loading ? "animate-spin text-brand-500" : ""} />
          </button>
          <button 
            onClick={onAddExpenseClick}
            className="glass-button-primary flex items-center gap-2 text-sm"
          >
            <Plus size={18} />
            Add Transaction
          </button>
        </div>
      </div>

      {loading && expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-[#131d30] border border-slate-800 rounded-2xl">
          <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-400 text-sm">Loading financial parameters...</p>
        </div>
      ) : (
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Income */}
            <div className="glass-panel p-5 flex flex-col justify-between h-28">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Monthly Income</span>
                  <h3 className="text-2xl font-black text-white mt-1">₹{income.toLocaleString('en-IN')}</h3>
                </div>
                <div className="p-2 bg-brand-500/10 rounded-xl text-brand-500 border border-brand-500/20">
                  <Wallet size={18} />
                </div>
              </div>
              <button 
                onClick={() => onNavigate('budgets')} 
                className="text-[10px] text-brand-500 hover:text-brand-400 font-semibold flex items-center gap-0.5 mt-2 self-start"
              >
                Configure Income <ArrowUpRight size={12} />
              </button>
            </div>

            {/* Card 2: Spent */}
            <div className="glass-panel p-5 flex flex-col justify-between h-28">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Total Spent</span>
                  <h3 className="text-2xl font-black text-white mt-1">₹{totalSpent.toLocaleString('en-IN')}</h3>
                </div>
                <div className="p-2 bg-pink-500/10 rounded-xl text-pink-400 border border-pink-500/20">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                Spent across <span className="text-slate-200 font-bold">{currentMonthExpenses.length}</span> items.
              </div>
            </div>

            {/* Card 3: Remaining Balance */}
            <div className="glass-panel p-5 flex flex-col justify-between h-28">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Remaining Buffer</span>
                  <h3 className={`text-2xl font-black mt-1 ${remainingBudget >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    ₹{remainingBudget.toLocaleString('en-IN')}
                  </h3>
                </div>
                <div className={`p-2 rounded-xl border ${
                  remainingBudget >= 0 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-red-500/10 text-red-400 border-red-500/20'
                }`}>
                  <AlertCircle size={18} />
                </div>
              </div>
              <div className="text-[10px] text-slate-405 font-medium">
                {remainingBudget >= 0 ? 'Within budget bounds.' : 'Warning: Budget overdrawn!'}
              </div>
            </div>

            {/* Card 4: Projected End */}
            <div className={`glass-panel p-5 flex flex-col justify-between h-28 border-l-4 ${
              isBudgetRisk ? 'border-l-amber-500 bg-amber-500/5' : 'border-l-brand-600'
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Projected Spend</span>
                  <h3 className="text-2xl font-black text-white mt-1">₹{Math.round(projectedSpend).toLocaleString('en-IN')}</h3>
                </div>
                <div className={`p-2 rounded-xl border ${
                  isBudgetRisk 
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                    : 'bg-brand-500/10 text-brand-500 border-brand-500/20'
                }`}>
                  <AlertTriangle size={18} />
                </div>
              </div>
              <div className="text-[10px] font-medium text-slate-405">
                {isBudgetRisk ? (
                  <span className="text-amber-400 font-bold">May exceed salary limits</span>
                ) : (
                  <span className="text-emerald-450 font-bold">Safe run-rate limit</span>
                )}
              </div>
            </div>
          </div>

          {/* Core Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Visual 1: Clean Donut Chart */}
            <div className="glass-panel lg:col-span-1 flex flex-col">
              <div className="glass-card-header">
                <h2 className="text-sm font-bold text-white">Expenses by Category</h2>
                <span className="text-[10px] bg-brand-500/10 border border-brand-500/20 px-2 py-0.5 rounded text-brand-500 font-semibold font-mono">Share</span>
              </div>
              <div className="p-6 flex-1 flex flex-col items-center justify-center bg-[#131d30]/40 rounded-b-2xl">
                {currentMonthExpenses.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-slate-550 text-xs font-semibold">No transactions recorded this month.</p>
                  </div>
                ) : (
                  <>
                    <div className="relative w-40 h-40 mb-6 animate-pulse-subtle">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                        {/* Background track (Dark) */}
                        <circle
                           cx="60"
                           cy="60"
                           r={radius}
                           fill="transparent"
                           stroke="#1e293b"
                           strokeWidth={strokeWidth - 2}
                        />
                        {/* Segments */}
                        {donutSegments.map((seg, idx) => (
                          <circle
                            key={idx}
                            cx="60"
                            cy="60"
                            r={radius}
                            fill="transparent"
                            stroke={seg.color}
                            strokeWidth={activeCategoryHover === seg.name ? strokeWidth + 2 : strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={seg.strokeOffset}
                            strokeLinecap="round"
                            className="transition-all duration-200 cursor-pointer"
                            onMouseEnter={() => setActiveCategoryHover(seg.name)}
                            onMouseLeave={() => setActiveCategoryHover(null)}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                        {activeCategoryHover ? (
                          <>
                            <span className="text-slate-500 text-[9px] uppercase tracking-wider font-bold">
                              {activeCategoryHover}
                            </span>
                            <span className="text-white text-sm font-extrabold mt-0.5">
                              ₹{categorySummary[activeCategoryHover]?.toLocaleString('en-IN') || 0}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-slate-500 text-[8px] uppercase tracking-wider font-bold">
                              Total spent
                            </span>
                            <span className="text-white text-base font-black mt-0.5">
                              ₹{totalSpent.toLocaleString('en-IN')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Category Legend list */}
                    <div className="w-full space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {donutSegments.map((seg, idx) => (
                        <div 
                          key={idx} 
                          className={`flex items-center justify-between p-1 rounded-xl transition-all duration-200 ${
                            activeCategoryHover === seg.name ? 'bg-[#0e1424] border border-slate-800' : 'border border-transparent'
                          }`}
                          onMouseEnter={() => setActiveCategoryHover(seg.name)}
                          onMouseLeave={() => setActiveCategoryHover(null)}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }}></span>
                            <span className="text-slate-350 text-xs font-semibold">{seg.name}</span>
                          </div>
                          <div className="text-right flex items-center gap-2">
                            <span className="text-white text-xs font-bold">₹{seg.value.toLocaleString('en-IN')}</span>
                            <span className="text-slate-500 text-[9px] font-semibold">({(seg.percentage * 100).toFixed(0)}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Visual 2: Trend Graph & Simple Recommendations */}
            <div className="glass-panel lg:col-span-2 flex flex-col p-6 space-y-6">
              
              {/* Daily Trend line */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <TrendingUp size={16} className="text-brand-500" />
                    Spending Trend (Last 7 Days)
                  </h2>
                  <span className="text-[10px] text-slate-405 font-bold uppercase tracking-wider">
                    {activeTrendPoint ? `${activeTrendPoint.label}: ₹${activeTrendPoint.value}` : "Hover points for details"}
                  </span>
                </div>
                
                <div className="w-full relative bg-[#0e1424]/40 border border-slate-800 rounded-2xl p-4 overflow-hidden">
                  <svg className="w-full h-28" viewBox="0 0 380 120" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={brandHex} stopOpacity="0.22" />
                        <stop offset="100%" stopColor={brandHex} stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    
                    {/* Grids */}
                    <line x1={paddingX} y1="20" x2={chartW - paddingX} y2="20" stroke="#1e293b" strokeDasharray="3,3" />
                    <line x1={paddingX} y1="60" x2={chartW - paddingX} y2="60" stroke="#1e293b" strokeDasharray="3,3" />
                    <line x1={paddingX} y1="100" x2={chartW - paddingX} y2="100" stroke="#1e293b" strokeDasharray="3,3" />
                    
                    {/* Area fill */}
                    {areaPath && <path d={areaPath} fill="url(#chartGradient)" />}
                    
                    {/* Path line */}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke={brandHex}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    
                    {/* Data Points */}
                    {points.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r={activeTrendPoint?.dateStr === pt.dateStr ? "5.5" : "3.5"}
                        fill="#0b0f19"
                        stroke={brandHex}
                        strokeWidth="2.5"
                        className="cursor-pointer transition-all duration-150"
                        onMouseEnter={() => setActiveTrendPoint(pt)}
                        onMouseLeave={() => setActiveTrendPoint(null)}
                      />
                    ))}
                  </svg>
                  
                  {/* labels */}
                  <div className="flex justify-between px-[20px] pt-1.5 text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                    {points.map((pt, idx) => (
                      <span key={idx} className="w-12 text-center">{pt.label}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Simple Personalized Recommendations */}
              <div className="space-y-3 pt-2 border-t border-slate-800 flex-1">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles size={14} className="text-brand-500 animate-pulse-subtle" />
                  Personalized Advisor Insights
                </h3>
                <div className="bg-[#0e1424] border border-slate-800 rounded-xl p-4 space-y-2">
                  {simpleInsights.map((insight, idx) => (
                    <div key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0"></span>
                      <p>{insight}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </>
      )}

      {/* Bottom Grid: Budgets & MCP Stream */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Category Budgets list */}
          <div className="glass-panel lg:col-span-2 flex flex-col">
            <div className="glass-card-header">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Tag size={16} className="text-pink-400" />
                Active Category Limits
              </h2>
              <button 
                onClick={() => onNavigate('budgets')} 
                className="text-xs text-brand-500 hover:text-brand-400 font-bold animate-pulse-subtle"
              >
                Adjust limits
              </button>
            </div>
            <div className="p-4 flex-1">
              {budgets.length === 0 ? (
                <div className="p-6 bg-[#0e1424] border border-slate-800 rounded-xl text-center">
                  <p className="text-slate-550 text-xs mb-3 font-semibold">No category limits set.</p>
                  <button 
                    onClick={() => onNavigate('budgets')}
                    className="px-4 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-500 text-xs font-bold rounded-xl hover:bg-brand-500/20 transition-all shadow-sm"
                  >
                    AI Templates Planner
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {budgets.map((b) => {
                    const percent = b.limit_amount > 0 ? (b.spent_amount / b.limit_amount) * 100 : 0;
                    let progressColor = "bg-brand-600";
                    let textColor = "text-brand-500";
                    
                    if (percent >= 100) {
                      progressColor = "bg-red-500";
                      textColor = "text-red-400";
                    } else if (percent >= 80) {
                      progressColor = "bg-amber-500";
                      textColor = "text-amber-400";
                    } else if (percent >= 50) {
                      progressColor = "bg-brand-600";
                      textColor = "text-brand-500";
                    } else {
                      progressColor = "bg-emerald-500";
                      textColor = "text-emerald-400";
                    }

                    return (
                      <div key={b.id} className="p-3 bg-[#0e1424] border border-slate-800 rounded-xl space-y-1.5">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-slate-300 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: categoryColors[b.category] }}></span>
                            {b.category}
                          </span>
                          <span className="text-slate-550 font-semibold">
                            Spent ₹{b.spent_amount} of ₹{b.limit_amount}
                          </span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between items-center text-[9px] font-bold">
                          <span className={textColor}>{percent.toFixed(0)}% used</span>
                          <span className="text-slate-550">
                            {(b.limit_amount - b.spent_amount) >= 0 
                              ? `₹${b.limit_amount - b.spent_amount} left` 
                              : `₹${Math.abs(b.limit_amount - b.spent_amount)} over`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* MCP Agent Diagnostics stream */}
          <div className="glass-panel lg:col-span-1 flex flex-col">
            <div className="glass-card-header">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-ping"></span>
                MCP Workflow Diagnostics
              </h2>
              <button 
                onClick={() => onNavigate('agents')} 
                className="text-xs text-brand-500 hover:text-brand-400 font-bold"
              >
                Workspace
              </button>
            </div>
            <div className="p-4 flex-1 space-y-3.5 max-h-72 overflow-y-auto bg-[#131d30]/40 rounded-b-2xl">
              {logs.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-slate-550 text-xs font-semibold">No active logs. Transactions trigger agent workflows.</p>
                </div>
              ) : (
                logs.map((log, idx) => (
                  <div key={idx} className="p-3 bg-[#0e1424] border border-slate-800 rounded-xl space-y-1.5">
                    <div className="flex justify-between items-center text-[9px] font-bold">
                      <span className="text-brand-500 uppercase tracking-wider">{log.agent_name}</span>
                      <span className="text-slate-550 font-medium">{log.action}</span>
                    </div>
                    <p className="text-xs text-slate-350 font-mono leading-relaxed truncate-2-lines">{log.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
