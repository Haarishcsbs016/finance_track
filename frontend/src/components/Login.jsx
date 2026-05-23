import React, { useState } from 'react';
import { Mail, Lock, User, Wallet, ShieldCheck, ArrowRight } from 'lucide-react';

export default function Login({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [income, setIncome] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = isRegister 
      ? { email, password, name, monthly_income: parseFloat(income) || 0 }
      : { email, password };

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';

    try {
      const response = await fetch(`http://127.0.0.1:8000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'An error occurred during authentication.');
      }

      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onAuthSuccess(data.access_token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#0b0f19] relative overflow-hidden">
      {/* Soft Decorative Background Glares */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#131d30] border border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden animate-slide-in">
        {/* Top color bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-brand-600"></div>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-brand-500/10 rounded-2xl text-brand-500 mb-3 border border-brand-500/20">
            <ShieldCheck size={28} className="animate-pulse-subtle" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1">
            Nexus
          </h1>
          <p className="text-slate-400 text-xs font-medium">
            {isRegister 
              ? 'Create your account to get started' 
              : 'Sign in to access your dashboard'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-xs font-semibold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 text-slate-500" size={16} />
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1.5">Monthly Income (₹)</label>
                <div className="relative">
                  <Wallet className="absolute left-3.5 top-3.5 text-slate-500" size={16} />
                  <input
                    type="number"
                    required
                    placeholder="e.g. 20000"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
                    value={income}
                    onChange={(e) => setIncome(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 text-slate-500" size={16} />
              <input
                type="email"
                required
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-slate-500" size={16} />
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#0b0f19] border border-slate-800 rounded-xl text-xs focus:outline-none focus:bg-[#0b0f19]/80 focus:border-brand-500 text-slate-100 placeholder-slate-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full glass-button-primary mt-3 flex items-center justify-center gap-2 group text-xs font-bold uppercase tracking-wider py-3"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                {isRegister ? 'Register Account' : 'Sign In'}
                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center pt-5 border-t border-slate-800">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            className="text-brand-500 hover:text-brand-400 text-xs font-bold transition-colors focus:outline-none"
          >
            {isRegister 
              ? 'Already have an account? Sign In' 
              : "Don't have an account? Register now"}
          </button>
        </div>
      </div>
    </div>
  );
}
