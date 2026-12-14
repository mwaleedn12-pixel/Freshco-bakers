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
            Freshly baked breads, celebration cakes, and pastries crafted daily with care.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-[#F39C12] mb-3 text-sm uppercase tracking-wider">Quick Links</h4>
          <ul className="space-y-2 text-sm list-none p-0 m-0">
            <li>
              <a
                href="#catalog"
                onClick={(e) => {
                  e.preventDefault();
                  switchTab('catalog');
                }}
                className="text-[#D7CCC8] hover:text-white no-underline"
              >
                Menu
              </a>
            </li>
            <li>
              <a
                href="#cake"
                onClick={(e) => {
                  e.preventDefault();
                  switchTab('cake');
                }}
                className="text-[#D7CCC8] hover:text-white no-underline"
              >
                Custom Cakes
              </a>
            </li>
            <li>
              <a
                href="#orders"
                onClick={(e) => {
                  e.preventDefault();
                  switchTab('orders');
                }}
                className="text-[#D7CCC8] hover:text-white no-underline"
              >
                Track Order
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-[#F39C12] mb-3 text-sm uppercase tracking-wider">Visit &amp; Contact</h4>
          <p className="text-sm text-[#D7CCC8] mb-2">
            <i className="fa-solid fa-location-dot text-[#E67E22] mr-2" />
            <a
              href="https://maps.app.goo.gl/j7upDe3vaa5SmkoEA"
              target="_blank"
              rel="noreferrer"
              className="text-[#D7CCC8] hover:text-white underline"
            >
              H324+QHM, Adiyala Rd, Ali Town Rawalpindi
            </a>
          </p>
          <p className="text-sm text-[#D7CCC8] mb-2">
            <i className="fa-solid fa-phone text-[#E67E22] mr-2" />
            <a
              href="https://wa.me/923218521946"
              target="_blank"
              rel="noreferrer"
              className="text-[#D7CCC8] hover:text-white underline"
            >
              03218521946
            </a>
          </p>
          <p className="text-sm text-[#D7CCC8]">
            <i className="fa-regular fa-clock text-[#E67E22] mr-2" />
            6:30 AM to 12:30 AM Daily
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 text-center py-4 text-xs text-[#A1887F]">
        © {new Date().getFullYear()} Freshco Bakers.
      </div>
    </footer>
  );
}
