import React from 'react';
import { useApp } from '../context/AppContext';

export default function ToastContainer() {
  const { toasts } = useApp();

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => {
        const bg =
          t.type === 'success'
            ? 'bg-[#27AE60]'
            : t.type === 'error'
            ? 'bg-[#E74C3C]'
            : 'bg-[#2C1810]';
        return (
          <div
            key={t.id}
            className={`${bg} text-white px-4 py-3 rounded-xl shadow-lg font-semibold text-sm flex items-center gap-2 transition-all duration-300`}
          >
            <i
              className={`fa-solid ${
                t.type === 'success'
                  ? 'fa-circle-check'
                  : t.type === 'error'
                  ? 'fa-circle-exclamation'
                  : 'fa-circle-info'
              }`}
            />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
