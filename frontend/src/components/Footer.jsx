import React from 'react';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { switchTab } = useApp();

  return (
    <footer className="bg-[#1B0F0A] text-[#FAF5EF] border-t-4 border-[#E67E22] mt-16">
      <div className="max-w-[1280px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[1.8fr_1fr_1.5fr] gap-10">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
              style={{ background: 'linear-gradient(135deg, #8B4513, #E67E22)' }}
            >
              <i className="fa-solid fa-wheat-awn" />
            </div>
            <span className="brand-title text-xl font-extrabold">Freshco Bakers</span>
          </div>
          <p className="text-sm text-[#D7CCC8] leading-relaxed max-w-md">
            Handcrafted sourdough, Belgian chocolate cakes, and French pastries baked fresh every morning across Lahore.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-[#F39C12] mb-3 text-sm uppercase tracking-wider">Quick Links</h4>
          <ul className="space-y-2 text-sm list-none p-0 m-0">
            <li>
              <button onClick={() => switchTab('home')} className="text-[#D7CCC8] hover:text-white bg-transparent border-0 cursor-pointer p-0">
                Home
              </button>
            </li>
            <li>
              <button onClick={() => switchTab('catalog')} className="text-[#D7CCC8] hover:text-white bg-transparent border-0 cursor-pointer p-0">
                Bakery Menu
              </button>
            </li>
            <li>
              <button onClick={() => switchTab('cake')} className="text-[#D7CCC8] hover:text-white bg-transparent border-0 cursor-pointer p-0">
                Custom Cake Studio
              </button>
            </li>
            <li>
              <button onClick={() => switchTab('orders')} className="text-[#D7CCC8] hover:text-white bg-transparent border-0 cursor-pointer p-0">
                Track Order
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-[#F39C12] mb-3 text-sm uppercase tracking-wider">Flagship Outlets</h4>
          <p className="text-sm text-[#D7CCC8] mb-1.5">
            <i className="fa-solid fa-location-dot text-[#E67E22] mr-2" />
            Gulberg III Main Blvd, Lahore
          </p>
          <p className="text-sm text-[#D7CCC8] mb-1.5">
            <i className="fa-solid fa-location-dot text-[#E67E22] mr-2" />
            DHA Phase 5 Commercial, Lahore
          </p>
          <p className="text-sm text-[#D7CCC8]">
            <i className="fa-solid fa-phone text-[#E67E22] mr-2" />
            +92 42 3555 111
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 text-center py-4 text-xs text-[#A1887F]">
        © {new Date().getFullYear()} Freshco Bakers. Powered by Node.js, Express, React, Tailwind CSS &amp; MongoDB.
      </div>
    </footer>
  );
}
