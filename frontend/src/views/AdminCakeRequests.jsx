import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE, money } from '../api/client';

const COLUMNS = [
  { key: 'PENDING', label: 'Pending', next: 'CONFIRMED', nextLabel: 'Confirm' },
  { key: 'CONFIRMED', label: 'Confirmed', next: 'PREPARING', nextLabel: 'Start Baking' },
  { key: 'PREPARING', label: 'Preparing', next: 'READY', nextLabel: 'Mark Ready' },
  { key: 'READY', label: 'Ready', next: 'OUT_FOR_DELIVERY', nextLabel: 'Dispatch' },
  { key: 'OUT_FOR_DELIVERY', label: 'END', next: 'DELIVERED', nextLabel: 'Complete' },
];

export default function AdminCakeRequests() {
  const { request, showToast } = useApp();
  const [requests, setRequests] = useState([]);
  const [selectedCake, setSelectedCake] = useState(null);

  const loadRequests = useCallback(async () => {
    try {
      const res = await request('/custom-cakes/admin/list?limit=100');
      setRequests(res?.items || []);
    } catch (e) {
      showToast(e.message, 'error');
    }
  }, [request, showToast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const updateStatus = async (requestId, status) => {
    try {
      const updated = await request(`/custom-cakes/${requestId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setRequests((prev) => prev.map((r) => (r.id === requestId ? updated : r)));
      showToast(
        status === 'DELIVERED'
          ? 'Cake order completed and moved to Orders Board!'
          : `Cake request moved to ${status}`,
        'success'
      );
    } catch (e) {
      showToast(e.message, 'error');
      loadRequests();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2C1810]">Custom Cake Requests Board</h1>
          <p className="text-sm text-[#7F8C8D]">
            Completed cake orders automatically move to the Orders Board (DELIVERED / PICKED UP).
          </p>
        </div>
        <button type="button" onClick={loadRequests} className="btn-secondary text-xs">
          <i className="fa-solid fa-rotate" /> Refresh
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map((col) => {
          const colItems = requests.filter((r) => {
            const st = String(r.status || '').toUpperCase();
            return st === col.key;
          });

          return (
            <div key={col.key} className="min-w-[230px] flex-1 bg-[#FAF5EF] border border-[#E8DCCF] rounded-2xl p-3 flex flex-col">
              <div className="flex justify-between items-center mb-3 px-1">
                <span className="font-extrabold text-xs uppercase text-[#2C1810]">{col.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DCCF] text-xs font-bold text-[#8B4513]">
                  {colItems.length}
                </span>
              </div>

              <div className="kanban-scroll-list space-y-2.5">
                {colItems.map((c) => (
                  <div key={c.id} className="bg-white rounded-xl border border-[#E8DCCF] p-3 shadow-sm space-y-2">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#8B4513]">
                        {c.order_number || `CAKE-#${c.id}`}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#7F8C8D]">
                        {c.order_type || 'DELIVERY'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#2C1810]">
                      {c.customer_name || 'Customer'} · {money(c.total || c.cake_price || c.quote_amount || 0)}
                    </div>
                    <div className="text-[11px] text-[#7F8C8D]">
                      {c.flavour} ({c.size})<br />
                      Event: {c.requested_date || 'TBD'}
                    </div>
                    {c.has_receipt && (
                      <a
                        href={`${API_BASE}/custom-cakes/${c.id}/receipt`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-[11px] font-bold text-[#2980B9] underline"
                      >
                        <i className="fa-solid fa-file-invoice" /> Download Receipt
                      </a>
                    )}
                    <div className="flex gap-1.5 flex-wrap pt-1">
                      {col.next && (
                        <button
                          type="button"
                          onClick={() => updateStatus(c.id, col.next)}
                          className="btn-primary py-1 px-2.5 text-[11px]"
                        >
                          {col.nextLabel} →
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedCake(c)}
                        className="btn-secondary py-1 px-2 text-[11px]"
                      >
                        Details
                      </button>
                      {col.key === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(c.id, 'CANCELLED')}
                          className="btn-secondary py-1 px-2 text-[11px] text-[#E74C3C]"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {selectedCake && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[540px] max-h-[85vh] overflow-y-auto p-6 border border-[#E8DCCF] space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-extrabold text-[#2C1810]">Custom Cake Details</h2>
                <div className="text-xs font-mono font-bold text-[#8B4513]">
                  {selectedCake.order_number || `CAKE-#${selectedCake.id}`}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedCake(null)} className="btn-secondary px-3 py-1.5 text-xs">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-[#FAF5EF] rounded-2xl p-4 border border-[#E8DCCF]">
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Customer Name</div><div className="font-bold text-[#2C1810]">{selectedCake.customer_name || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">WhatsApp / Phone</div><div className="font-bold text-[#2C1810]">{selectedCake.customer_phone || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Order Type</div><div className="font-bold text-[#2C1810]">{selectedCake.order_type || 'DELIVERY'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Payment</div><div className="font-bold text-[#2C1810]">{selectedCake.payment_method || 'COD'} ({selectedCake.payment_status || 'UNPAID'})</div></div>
              <div className="col-span-2">
                <div className="text-[11px] font-bold uppercase text-[#7F8C8D]">
                  {selectedCake.order_type === 'PICKUP' ? 'Pickup Location' : 'Delivery Address'}
                </div>
                <div className="font-bold text-[#2C1810]">
                  {selectedCake.order_type === 'PICKUP'
                    ? 'H324+QHM, Adiyala Rd, Ali Town Rawalpindi'
                    : selectedCake.delivery_address || '—'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-[#FAF5EF] rounded-2xl p-4 border border-[#E8DCCF]">
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Flavour &amp; Sponge</div><div className="font-bold text-[#2C1810]">{selectedCake.flavour || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Weight &amp; Tiers</div><div className="font-bold text-[#2C1810]">{selectedCake.size || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Occasion Type</div><div className="font-bold text-[#2C1810]">{selectedCake.type || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Frosting</div><div className="font-bold text-[#2C1810]">{selectedCake.cream || '—'}</div></div>
              <div className="col-span-2"><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Event Date</div><div className="font-bold text-[#2C1810]">{selectedCake.requested_date || '—'}</div></div>
              <div className="col-span-2"><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Cake Message / Inscription</div><div className="text-[#2C1810]">{selectedCake.message || '—'}</div></div>
            </div>

            <div className="border-t border-[#E8DCCF] pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span>Cake Price</span><span>{money(selectedCake.cake_price || selectedCake.total || selectedCake.quote_amount || 0)}</span></div>
              <div className="flex justify-between"><span>Delivery Fee</span><span>FREE</span></div>
              <div className="flex justify-between font-extrabold text-base pt-1 border-t border-[#E8DCCF]">
                <span>Total</span><span className="text-[#8B4513]">{money(selectedCake.total || selectedCake.cake_price || selectedCake.quote_amount || 0)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
