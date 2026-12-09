import React from 'react';
import { useApp } from '../context/AppContext';

export default function AccessDenied({ viewName }) {
  const { currentUser, switchRole, logout, setAuthModalOpen } = useApp();
  const roleName = currentUser ? currentUser.role || 'customer' : 'Guest';

  return (
    <div className="text-center py-14 px-6 max-w-[540px] mx-auto my-10 bg-white rounded-3xl border border-[#E8DCCF] shadow-md">
      <div className="w-16 h-16 rounded-full bg-red-500/10 text-[#E74C3C] flex items-center justify-center text-3xl mx-auto mb-5">
        <i className="fa-solid fa-shield-halved" />
      </div>
      <h2 className="text-2xl font-extrabold mb-3 text-[#2C1810]">Access Restricted</h2>
      <p className="text-[#7F8C8D] text-sm leading-relaxed mb-6">
        {currentUser ? (
          <>
            You are signed in as <strong className="text-[#8B4513] capitalize">{roleName}</strong> ({currentUser.email}).{' '}
            {viewName} is reserved for authorized bakery staff (Cashier / Admin).
          </>
        ) : (
          <>Please sign in with authorized staff credentials to access {viewName}.</>
        )}
      </p>
      <div className="flex justify-center gap-3 flex-wrap">
        <button type="button" className="btn-secondary" onClick={() => switchRole('customer')}>
          <i className="fa-solid fa-store" /> Return to Customer Portal
        </button>
        {currentUser ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              logout(false);
              setAuthModalOpen(true);
            }}
          >
            <i className="fa-solid fa-right-from-bracket" /> Sign In with Staff Account
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setAuthModalOpen(true)}>
            <i className="fa-regular fa-user" /> Sign In
          </button>
        )}
      </div>
    </div>
  );
}
