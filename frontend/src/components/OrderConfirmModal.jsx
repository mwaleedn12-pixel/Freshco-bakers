import React from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function OrderConfirmModal() {
  const { orderConfirmData, setOrderConfirmData, switchTab } = useApp();

  if (!orderConfirmData) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[460px] p-8 text-center border border-[#E8DCCF]">
        <div className="w-16 h-16 rounded-full bg-[#27AE60]/15 text-[#27AE60] flex items-center justify-center text-3xl mx-auto mb-4">
          <i className="fa-solid fa-check" />
        </div>
        <h2 className="text-2xl font-extrabold text-[#2C1810] mb-2">Order Confirmed!</h2>
        <p className="text-sm text-[#7F8C8D] mb-4">
          Thank you for ordering from Freshco Bakers. Save your order number to track live kitchen progress:
        </p>

        <div className="bg-[#FAF5EF] border border-[#E8DCCF] rounded-2xl p-4 mb-5 space-y-1">
          <div className="text-xs font-bold uppercase text-[#7F8C8D]">Order Number</div>
          <div className="text-2xl font-extrabold text-[#8B4513] font-mono">{orderConfirmData.order_number}</div>
          <div className="text-sm font-bold text-[#2C1810]">Total: {money(orderConfirmData.total)}</div>
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              localStorage.setItem('freshco_last_order_number', orderConfirmData.order_number);
              setOrderConfirmData(null);
              switchTab('orders');
            }}
          >
            <i className="fa-solid fa-truck-ramp-box" /> Track Live in Bakery
          </button>
          <button type="button" className="btn-secondary" onClick={() => setOrderConfirmData(null)}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
