import React, { useState } from 'react';
import Tilt3DCard from '../components/Tilt3DCard';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function PosView() {
  const { products, posCart, setPosCart, request, showToast, setChangePwModalOpen, setReceiptOrder } = useApp();
  const [barcode, setBarcode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [processing, setProcessing] = useState(false);

  const addItemToPos = (product) => {
    const unitPrice = Number(product.price);
    setPosCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { product_id: product.id, name: product.name, price: unitPrice, quantity: 1 }];
    });
  };

  const handleBarcodeScan = async (e) => {
    e.preventDefault();
    if (!barcode.trim()) return;
    try {
      const p = await request(`/pos/barcode/${encodeURIComponent(barcode.trim())}`);
      addItemToPos(p);
      setBarcode('');
      showToast(`Scanned: ${p.name}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updatePosQty = (idx, delta) => {
    setPosCart((prev) => {
      const copy = [...prev];
      const next = (copy[idx]?.quantity || 1) + delta;
      if (next <= 0) copy.splice(idx, 1);
      else copy[idx] = { ...copy[idx], quantity: next };
      return copy;
    });
  };

  const subtotal = posCart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const total = Number(subtotal.toFixed(2));

  const completeSale = async () => {
    if (posCart.length === 0) return showToast('POS cart is empty.', 'error');
    setProcessing(true);
    try {
      const order = await request('/pos/sales', {
        method: 'POST',
        body: {
          items: posCart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
          payment_method: paymentMethod,
          amount_paid: total,
        },
      });
      setPosCart([]);
      setReceiptOrder(order);
      showToast(`POS Sale ${order.order_number} completed!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      <div className="flex justify-between items-center flex-wrap gap-3 shrink-0">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2C1810]">POS Counter Terminal</h1>
          <p className="text-sm text-[#7F8C8D]">Fast barcode billing &amp; 58/80mm thermal receipt printing</p>
        </div>
        <button type="button" onClick={() => setChangePwModalOpen(true)} className="btn-secondary text-xs">
          <i className="fa-solid fa-key" /> Change Password
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5 flex-1 min-h-0">
        {/* Left: Barcode + Quick Items */}
        <div className="flex flex-col gap-4 min-h-0">
          <form onSubmit={handleBarcodeScan} className="flex gap-3 bg-white p-3.5 rounded-2xl border border-[#E8DCCF] shadow-sm shrink-0">
            <input
              className="form-control font-mono"
              placeholder="Scan barcode or enter SKU (e.g. 890123456001 or SD-001)..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
            <button type="submit" className="btn-primary shrink-0">
              <i className="fa-solid fa-barcode" /> Lookup
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 overflow-y-auto pr-1 content-start flex-1 min-h-0">
            {products.map((p) => (
              <Tilt3DCard
                key={p.id}
                onClick={() => addItemToPos(p)}
                className="bg-white rounded-2xl border border-[#E8DCCF] p-3.5 shadow-sm cursor-pointer hover:border-[#8B4513] h-fit"
              >
                <div className="text-[10px] font-mono text-[#7F8C8D]">{p.sku}</div>
                <div className="font-bold text-sm text-[#2C1810] mt-1 line-clamp-2">{p.name}</div>
                <div className="font-extrabold text-sm text-[#8B4513] mt-2">{money(p.price)}</div>
              </Tilt3DCard>
            ))}
          </div>
        </div>

        {/* Right: Counter Cart */}
        <div className="bg-white rounded-2xl border border-[#E8DCCF] p-5 shadow-sm flex flex-col justify-between gap-4 min-h-0 overflow-hidden">
          <div className="flex flex-col min-h-0 flex-1">
            <h2 className="text-lg font-extrabold text-[#2C1810] mb-3 shrink-0">Counter Order</h2>
            {posCart.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-center text-sm text-[#7F8C8D]">
                Tap any item or scan barcode to begin.
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1 flex-1 min-h-0">
                {posCart.map((item, idx) => (
                  <div key={item.product_id} className="flex items-center justify-between gap-2 bg-[#FAF5EF] p-2.5 rounded-xl border border-[#E8DCCF]">
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="text-[11px] text-[#7F8C8D]">{money(item.price)}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => updatePosQty(idx, -1)} className="w-6 h-6 rounded bg-white border border-[#E8DCCF] font-bold text-xs cursor-pointer">-</button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button type="button" onClick={() => updatePosQty(idx, 1)} className="w-6 h-6 rounded bg-white border border-[#E8DCCF] font-bold text-xs cursor-pointer">+</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E8DCCF]">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Payment Method</label>
              <select className="form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="WALLET">Mobile Wallet</option>
              </select>
            </div>
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <div className="flex justify-between font-extrabold text-base pt-1 border-t border-[#E8DCCF]">
                <span>Total</span><span className="text-[#8B4513]">{money(total)}</span>
              </div>
            </div>
            <button type="button" disabled={processing} onClick={completeSale} className="btn-primary w-full justify-center py-3">
              <i className="fa-solid fa-print" /> {processing ? 'Processing...' : 'Complete Sale & Print Receipt'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
