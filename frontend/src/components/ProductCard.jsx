import React from 'react';
import Tilt3DCard from './Tilt3DCard';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function ProductCard({ product }) {
  const { currentUser, wishlistIds, toggleWishlist, addToCart, setDetailsProduct, isStaff } = useApp();
  const isWished = wishlistIds.includes(product.id);
  const imgUrl =
    product.images?.[0]?.image_url ||
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';
  const effectivePrice = product.price;

  return (
    <Tilt3DCard className="bg-white rounded-2xl border border-[#E8DCCF] shadow-sm overflow-hidden flex flex-col justify-between">
      <div>
        <div className="relative h-48 overflow-hidden bg-[#FAF5EF]">
          <img
            src={imgUrl}
            alt=""
            className="w-full h-full object-cover cursor-pointer"
            onClick={() => setDetailsProduct(product)}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          {currentUser && !isStaff && (
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              title={isWished ? 'Remove from Wishlist' : 'Add to Wishlist'}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 border border-[#E8DCCF] flex items-center justify-center cursor-pointer shadow-sm"
            >
              <i className={`${isWished ? 'fa-solid text-[#E74C3C]' : 'fa-regular text-[#7F8C8D]'} fa-heart`} />
            </button>
          )}
        </div>

        <div className="p-4">
          <h3
            className="font-extrabold text-base text-[#2C1810] cursor-pointer hover:text-[#8B4513] line-clamp-1"
            onClick={() => setDetailsProduct(product)}
          >
            {product.name}
          </h3>
          <p className="text-xs text-[#7F8C8D] mt-1 line-clamp-2">{product.description}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-[#FAF5EF]">
        <div>
          <div className="font-extrabold text-base text-[#8B4513]">{money(effectivePrice)}</div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setDetailsProduct(product)}
            className="btn-secondary px-2.5 py-1.5 text-xs"
            title="Customize & Details"
          >
            <i className="fa-solid fa-sliders" />
          </button>
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <i className="fa-solid fa-plus" /> Add
          </button>
        </div>
      </div>
    </Tilt3DCard>
  );
}
