import React, { useState, useEffect } from 'react';
import { Tag, Sparkles, Save, CheckCircle, HelpCircle, DollarSign } from 'lucide-react';

export default function BudgetsPage({ user, token, triggerUpdate }) {
  const [budgets, setBudgets] = useState([]);
  const [incomeInput, setIncomeInput] = useState('');
  const [savingIncome, setSavingIncome] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Custom budget inputs
  const [limits, setLimits] = useState({
    Food: '',
    Travel: '',
    Shopping: '',
    Education: '',
    Entertainment: '',
    Bills: '',
    Others: ''
  });

  // AI recommendations
  const [selectedTemplate, setSelectedTemplate] = useState('50/30/20');
  const [recs, setRecs] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);

  // Dynamic theme hex code state
  const [brandHex, setBrandHex] = useState("#4f46e5");

  const categories = ["Food", "Travel", "Shopping", "Education", "Entertainment", "Bills", "Others"];

  const currentMonthStr = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  };

  const fetchBudgets = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(`http://127.0.0.1:8000/api/budgets?month=${currentMonthStr()}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setBudgets(data);
        
        // Populate inputs
        const newLimits = { Food: '', Travel: '', Shopping: '', Education: '', Entertainment: '', Bills: '', Others: '' };
        data.forEach(b => {
          if (b.category in newLimits) {
            newLimits[b.category] = b.limit_amount.toString();
          }
        });
        setLimits(newLimits);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRecommendations = async (templateName) => {
    setRecsLoading(true);
    try {
      const incomeVal = parseFloat(incomeInput) || user?.monthly_income || 10000;
      const response = await fetch('http://127.0.0.1:8000/api/budgets/recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          income: incomeVal,
          template_type: templateName
        })
      });

      if (response.ok) {
        const data = await response.json();
        setRecs(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRecsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setIncomeInput(user.monthly_income.toString());
    }
    fetchBudgets();
  }, [token, user]);

  useEffect(() => {
    if (incomeInput) {
      fetchRecommendations(selectedTemplate);
    }
  }, [selectedTemplate, incomeInput]);

  // Read brand color hex from CSS Custom Property dynamically
  useEffect(() => {
    const updateBrandHex = () => {
      const hex = getComputedStyle(document.documentElement).getPropertyValue('--brand-600-hex').trim();
      if (hex) {
        setBrandHex(hex);
      }
    };
    updateBrandHex();
    const timer = setTimeout(updateBrandHex, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleIncomeSave = async (e) => {
    e.preventDefault();
    setSavingIncome(true);
    setSaveSuccess(false);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          monthly_income: parseFloat(incomeInput) || 0
        })
      });
      if (response.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        if (triggerUpdate) triggerUpdate();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingIncome(false);
    }
  };

  const handleBudgetSave = async (categoryName) => {
    const limitVal = parseFloat(limits[categoryName]);
    if (isNaN(limitVal)) return;

    try {
      const response = await fetch('http://127.0.0.1:8000/api/budgets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          category: categoryName,
          limit_amount: limitVal,
          month: currentMonthStr()
        })
      });
      if (response.ok) {
        fetchBudgets();
        if (triggerUpdate) triggerUpdate();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApplyTemplate = async () => {
    if (recs.length === 0) return;
    
    try {
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };
      
      const promises = recs.map(rec => 
        fetch('http://127.0.0.1:8000/api/budgets', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            category: rec.category,
            limit_amount: rec.limit_amount,
            month: currentMonthStr()
          })
        })
      );

      await Promise.all(promises);
      fetchBudgets();
      if (triggerUpdate) triggerUpdate();
    } catch (err) {
      console.error("Failed to apply budget template", err);
    }
  };

  const categoryColors = {
    "Food": brandHex || "#4f46e5",
    "Travel": "#10b981",
    "Shopping": "#db2777",
    "Education": "#d97706",
    "Entertainment": "#7c3aed",
    "Bills": "#2563eb",
    "Others": "#64748b",
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white font-sans">Budget Planner</h1>
        <p className="text-slate-400 text-sm mt-1">Set spending thresholds and use AI models to recommend optimal allocations.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panel 1: Income Setup & AI Templates */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Income Form */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <DollarSign size={18} className="text-emerald-400" />
              Configure Income
            </h2>
            <form onSubmit={handleIncomeSave} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Monthly Net Income (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 20000"
                  className="w-full glass-input text-xs"
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={savingIncome}
                className="w-full glass-button-primary py-2 text-xs flex items-center justify-center gap-1.5"
              >
                {savingIncome ? 'Updating...' : saveSuccess ? (
                  <>
                    <CheckCircle size={14} /> Updated Successfully
                  </>
                ) : (
                  <>
                    <Save size={14} /> Save Income
                  </>
                )}
              </button>
            </form>
          </div>

          {/* AI Recommended Templates */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles size={18} className="text-brand-500 animate-pulse-subtle" />
              AI Budget Recommendations
            </h2>
            <p className="text-slate-405 text-xs leading-relaxed">
              Select an allocation strategy customized by financial planners to split your income automatically.
            </p>

            <div className="grid grid-cols-3 gap-2">
              {['50/30/20', 'student', 'savings-focused'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedTemplate(type)}
                  className={`py-2 px-1 text-center font-bold text-[9px] uppercase rounded-xl border transition-all ${
                    selectedTemplate === type 
                      ? 'bg-brand-500/10 border-brand-500/25 text-brand-500'
                      : 'bg-[#0b0f19] border-slate-800 text-slate-450 hover:border-slate-700'
                  }`}
                >
                  {type === 'savings-focused' ? 'Savings' : type}
                </button>
              ))}
            </div>

            {/* Recommendations Preview */}
            <div className="bg-[#0e1424] border border-slate-800 rounded-xl p-3.5 space-y-2">
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">
                Template Preview ({selectedTemplate})
              </span>
              
              {recsLoading ? (
                <div className="py-8 flex justify-center">
                  <div className="w-5 h-5 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {recs.map((rec, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 font-semibold">{rec.category} ({rec.percentage}%)</span>
                      <span className="text-white font-bold">₹{rec.limit_amount}</span>
                    </div>
                  ))}
                  <button 
                    onClick={handleApplyTemplate}
                    className="w-full mt-4 bg-brand-500/10 border border-brand-500/20 text-brand-500 hover:bg-brand-500/20 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                  >
                    Apply AI Template
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Panel 2: Configure Specific Category Budgets */}
        <div className="glass-panel lg:col-span-2 flex flex-col">
          <div className="glass-card-header bg-[#0e1424]/60">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Tag size={18} className="text-brand-500" />
              Category Budget Limits
            </h2>
            <span className="text-xs bg-[#131d30] border border-slate-800 px-2.5 py-0.5 rounded-xl text-slate-400 font-semibold">
              Month: {currentMonthStr()}
            </span>
          </div>
          <div className="p-6 space-y-4 flex-1 bg-[#131d30]/40 rounded-b-2xl">
            <div className="space-y-3.5">
              {categories.map((cat) => {
                const record = budgets.find(b => b.category === cat);
                const spent = record ? record.spent_amount : 0;
                
                return (
                  <div key={cat} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 bg-[#0e1424] border border-slate-800 rounded-xl">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">{cat}</span>
                        {record && spent > record.limit_amount && (
                          <span className="text-[9px] bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded-xl text-red-400 font-bold uppercase animate-pulse">
                            Overspent
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        Spent: <strong className="text-slate-350 font-bold">₹{spent}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-slate-500 text-xs font-bold">₹</span>
                        <input
                          type="number"
                          placeholder="No limit"
                          className="w-32 pl-6 pr-3 py-1.5 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
                          value={limits[cat]}
                          onChange={(e) => setLimits({ ...limits, [cat]: e.target.value })}
                        />
                      </div>
                      <button 
                        onClick={() => handleBudgetSave(cat)}
                        className="py-2 px-3 bg-brand-500/10 border border-brand-500/20 text-brand-500 text-xs font-bold rounded-xl hover:bg-brand-500/25 transition-all active:scale-95"
                      >
                        Set
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
