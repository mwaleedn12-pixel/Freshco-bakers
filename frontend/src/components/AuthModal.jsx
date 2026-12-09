import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api/client';

export default function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    setToken,
    setCurrentUser,
    switchRole,
    switchAdminTab,
    switchTab,
    refreshWishlist,
    showToast,
  } = useApp();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiFetch(endpoint, { method: 'POST', body, auth: false });

      localStorage.setItem('access_token', data.access_token);
      setToken(data.access_token);
      setCurrentUser(data.user);
      setAuthModalOpen(false);
      refreshWishlist(data.access_token);

      showToast(`Welcome, ${data.user.name}!`, 'success');
      if (data.user.role === 'admin' || data.user.role === 'owner') {
        switchAdminTab('overview');
      } else if (data.user.role === 'cashier') {
        switchRole('pos');
      } else {
        switchTab('home');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[440px] p-7 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-extrabold text-[#2C1810]">
            {mode === 'login' ? 'Sign In to Freshco' : 'Create Freshco Account'}
          </h2>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Full Name</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Email Address</label>
            <input
              type="email"
              className="form-control"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Password</label>
            <input
              type="password"
              className="form-control"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full justify-center py-3">
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Register Now'}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-[#E8DCCF] text-center text-sm">
          <span className="text-[#7F8C8D]">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          </span>
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-[#8B4513] font-bold bg-transparent border-0 cursor-pointer"
          >
            {mode === 'login' ? 'Register Now' : 'Sign In'}
          </button>
        </div>

        <div className="mt-4 bg-[#FAF5EF] rounded-xl p-3 text-xs text-[#7F8C8D]">
          <div className="font-bold text-[#2C1810] mb-1.5">Quick Demo Accounts (password: password123)</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Customer', email: 'sara@gmail.com' },
              { label: 'Admin', email: 'admin@freshco.com' },
              { label: 'Cashier', email: 'cashier@freshco.com' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setMode('login');
                  setEmail(acc.email);
                  setPassword('password123');
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#E8DCCF] text-[#8B4513] font-semibold cursor-pointer hover:border-[#8B4513]"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
