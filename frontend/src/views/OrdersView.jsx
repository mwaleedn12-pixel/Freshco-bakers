import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

const PIPELINE = ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

export default function OrdersView() {
  const { currentUser, request, showToast } = useApp();
  const [searchNum, setSearchNum] = useState(() => localStorage.getItem('freshco_last_order_number') || '');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [orders, setOrders] = useState([]);

  const loadOrders = useCallback(async () => {
    if (!currentUser) return setOrders([]);
    try {
      const res = await request('/orders?limit=20');
      setOrders(res?.items || []);
    } catch (_) {}
  }, [currentUser, request]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!searchNum.trim()) return;
    try {
      const o = await request(`/orders/guest/track?order_number=${encodeURIComponent(searchNum.trim())}`, { auth: false });
      setTrackedOrder(o);
    } catch (err) {
      setTrackedOrder(null);
      showToast(err.message, 'error');
    }
  };

  const handleCancel = async (orderId) => {
    try {
      await request(`/orders/${orderId}/cancel`, { method: 'PATCH' });
      showToast('Order cancelled.', 'info');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const renderOrderCard = (o) => {
    const stepIdx =
      o.status === 'DELIVERED' || o.status === 'PICKED_UP'
        ? 4
        : PIPELINE.indexOf(o.status);

    return (
      <div key={o.id} className="bg-white rounded-2xl border border-[#E8DCCF] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <div className="font-mono font-extrabold text-lg text-[#8B4513]">{o.order_number}</div>
            <div className="text-xs text-[#7F8C8D]">
              {new Date(o.created_at).toLocaleString()} · {o.order_type} · {o.payment_method}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`status-badge status-${o.status}`}>{o.status}</span>
            <span className={`status-badge status-${o.payment_status}`}>{o.payment_status}</span>
          </div>
        </div>

        {/* 4-step pipeline */}
        {o.status !== 'CANCELLED' && (
          <div className="grid grid-cols-4 gap-2 pt-1">
            {['Confirmed', 'Preparing', 'Ready', o.order_type === 'PICKUP' ? 'Collected' : 'Out For Delivery'].map((label, idx) => {
              const done = stepIdx >= idx;
              return (
                <div key={label} className="text-center">
                  <div className={`h-2 rounded-full mb-1.5 ${done ? 'bg-[#27AE60]' : 'bg-[#E8DCCF]'}`} />
                  <div className={`text-[11px] font-bold ${done ? 'text-[#27AE60]' : 'text-[#7F8C8D]'}`}>{label}</div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-[#FAF5EF] text-sm">
          <div className="font-extrabold text-[#2C1810]">Total: {money(o.total)}</div>
          <div className="flex gap-2">
            {o.whatsapp_url && (
              <a href={o.whatsapp_url} target="_blank" rel="noreferrer" className="btn-secondary py-1.5 px-3 text-xs text-[#27AE60]">
                <i className="fa-brands fa-whatsapp" /> WhatsApp Support
              </a>
            )}
            {currentUser && ['PENDING', 'CONFIRMED'].includes(o.status) && (
              <button type="button" onClick={() => handleCancel(o.id)} className="btn-secondary py-1.5 px-3 text-xs text-[#E74C3C]">
                Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-7 shadow-sm">
        <h1 className="text-2xl font-extrabold text-[#2C1810] mb-1">Track Your Order Live</h1>
        <p className="text-sm text-[#7F8C8D] mb-4">Enter your Freshco order number (e.g. FB-2026-8812) to check real-time status.</p>
        <form onSubmit={handleTrack} className="flex gap-3 max-w-lg">
          <input
            className="form-control font-mono"
            placeholder="FB-2026-8812"
            value={searchNum}
            onChange={(e) => setSearchNum(e.target.value)}
          />
          <button type="submit" className="btn-primary shrink-0">Track</button>
        </form>
        {trackedOrder && <div className="mt-5">{renderOrderCard(trackedOrder)}</div>}
      </div>

      {currentUser && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#2C1810]">Your Order History</h2>
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DCCF] p-8 text-center text-[#7F8C8D]">
              You haven't placed any orders yet.
            </div>
          ) : (
            <div className="space-y-4">{orders.map(renderOrderCard)}</div>
          )}
        </div>
      )}
    </div>
  );
}
