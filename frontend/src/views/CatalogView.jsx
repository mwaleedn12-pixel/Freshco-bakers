import React, { useState, useMemo } from 'react';
import ProductCard from '../components/ProductCard';
import { useApp } from '../context/AppContext';

export default function CatalogView() {
  const { products, isLoadingCatalog } = useApp();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');

  const filtered = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#2C1810]">Artisanal Bakery Menu</h1>
          <p className="text-sm text-[#7F8C8D]">Explore our freshly baked breads, cakes, croissants &amp; savory treats</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            className="form-control w-60"
            placeholder="Search pastries, cakes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="form-control w-44" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="default">Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {isLoadingCatalog ? (
        <div className="text-center py-12 text-[#7F8C8D]">Loading menu...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-[#E8DCCF] text-[#7F8C8D]">
          No bakery items match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
