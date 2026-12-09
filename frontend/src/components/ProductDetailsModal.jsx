import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function ProductDetailsModal() {
  const { detailsProduct, setDetailsProduct, addToCart } = useApp();
  const [sizeMultiplier, setSizeMultiplier] = useState(1);
  const [inscription, setInscription] = useState('');
  const [candles, setCandles] = useState(false);
  const [giftRibbon, setGiftRibbon] = useState(false);

  useEffect(() => {
    setSizeMultiplier(1);
    setInscription('');
    setCandles(false);
    setGiftRibbon(false);
  }, [detailsProduct]);

  if (!detailsProduct) return null;

  const basePrice = Number(detailsProduct.sale_price ?? detailsProduct.price);
  const finalPrice = Number((basePrice * sizeMultiplier).toFixed(2));
  const imgUrl = detailsProduct.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';

  const handleAdd = () => {
    const sizeLabel = sizeMultiplier === 1 ? 'Standard' : sizeMultiplier === 1.8 ? 'Large (1.8x)' : 'Party (2.6x)';
    const extras = [sizeLabel];
    if (inscription.trim()) extras.push(`"${inscription.trim()}"`);
    if (candles) extras.push('Candles');
    if (giftRibbon) extras.push('Gift Ribbon');
    addToCart({ ...detailsProduct, sale_price: finalPrice }, 1, extras.join(' · '));
    setDetailsProduct(null);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[660px] max-h-[90vh] overflow-y-auto p-6 border border-[#E8DCCF]">
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className="status-badge status-READY mb-1">100% Pure Butter</span>
            <h2 className="text-2xl font-extrabold text-[#2C1810]">{detailsProduct.name}</h2>
          </div>
          <button type="button" onClick={() => setDetailsProduct(null)} className="btn-secondary px-3 py-1.5 text-xs">
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <img src={imgUrl} alt={detailsProduct.name} className="w-full h-56 object-cover rounded-2xl border border-[#E8DCCF]" />
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="font-bold text-[#F39C12]">
                <i className="fa-solid fa-star" /> {detailsProduct.average_rating || '5.0'} ({detailsProduct.review_count || 0} reviews)
              </span>
              <span className="text-[#7F8C8D] font-mono text-xs">SKU: {detailsProduct.sku}</span>
            </div>
            <p className="text-sm text-[#7F8C8D] mt-2 leading-relaxed">{detailsProduct.description}</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1.5">Select Size</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Standard', mult: 1 },
                  { label: 'Large', mult: 1.8 },
                  { label: 'Party', mult: 2.6 },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSizeMultiplier(s.mult)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      sizeMultiplier === s.mult
                        ? 'bg-[#8B4513] text-white border-[#8B4513]'
                        : 'bg-[#FAF5EF] text-[#2C1810] border-[#E8DCCF]'
                    }`}
                  >
                    {s.label} ({s.mult}x)
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Cake Inscription (Optional)</label>
              <input
                className="form-control"
                placeholder="e.g. Happy Birthday!"
                value={inscription}
                onChange={(e) => setInscription(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase">Complimentary Add-Ons</label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={candles} onChange={(e) => setCandles(e.target.checked)} />
                <span>Gold Birthday Candles (Free)</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={giftRibbon} onChange={(e) => setGiftRibbon(e.target.checked)} />
                <span>Artisanal Gift Ribbon (Free)</span>
              </label>
            </div>

            <div className="pt-3 border-t border-[#E8DCCF] flex items-center justify-between">
              <div>
                <div className="text-xs text-[#7F8C8D]">Total Price</div>
                <div className="text-2xl font-extrabold text-[#8B4513]">{money(finalPrice)}</div>
              </div>
              <button type="button" onClick={handleAdd} className="btn-primary py-3 px-5">
                <i className="fa-solid fa-basket-shopping" /> Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
