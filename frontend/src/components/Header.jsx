import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function Header() {
  const {
    currentUser,
    currentRole,
    currentTab,
    switchTab,
    switchAdminTab,
    isStaff,
    cart,
    wishlistIds,
    setAuthModalOpen,
    setCartModalOpen,
    setWishlistModalOpen,
    setChangePwModalOpen,
    logout,
    theme,
    toggleTheme,
  } = useApp();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  const handleUserBtnClick = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
    } else if (isStaff) {
      if (window.confirm(`Signed in as ${currentUser.name} (${currentUser.role}). Sign out?`)) {
        logout();
      }
    } else {
      setDropdownOpen((prev) => !prev);
    }
  };

  return (
    <header className="sticky top-0 z-[100] bg-white/95 backdrop-blur border-b border-[#E8DCCF] shadow-sm">
      <div className="max-w-[1280px] mx-auto px-6 py-3.5 flex items-center justify-between gap-4 flex-wrap">
        <button
          type="button"
          onClick={() => (currentRole === 'admin' ? switchAdminTab('overview') : switchTab('home'))}
          className="flex items-center gap-3 text-left bg-transparent border-0 cursor-pointer"
        >
          <div
            className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-white text-lg shadow-sm"
            style={{ background: 'linear-gradient(135deg, #8B4513, #E67E22)' }}
          >
            <i className="fa-solid fa-wheat-awn" />
          </div>
          <div>
            <div className="brand-title text-xl font-extrabold text-[#2C1810] leading-tight">Freshco Bakers</div>
            <div className="text-[11px] font-semibold text-[#7F8C8D] tracking-wide">
              Artisanal Bakery &amp; Cake Studio
            </div>
          </div>
        </button>

        {/* Customer Navigation */}
        {currentRole === 'customer' && (
          <nav>
            <ul className="flex items-center gap-2 list-none m-0 p-0 flex-wrap">
              {[
                { id: 'home', label: 'Home', icon: 'fa-house' },
                { id: 'catalog', label: 'Menu', icon: 'fa-cookie-bite' },
                { id: 'cake', label: 'Custom Cakes', icon: 'fa-cake-candles' },
                { id: 'orders', label: 'Track Order', icon: 'fa-truck-ramp-box' },
              ].map((item) => {
                const active = currentTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => switchTab(item.id)}
                      className={`px-3.5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition cursor-pointer border-0 ${
                        active
                          ? 'bg-[#8B4513] text-white shadow-sm'
                          : 'bg-transparent text-[#2C1810] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      <i className={`fa-solid ${item.icon}`} />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {/* Admin Navigation */}
        {currentRole === 'admin' && (
          <nav>
            <ul className="flex items-center gap-2 list-none m-0 p-0 flex-wrap">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'products', label: 'Products' },
                { id: 'orders-kanban', label: 'Orders Board' },
                { id: 'cake-requests', label: 'Cake Requests' },
                { id: 'settings', label: 'Settings' },
              ].map((item) => {
                const active = currentTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => switchAdminTab(item.id)}
                      className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer border-0 ${
                        active
                          ? 'bg-[#8B4513] text-white shadow-sm'
                          : 'bg-transparent text-[#2C1810] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {/* Header Actions */}
        <div className="flex items-center gap-3">
          {currentRole === 'customer' && currentUser && !isStaff && (
            <button
              type="button"
              onClick={() => setWishlistModalOpen(true)}
              title="View Wishlist"
              className="relative w-10 h-10 rounded-xl bg-[#FAF5EF] border border-[#E8DCCF] flex items-center justify-center text-[#2C1810] hover:border-[#8B4513] cursor-pointer"
            >
              <i className="fa-regular fa-heart" />
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#E74C3C] text-white text-[11px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            </button>
          )}

          {currentRole === 'customer' && (
            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              title="View Cart"
              className="relative w-10 h-10 rounded-xl bg-[#FAF5EF] border border-[#E8DCCF] flex items-center justify-center text-[#2C1810] hover:border-[#8B4513] cursor-pointer"
            >
              <i className="fa-solid fa-basket-shopping" />
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#E67E22] text-white text-[11px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className="w-10 h-10 rounded-xl bg-[#FAF5EF] border border-[#E8DCCF] flex items-center justify-center text-[#8B4513] hover:border-[#8B4513] cursor-pointer transition"
          >
            <i className={`fa-solid ${theme === 'dark' ? 'fa-sun text-[#F39C12]' : 'fa-moon'}`} />
          </button>

          <div className="relative" ref={dropdownRef}>
            <button type="button" onClick={handleUserBtnClick} className="btn-primary">
              <i className="fa-regular fa-user" />
              <span>{currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}</span>
            </button>

            {dropdownOpen && currentUser && !isStaff && (
              <div className="absolute right-0 top-[calc(100%+8px)] min-w-[195px] bg-white border border-[#E8DCCF] rounded-xl shadow-xl p-1.5 z-[1000]">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setChangePwModalOpen(true);
                  }}
                  className="w-full text-left bg-transparent border-0 px-3 py-2.5 rounded-lg cursor-pointer text-sm font-semibold text-[#2C1810] hover:bg-[#FAF5EF] flex items-center gap-2"
                >
                  <i className="fa-solid fa-key text-[#8B4513]" /> Change Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="w-full text-left bg-transparent border-0 px-3 py-2.5 rounded-lg cursor-pointer text-sm font-semibold text-[#E74C3C] hover:bg-red-50 flex items-center gap-2"
                >
                  <i className="fa-solid fa-right-from-bracket" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
