import React from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function WishlistModal() {
  const { wishlistModalOpen, setWishlistModalOpen, wishlistItems, toggleWishlist, addToCart, products, switchTab } = useApp();

  if (!wishlistModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[620px] max-h-[85vh] overflow-y-auto p-7 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-extrabold text-[#2C1810] flex items-center gap-2">
            <i className="fa-solid fa-heart text-[#E74C3C]" /> Your Wishlist
          </h2>
          <button type="button" onClick={() => setWishlistModalOpen(false)} className="btn-secondary px-3 py-1.5 text-xs">
            ✕
          </button>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="text-center py-10 text-[#7F8C8D] space-y-4">
            <p className="font-semibold">No saved favorites yet.</p>
            <button
              type="button"
              onClick={() => {
                setWishlistModalOpen(false);
                switchTab('catalog');
              }}
              className="btn-primary"
            >
              <i className="fa-solid fa-cookie-bite" /> Browse Menu
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {wishlistItems.map((item) => {
              const fullProd = products.find((p) => p.id === item.product_id) || {
                id: item.product_id,
                name: item.product_name,
                price: item.price,
                sale_price: item.sale_price,
              };
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FAF5EF] border border-[#E8DCCF]">
                  <div className="flex items-center gap-3">
                    {item.image_url && (
                      <img src={item.image_url} alt={item.product_name} className="w-14 h-14 rounded-xl object-cover" />
                    )}
                    <div>
                      <div className="font-bold text-sm text-[#2C1810]">{item.product_name}</div>
                      <div className="text-xs font-bold text-[#8B4513]">{money(item.price)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => addToCart(fullProd, 1)} className="btn-primary py-1.5 px-3 text-xs">
                      Add to Cart
                    </button>
                    <button type="button" onClick={() => toggleWishlist(item.product_id)} className="btn-secondary py-1.5 px-2.5 text-xs text-[#E74C3C]">
                      <i className="fa-solid fa-trash" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
