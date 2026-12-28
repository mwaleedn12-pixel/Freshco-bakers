import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE, money } from '../api/client';

const COLUMNS = [
  { key: 'PENDING', label: 'Pending', next: 'CONFIRMED', nextLabel: 'Confirm' },
  { key: 'CONFIRMED', label: 'Confirmed', next: 'PREPARING', nextLabel: 'Start Baking' },
  { key: 'PREPARING', label: 'Preparing', next: 'READY', nextLabel: 'Mark Ready' },
  { key: 'READY', label: 'Ready', next: 'OUT_FOR_DELIVERY', nextLabel: 'Dispatch' },
  { key: 'OUT_FOR_DELIVERY', label: 'END', next: 'DELIVERED', nextLabel: 'Complete' },
  { key: 'DONE', label: 'DELIVERED / PICKED UP', next: null, nextLabel: null },
];

export default function AdminKanban() {
  const { request, showToast } = useApp();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await request('/orders/admin/list?limit=100');
      setOrders(res?.items || []);
    } catch (e) {
      showToast(e.message, 'error');
    }
  }, [request, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateStatus = async (orderId, status) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              payment_status: status === 'CONFIRMED' && o.payment_method === 'ONLINE' ? 'PAID' : o.payment_status,
            }
          : o
      )
    );
    try {
      const updated = await request(`/orders/${orderId}/status`, { method: 'PATCH', body: { status } });
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        setSelectedOrder((prev) => (prev && prev.id === orderId ? updated : prev));
      }
      showToast(`Order moved to ${status}`, 'success');
    } catch (e) {
      showToast(e.message, 'error');
      loadOrders();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2C1810]">Kitchen &amp; Delivery Orders Board</h1>
          <p className="text-sm text-[#7F8C8D]">Live 6-stage Kanban pipeline across Website &amp; POS</p>
        </div>
        <button type="button" onClick={loadOrders} className="btn-secondary text-xs">
          <i className="fa-solid fa-rotate" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {COLUMNS.map((col) => {
          const colOrders =
            col.key === 'DONE'
              ? orders.filter((o) => ['DELIVERED', 'PICKED_UP'].includes(o.status)).slice(0, 50)
              : orders.filter((o) => o.status === col.key);

          return (
            <div key={col.key} className="min-w-0 bg-[#FAF5EF] border border-[#E8DCCF] rounded-2xl p-2.5 flex flex-col">
              <div className="flex justify-between items-center mb-3 px-1 gap-1">
                <span className="font-extrabold text-[11px] uppercase text-[#2C1810] truncate">{col.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DCCF] text-[11px] font-bold text-[#8B4513] shrink-0">
                  {colOrders.length}
                </span>
              </div>

              <div className="kanban-scroll-list space-y-2 max-h-[calc(100vh-260px)] overflow-y-auto">
                {colOrders.map((o) => (
                  <div key={o.id} className="bg-white rounded-xl border border-[#E8DCCF] p-3 shadow-sm space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-xs text-[#8B4513]">{o.order_number}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#7F8C8D]">
                        {o.order_source}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#2C1810]">
                      {o.customer_name || 'Walk-in'} · {money(o.total)}
                    </div>
                    {col.key !== 'DONE' && o.has_receipt && (
                      <a
                        href={`${API_BASE}/orders/${o.id}/receipt`}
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
                          onClick={() => updateStatus(o.id, col.next)}
                          className="btn-primary py-1 px-2.5 text-[11px]"
                        >
                          {col.nextLabel} →
                        </button>
                      )}
                      {col.key !== 'DONE' && (
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="btn-secondary py-1 px-2 text-[11px]"
                        >
                          Details
                        </button>
                      )}
                      {col.key !== 'DONE' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(o.id, 'CANCELLED')}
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

      {selectedOrder && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[540px] max-h-[85vh] overflow-y-auto p-6 border border-[#E8DCCF] space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-extrabold text-[#2C1810]">Order Details</h2>
                <div className="text-xs font-mono font-bold text-[#8B4513]">{selectedOrder.order_number}</div>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="btn-secondary px-3 py-1.5 text-xs">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-[#FAF5EF] rounded-2xl p-4 border border-[#E8DCCF]">
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Customer Name</div><div className="font-bold text-[#2C1810]">{selectedOrder.customer_name || 'Walk-in'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">WhatsApp / Phone</div><div className="font-bold text-[#2C1810]">{selectedOrder.customer_phone || '—'}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Order Type</div><div className="font-bold text-[#2C1810]">{selectedOrder.order_type}</div></div>
              <div><div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Payment</div><div className="font-bold text-[#2C1810]">{selectedOrder.payment_method} ({selectedOrder.payment_status})</div></div>
              <div className="col-span-2">
                <div className="text-[11px] font-bold uppercase text-[#7F8C8D]">
                  {selectedOrder.order_type === 'PICKUP' ? 'Pickup Location' : 'Delivery Address'}
                </div>
                <div className="font-bold text-[#2C1810]">
                  {selectedOrder.order_type === 'PICKUP'
                    ? 'H324+QHM, Adiyala Rd, Ali Town Rawalpindi'
                    : selectedOrder.delivery_address || '—'}
                </div>
              </div>
              {selectedOrder.notes && (
                <div className="col-span-2">
                  <div className="text-[11px] font-bold uppercase text-[#7F8C8D]">Notes / Special Instructions</div>
                  <div className="text-[#2C1810]">{selectedOrder.notes}</div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase text-[#7F8C8D]">Items</div>
              {(selectedOrder.items || []).map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm bg-[#FAF5EF] px-3 py-2 rounded-xl border border-[#E8DCCF]">
                  <span>{item.quantity}x {item.product_name}</span>
                  <span className="font-bold text-[#8B4513]">{money(item.total)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E8DCCF] pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(selectedOrder.subtotal)}</span></div>
              {Number(selectedOrder.discount_total) > 0 && (
                <div className="flex justify-between text-[#27AE60]"><span>Discount</span><span>-{money(selectedOrder.discount_total)}</span></div>
              )}
              <div className="flex justify-between"><span>Delivery Fee</span><span>{Number(selectedOrder.delivery_fee) === 0 ? 'FREE' : money(selectedOrder.delivery_fee)}</span></div>
              <div className="flex justify-between font-extrabold text-base pt-1 border-t border-[#E8DCCF]">
                <span>Total</span><span className="text-[#8B4513]">{money(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
