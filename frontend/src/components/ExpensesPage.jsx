import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Trash2, Edit2, Calendar, Info, X, Sparkles } from 'lucide-react';

export default function ExpensesPage({ token, triggerUpdate }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  // Form states
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(''); // Empty string for AI Auto
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dynamic theme hex code state
  const [brandHex, setBrandHex] = useState("#4f46e5");

  // Auto-categorization preview keyword list
  const [previewCategory, setPreviewCategory] = useState('Others');

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      let url = 'http://127.0.0.1:8000/api/expenses';
      const params = [];
      if (categoryFilter) params.push(`category=${categoryFilter}`);
      if (startDate) params.push(`start_date=${startDate}`);
      if (endDate) params.push(`end_date=${endDate}`);
      
      if (params.length > 0) {
        url += '?' + params.join('&');
      }

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setExpenses(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [token, categoryFilter, startDate, endDate]);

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

  // Real-time categorization preview
  useEffect(() => {
    if (!description.trim()) {
      setPreviewCategory('Others');
      return;
    }
    
    const desc_lower = description.toLowerCase();
    const rules = {
      "Food": ["restaurant", "mcdonald", "cafe", "pizza", "burger", "grocery", "swiggy", "zomato", "food", "dinner", "lunch", "breakfast", "starbucks", "supermarket", "subway", "kfc", "eats", "dining"],
      "Travel": ["uber", "ola", "taxi", "bus", "train", "flight", "metro", "petrol", "fuel", "auto", "ticket", "travel", "commute", "cab", "transport"],
      "Shopping": ["amazon", "flipkart", "zara", "h&m", "clothes", "shoes", "mall", "shop", "myntra", "purchase", "shopping", "store"],
      "Education": ["book", "course", "tuition", "school", "college", "fee", "udemy", "coursera", "stationery", "class", "tuition", "exam"],
      "Entertainment": ["netflix", "spotify", "movie", "cinema", "game", "concert", "bar", "club", "pub", "ticket", "play", "show", "gaming", "steam", "theater"],
      "Bills": ["rent", "electricity", "water", "gas", "internet", "wifi", "phone", "mobile", "recharge", "subscription", "bill", "invoice", "insurance"]
    };
    
    let matched = 'Others';
    for (const [cat, keywords] of Object.entries(rules)) {
      if (keywords.some(k => desc_lower.includes(k))) {
        matched = cat;
        break;
      }
    }
    setPreviewCategory(matched);
  }, [description]);

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setCategory('');
    setDate(new Date().toISOString().split('T')[0]);
    setFormError('');
    setEditingExpense(null);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          description,
          category: category || null, // None tells AI to auto-classify
          date
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Failed to add expense.');
      }

      setIsAddOpen(false);
      resetForm();
      fetchExpenses();
      if (triggerUpdate) triggerUpdate();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/expenses/${editingExpense.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          description,
          category,
          date
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Failed to update expense.');
      }

      setIsEditOpen(false);
      resetForm();
      fetchExpenses();
      if (triggerUpdate) triggerUpdate();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/expenses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchExpenses();
        if (triggerUpdate) triggerUpdate();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (exp) => {
    setEditingExpense(exp);
    setAmount(exp.amount.toString());
    setDescription(exp.description);
    setCategory(exp.category);
    setDate(exp.date);
    setIsEditOpen(true);
  };

  const filteredExpenses = expenses.filter(exp => 
    exp.description.toLowerCase().includes(search.toLowerCase())
  );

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Expenditures Log</h1>
          <p className="text-slate-400 text-sm mt-1">Manage and track your daily transactions.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsAddOpen(true); }}
          className="glass-button-primary flex items-center gap-2 self-start"
        >
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-panel p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search descriptions..."
            className="w-full pl-10 pr-4 py-2 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Category Filter */}
        <div className="relative">
          <Filter className="absolute left-3.5 top-3 text-slate-500" size={16} />
          <select
            className="w-full pl-10 pr-4 py-2 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-150 appearance-none cursor-pointer"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="Food">Food</option>
            <option value="Travel">Travel</option>
            <option value="Shopping">Shopping</option>
            <option value="Education">Education</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Bills">Bills</option>
            <option value="Others">Others</option>
          </select>
        </div>

        {/* Start Date */}
        <div className="relative flex items-center">
          <Calendar className="absolute left-3.5 text-slate-500" size={16} />
          <input
            type="date"
            placeholder="Start Date"
            className="w-full pl-10 pr-4 py-2 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-150"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        {/* End Date */}
        <div className="relative flex items-center">
          <Calendar className="absolute left-3.5 text-slate-505" size={16} />
          <input
            type="date"
            placeholder="End Date"
            className="w-full pl-10 pr-4 py-2 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-150"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* Expenses Table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-transparent">
            <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mb-3"></div>
            <p className="text-slate-400 text-xs">Loading ledger entries...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="text-center py-16 text-slate-500 bg-transparent">
            <p className="text-sm">No expenses matched your filter criteria.</p>
            {(search || categoryFilter || startDate || endDate) && (
              <button 
                onClick={() => { setSearch(''); setCategoryFilter(''); setStartDate(''); setEndDate(''); }} 
                className="mt-3 text-xs text-brand-500 font-bold underline hover:text-brand-400"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto bg-[#131d30]/30">
            <table className="w-full text-left text-sm text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0e1424]/60 text-xs text-slate-450 uppercase font-bold tracking-wider">
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                  <th className="py-3 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#1c283f]/20 transition-colors">
                    <td className="py-4 px-6 font-medium text-slate-100">{exp.description}</td>
                    <td className="py-4 px-6">
                      <span 
                        className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider"
                        style={{ 
                          backgroundColor: (categoryColors[exp.category] || "#64748b") + "18",
                          color: categoryColors[exp.category] || "#64748b",
                          border: `1px solid ${(categoryColors[exp.category] || "#64748b")}20`
                        }}
                      >
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-400 text-xs font-semibold">{exp.date}</td>
                    <td className="py-4 px-6 text-right font-black text-white text-base">₹{exp.amount}</td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => openEdit(exp)}
                          className="p-1.5 hover:bg-[#1e293b] rounded-lg text-slate-450 hover:text-slate-200 transition-all"
                          title="Edit transaction"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(exp.id)}
                          className="p-1.5 hover:bg-red-500/10 rounded-lg text-slate-450 hover:text-red-400 transition-all"
                          title="Delete transaction"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- ADD EXPENSE MODAL --- */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-[#131d30] border border-slate-800 rounded-3xl p-6 relative overflow-hidden animate-slide-in">
            <button 
              onClick={() => setIsAddOpen(false)}
              className="absolute right-4 top-4 p-1.5 bg-[#0e1424] border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
            <h2 className="text-lg font-bold text-white mb-5">Record Transaction</h2>
            
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold rounded-xl mb-4">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1.5">Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Starbucks coffee"
                  className="w-full glass-input text-xs"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full glass-input text-xs"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Date</label>
                <input
                  type="date"
                  required
                  className="w-full glass-input text-xs text-slate-300"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Category Assignment</label>
                <select
                  className="w-full glass-input text-xs text-slate-350 appearance-none cursor-pointer"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">✨ AI Intelligent Auto-Categorize</option>
                  <option value="Food">Food</option>
                  <option value="Travel">Travel</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Education">Education</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Bills">Bills</option>
                  <option value="Others">Others</option>
                </select>
                
                {!category && description.trim() && (
                  <div className="flex items-center gap-1.5 mt-2 bg-brand-500/10 border border-brand-500/20 px-3 py-1.5 rounded-xl text-brand-500 text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles size={12} className="animate-spin text-brand-500" />
                    <span>Real-time Preview: <strong>{previewCategory}</strong></span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsAddOpen(false)}
                  className="glass-button-secondary py-2 text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="glass-button-primary py-2 text-xs"
                >
                  {submitting ? 'Creating...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT EXPENSE MODAL --- */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-[#131d30] border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
            <button 
              onClick={() => setIsEditOpen(false)}
              className="absolute right-4 top-4 p-1.5 bg-[#0e1424] border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
            <h2 className="text-lg font-bold text-white mb-5">Edit Transaction</h2>
            
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold rounded-xl mb-4">
                {formError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Uber Ride"
                  className="w-full glass-input text-xs"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full glass-input text-xs"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Date</label>
                <input
                  type="date"
                  required
                  className="w-full glass-input text-xs text-slate-300"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1.5">Category Assignment</label>
                <select
                  className="w-full glass-input text-xs text-slate-350 appearance-none cursor-pointer"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Food">Food</option>
                  <option value="Travel">Travel</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Education">Education</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Bills">Bills</option>
                  <option value="Others">Others</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditOpen(false)}
                  className="glass-button-secondary py-2 text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="glass-button-primary py-2 text-xs"
                >
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
