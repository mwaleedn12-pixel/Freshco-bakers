import React, { useState, useEffect } from 'react';
import Tilt3DCard from '../components/Tilt3DCard';
import ProductCard from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api/client';

export default function CustomerHome() {
  const { products, wishlistIds, currentUser, isStaff, switchTab, isLoadingCatalog, setWishlistModalOpen } = useApp();
  const [bestSelling, setBestSelling] = useState([]);

  useEffect(() => {
    apiFetch('/products/best-selling', { auth: false })
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setBestSelling(list);
      })
      .catch(() => {});
  }, [products]);

  const displayedBestSelling = bestSelling.length > 0 ? bestSelling : products.slice(0, 4);
  const favorites = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section
        className="rounded-[24px] p-8 md:p-12 text-white shadow-2xl relative overflow-hidden grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-8 items-center"
        style={{ background: 'linear-gradient(135deg, #2C1810 0%, #522E1B 60%, #8B4513 100%)' }}
      >
        <div className="relative z-10 space-y-5">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold uppercase tracking-wider text-[#F39C12]">
            🥐 Baked Fresh Daily
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
            Artisanal Sourdough &amp; Royal Celebration Cakes
          </h1>
          <p className="text-[#E8DCCF] text-sm md:text-base max-w-xl leading-relaxed">
            Hand-laminated French butter croissants, Belgian chocolate fudge cakes, and bespoke tiered creations delivered warm to your door.
          </p>
          <div className="flex gap-3 flex-wrap pt-2">
            <button type="button" onClick={() => switchTab('catalog')} className="btn-primary px-6 py-3 text-base">
              <i className="fa-solid fa-cookie-bite" /> Order Now
            </button>
            <button
              type="button"
              onClick={() => switchTab('cake')}
              className="px-6 py-3 rounded-xl font-bold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/30 cursor-pointer flex items-center gap-2"
            >
              <i className="fa-solid fa-cake-candles" /> Design Custom Cake
            </button>
          </div>
        </div>

        <Tilt3DCard className="bg-white/10 backdrop-blur-md border border-white/25 rounded-3xl p-6 text-center shadow-2xl">
          <img
            src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80"
            alt="Royal Celebration Cakes"
            className="w-full h-52 object-cover rounded-2xl mb-4 shadow-lg"
          />
          <h3 className="text-xl font-extrabold text-[#F39C12]">Royal Celebration Cakes</h3>
          <p className="text-xs text-[#E8DCCF] mt-1">
            Belgian Ganache · Pure Buttercream · Custom Tiered Studios
          </p>
        </Tilt3DCard>
      </section>

      {/* Best-Selling Products */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#2C1810]">Best-Selling Treats</h2>
            <p className="text-sm text-[#7F8C8D]">Freshly pulled from our ovens today</p>
          </div>
          <button type="button" onClick={() => switchTab('catalog')} className="btn-secondary text-sm">
            View Full Menu <i className="fa-solid fa-arrow-right" />
          </button>
        </div>

        {isLoadingCatalog ? (
          <div className="text-center py-12 text-[#7F8C8D]">Loading fresh bakery catalog...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedBestSelling.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Your Favorites (logged-in non-staff) */}
      {currentUser && !isStaff && favorites.length > 0 && (
        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-extrabold text-[#2C1810]">Your Favorites</h2>
            <button type="button" onClick={() => setWishlistModalOpen(true)} className="btn-secondary text-sm">
              View Wishlist <i className="fa-solid fa-arrow-right" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favorites.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Custom Cake Studio CTA Strip */}
      <section className="bg-white rounded-3xl border border-[#E8DCCF] p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="status-badge status-PREPARING">Custom Cake Studio</span>
          <h2 className="text-2xl font-extrabold text-[#2C1810]">Planning a Wedding, Birthday, or Milestone?</h2>
          <p className="text-sm text-[#7F8C8D] max-w-xl">
            Build your dream tiered cake in 3 easy steps — choose your sponge, frosting, theme, and get a direct quote from our head pastry chef.
          </p>
        </div>
        <button type="button" onClick={() => switchTab('cake')} className="btn-primary px-6 py-3.5 shrink-0">
          <i className="fa-solid fa-wand-magic-sparkles" /> Launch Cake Builder
        </button>
      </section>
    </div>
  );
}
