import React from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function ReceiptModal() {
  const { receiptOrder, setReceiptOrder } = useApp();

  if (!receiptOrder) return null;

  return (
    <div id="receipt-modal" className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[400px] p-6 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-4 no-print">
          <h3 className="font-extrabold text-lg text-[#2C1810]">Thermal Receipt Preview</h3>
          <button type="button" onClick={() => setReceiptOrder(null)} className="btn-secondary px-3 py-1 text-xs">
            ✕
          </button>
        </div>

        <div id="thermal-receipt-content" className="thermal-receipt">
          <div className="text-center font-bold text-base">FRESHCO BAKERS</div>
          <div className="text-center text-xs">Gulberg Main · Lahore</div>
          <div className="thermal-line" />
          <div className="text-xs space-y-0.5">
            <div>Order: <strong>{receiptOrder.order_number}</strong></div>
            <div>Date: {new Date(receiptOrder.created_at || Date.now()).toLocaleString()}</div>
            <div>Source: {receiptOrder.order_source || 'POS'} · {receiptOrder.payment_method || 'CASH'}</div>
          </div>
          <div className="thermal-line" />
          <div className="space-y-1 text-xs">
            {(receiptOrder.items || []).map((item, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span>{item.quantity}x {item.product_name}</span>
                <span>{money(item.total)}</span>
              </div>
            ))}
          </div>
          <div className="thermal-line" />
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(receiptOrder.subtotal)}</span></div>
            {Number(receiptOrder.tax_total) > 0 && (
              <div className="flex justify-between"><span>Tax</span><span>{money(receiptOrder.tax_total)}</span></div>
            )}
            <div className="flex justify-between font-bold text-sm pt-1">
              <span>TOTAL</span><span>{money(receiptOrder.total)}</span>
            </div>
          </div>
          <div className="thermal-line" />
          <div className="text-center text-xs">Thank you for visiting Freshco Bakers!</div>
        </div>

        <div className="mt-4 flex gap-3 justify-center no-print">
          <button type="button" onClick={() => window.print()} className="btn-primary">
            <i className="fa-solid fa-print" /> Print 58/80mm Receipt
          </button>
          <button type="button" onClick={() => setReceiptOrder(null)} className="btn-secondary">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
