import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, LayoutDashboard, ScrollText, PieChart, BookOpen, 
  Sparkles, Cpu, Bell, LogOut, Menu, X, ArrowUpRight 
} from 'lucide-react';

import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ExpensesPage from './components/ExpensesPage';
import BudgetsPage from './components/BudgetsPage';
import RagPage from './components/RagPage';
import ChatbotPage from './components/ChatbotPage';
import AgentWorkspace from './components/AgentWorkspace';

// Curated premium dynamic theme configurations
const themes = {
  indigo: {
    name: 'Sleek Indigo',
    colorClass: 'bg-indigo-600',
    colors: {
      '--brand-50-rgb': '238 242 255',
      '--brand-100-rgb': '224 231 255',
      '--brand-200-rgb': '199 210 254',
      '--brand-500-rgb': '99 102 241',
      '--brand-600-rgb': '79 70 229',
      '--brand-700-rgb': '67 56 202',
      '--brand-900-rgb': '49 46 129',
      '--brand-600-hex': '#4f46e5',
    }
  },
  teal: {
    name: 'Classic Teal',
    colorClass: 'bg-teal-600',
    colors: {
      '--brand-50-rgb': '240 253 250',
      '--brand-100-rgb': '204 251 241',
      '--brand-200-rgb': '153 246 228',
      '--brand-500-rgb': '20 184 166',
      '--brand-600-rgb': '13 148 136',
      '--brand-700-rgb': '15 118 110',
      '--brand-900-rgb': '17 94 89',
      '--brand-600-hex': '#0d9488',
    }
  },
  violet: {
    name: 'Cyber Violet',
    colorClass: 'bg-violet-600',
    colors: {
      '--brand-50-rgb': '245 243 255',
      '--brand-100-rgb': '237 233 254',
      '--brand-200-rgb': '221 214 254',
      '--brand-500-rgb': '139 92 246',
      '--brand-600-rgb': '124 58 237',
      '--brand-700-rgb': '109 40 217',
      '--brand-900-rgb': '76 29 149',
      '--brand-600-hex': '#7c3aed',
    }
  },
  emerald: {
    name: 'Mint Wealth',
    colorClass: 'bg-emerald-600',
    colors: {
      '--brand-50-rgb': '236 253 245',
      '--brand-100-rgb': '209 250 229',
      '--brand-200-rgb': '167 243 208',
      '--brand-500-rgb': '16 185 129',
      '--brand-600-rgb': '5 150 105',
      '--brand-700-rgb': '4 120 87',
      '--brand-900-rgb': '6 78 59',
      '--brand-600-hex': '#059669',
    }
  },
  rose: {
    name: 'Rose Coral',
    colorClass: 'bg-rose-600',
    colors: {
      '--brand-50-rgb': '255 241 242',
      '--brand-100-rgb': '255 228 230',
      '--brand-200-rgb': '254 205 211',
      '--brand-500-rgb': '244 63 94',
      '--brand-600-rgb': '225 29 72',
      '--brand-700-rgb': '190 18 60',
      '--brand-900-rgb': '136 19 55',
      '--brand-600-hex': '#e11d48',
    }
  },
  amber: {
    name: 'Amber Glow',
    colorClass: 'bg-amber-600',
    colors: {
      '--brand-50-rgb': '255 251 235',
      '--brand-100-rgb': '254 243 199',
      '--brand-200-rgb': '253 230 138',
      '--brand-500-rgb': '245 158 11',
      '--brand-600-rgb': '217 119 6',
      '--brand-700-rgb': '180 83 9',
      '--brand-900-rgb': '120 53 15',
      '--brand-600-hex': '#d97706',
    }
  },
  blue: {
    name: 'Royal Blue',
    colorClass: 'bg-blue-600',
    colors: {
      '--brand-50-rgb': '239 246 255',
      '--brand-100-rgb': '219 234 254',
      '--brand-200-rgb': '191 219 254',
      '--brand-500-rgb': '59 130 246',
      '--brand-600-rgb': '37 99 235',
      '--brand-700-rgb': '29 78 216',
      '--brand-900-rgb': '30 58 138',
      '--brand-600-hex': '#2563eb',
    }
  }
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Theme management states
  const [themeColor, setThemeColor] = useState(localStorage.getItem('themeColor') || 'indigo');
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  // Trigger modals from other tabs
  const [openAddModalTrigger, setOpenAddModalTrigger] = useState(false);

  // Apply CSS Variables on theme change
  useEffect(() => {
    const selectedTheme = themes[themeColor] || themes.indigo;
    Object.entries(selectedTheme.colors).forEach(([key, val]) => {
      document.documentElement.style.setProperty(key, val);
    });
    localStorage.setItem('themeColor', themeColor);
  }, [themeColor]);

  const handleAuthSuccess = (newToken, newUser) => {
    setToken(newToken);
    setUser(newToken ? newUser : null);
    setCurrentTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setCurrentTab('dashboard');
  };

  const fetchUserProfile = async () => {
    if (!token) return;
    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      } else if (response.status === 401) {
        handleLogout();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const response = await fetch('http://127.0.0.1:8000/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationRead = async (id) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/notifications/mark-all-read', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserProfile();
      fetchNotifications();

      // Poll notifications every 8 seconds
      const interval = setInterval(fetchNotifications, 8000);
      return () => clearInterval(interval);
    }
  }, [token]);

  const handleNavigate = (tab) => {
    setCurrentTab(tab);
    setMobileMenuOpen(false);
  };

  if (!token) {
    return <Login onAuthSuccess={handleAuthSuccess} />;
  }

  const unreadNotifications = notifications.filter(n => !n.read);

  // Nav items configuration
  const navigationItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', name: 'Ledger Log', icon: ScrollText },
    { id: 'budgets', name: 'Budget Planner', icon: PieChart },
    { id: 'rag', name: 'Document Library', icon: BookOpen },
    { id: 'chatbot', name: 'AI Mentor', icon: Sparkles },
    { id: 'agents', name: 'Agent Workspace', icon: Cpu },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative bg-[#0b0f19] text-slate-200">
      
      {/* SIDEBAR - Desktop (Clean White) */}
      <aside className="hidden md:flex flex-col w-64 bg-[#0e1424] border-r border-slate-800 p-5 z-20 flex-shrink-0">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="p-2 bg-brand-500/10 rounded-xl text-brand-500 border border-brand-500/20">
            <ShieldCheck size={22} />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-white">Nexus</span>
        </div>

        <nav className="space-y-1 flex-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive 
                    ? 'bg-brand-500/10 border border-brand-500/20 text-brand-500 shadow-sm shadow-brand-500/5' 
                    : 'text-slate-400 hover:bg-[#131d30] hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon size={18} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="pt-4 border-t border-slate-850 flex flex-col gap-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-brand-600 flex items-center justify-center font-bold text-white uppercase text-sm shadow-sm shadow-brand-600/20">
              {user?.name?.slice(0, 2) || 'US'}
            </div>
            <div className="overflow-hidden">
              <span className="block text-sm font-bold text-white truncate">{user?.name}</span>
              <span className="block text-[10px] text-slate-400 truncate font-semibold uppercase tracking-wide">
                Income: ₹{user?.monthly_income}
              </span>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800 bg-[#131d30] text-slate-400 hover:text-red-500 hover:border-red-500/30 transition-all cursor-pointer active:scale-95"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <header className="md:hidden bg-[#0e1424] border-b border-slate-800 p-4 flex items-center justify-between z-30 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-brand-500/10 rounded-lg text-brand-500">
            <ShieldCheck size={18} />
          </div>
          <span className="font-extrabold text-base text-white tracking-tight">Nexus</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Notification Button - Mobile */}
          <button 
            onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
            className="p-2 bg-[#131d30] rounded-xl text-slate-300 relative border border-slate-800"
          >
            <Bell size={16} />
            {unreadNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[8px] font-bold">
                {unreadNotifications.length}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 bg-[#131d30] rounded-xl text-slate-300 border border-slate-800"
          >
            <Menu size={16} />
          </button>
        </div>
      </header>

      {/* MOBILE MENU NAV SCREEN */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-[#0b0f19] z-40 flex flex-col p-5">
          <div className="flex justify-between items-center mb-8">
            <span className="font-extrabold text-xl text-white">Navigation</span>
            <button 
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 bg-[#131d30] rounded-xl text-slate-300 border border-slate-800"
            >
              <X size={16} />
            </button>
          </div>
          <nav className="space-y-2 flex-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-4 py-3 px-4 rounded-xl text-sm font-bold ${
                    currentTab === item.id ? 'bg-brand-500/10 text-brand-500' : 'text-slate-400'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          {/* Theme Selector - Mobile */}
          <div className="border-t border-slate-800 pt-4 pb-4 mb-4">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 px-2">Theme Accent</span>
            <div className="grid grid-cols-7 gap-2 px-1">
              {Object.entries(themes).map(([key, t]) => (
                <button
                  key={key}
                  onClick={() => setThemeColor(key)}
                  className={`aspect-square rounded-xl flex items-center justify-center border transition-all ${
                    themeColor === key ? 'border-brand-500 bg-[#131d30]' : 'border-slate-800 bg-[#0e1424]'
                  }`}
                  title={t.name}
                >
                  <span className={`w-4 h-4 rounded-full ${t.colorClass}`}></span>
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold border border-slate-800 text-slate-400 hover:text-red-500"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      )}

      {/* DESKTOP TOP BAR & MAIN CONTENTS */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header - Desktop Only */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-[#0e1424] border-b border-slate-800 sticky top-0 z-10 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Console Status</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Theme Picker Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowThemeDropdown(!showThemeDropdown)}
                className="p-2.5 rounded-xl border border-slate-800 bg-[#131d30] text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center cursor-pointer active:scale-95"
                title="Change theme color"
              >
                <div className={`w-4.5 h-4.5 rounded-full ${themes[themeColor]?.colorClass} animate-pulse-subtle shadow-sm`}></div>
              </button>
              
              {showThemeDropdown && (
                <div className="absolute right-0 mt-3 w-56 glass-panel bg-[#131d30] border border-slate-800 rounded-2xl shadow-lg p-3 space-y-2.5 z-30 animate-slide-in">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800 pb-1.5">
                    Select Accent Palette
                  </div>
                  <div className="space-y-1">
                    {Object.entries(themes).map(([key, t]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setThemeColor(key);
                          setShowThemeDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                          themeColor === key 
                            ? 'bg-brand-500/10 text-brand-500' 
                            : 'text-slate-350 hover:bg-[#1c283f] hover:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-3 h-3 rounded-full ${t.colorClass}`}></span>
                          {t.name}
                        </div>
                        {themeColor === key && <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                className={`p-2.5 rounded-xl border transition-all relative cursor-pointer active:scale-95 ${
                  unreadNotifications.length > 0 
                    ? 'bg-brand-500/10 text-brand-500 border-brand-500/20' 
                    : 'bg-[#131d30] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Bell size={18} className={unreadNotifications.length > 0 ? "animate-pulse" : ""} />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-brand-500 border border-[#0e1424] text-white rounded-full flex items-center justify-center text-[9px] font-black shadow-sm animate-pulse-subtle">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {/* Notification Dropdown overlay */}
              {showNotificationsDropdown && (
                <div className="absolute right-0 mt-3 w-80 glass-panel bg-[#131d30] border border-slate-800 rounded-2xl shadow-lg p-4 space-y-3 z-30 animate-slide-in">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 flex-shrink-0">
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      Notifications ({unreadNotifications.length})
                    </span>
                    {unreadNotifications.length > 0 && (
                      <button 
                        onClick={handleMarkAllNotificationsRead}
                        className="text-[10px] text-brand-500 hover:text-brand-400 font-semibold"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                      <div className="py-6 text-center text-slate-500 text-xs font-semibold">
                        Inbox clean. No budget alerts.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => handleNotificationRead(n.id)}
                          className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                            n.read 
                              ? 'bg-[#0e1424] border-slate-800 text-slate-400 hover:bg-[#1c283f]' 
                              : 'bg-brand-500/5 border-brand-500/20 text-slate-200 hover:bg-brand-500/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className="font-semibold leading-relaxed truncate-3-lines">{n.message}</p>
                            {!n.read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0 mt-1"></span>
                            )}
                          </div>
                          <span className="text-[9px] text-slate-500 block mt-1">
                            {n.created_at.split('T')[1].split('.')[0]}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Profile display */}
            <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
              <div className="text-right">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Salary Wallet</span>
                <span className="block text-sm font-black text-white">₹{user?.monthly_income?.toLocaleString('en-IN')}</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#131d30] border border-slate-800 flex items-center justify-center font-extrabold text-brand-500">
                ₹
              </div>
            </div>

          </div>
        </header>

        {/* Dynamic Tab Panel Container */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-6xl mx-auto h-full">
            {currentTab === 'dashboard' && (
              <Dashboard 
                user={user} 
                token={token} 
                onNavigate={handleNavigate}
                onAddExpenseClick={() => {
                  setOpenAddModalTrigger(true);
                  handleNavigate('expenses');
                }}
              />
            )}
            {currentTab === 'expenses' && (
              <ExpensesPage 
                token={token} 
                triggerUpdate={fetchUserProfile}
              />
            )}
            {currentTab === 'budgets' && (
              <BudgetsPage 
                user={user} 
                token={token} 
                triggerUpdate={fetchUserProfile} 
              />
            )}
            {currentTab === 'rag' && (
              <RagPage 
                token={token} 
              />
            )}
            {currentTab === 'chatbot' && (
              <ChatbotPage 
                token={token} 
              />
            )}
            {currentTab === 'agents' && (
              <AgentWorkspace 
                token={token} 
              />
            )}
          </div>
        </main>
        
      </div>

    </div>
  );
}
