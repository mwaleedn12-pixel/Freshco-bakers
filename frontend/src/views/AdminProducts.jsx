import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';
import ProductFormModal from '../components/ProductFormModal';

export default function AdminProducts() {
  const { request, setProductFormModal, loadCatalogData, showToast } = useApp();
  const [adminProducts, setAdminProducts] = useState([]);

  const loadAdminProducts = useCallback(async () => {
    try {
      const res = await request('/products/admin/list?limit=100');
      setAdminProducts(res?.items || []);
    } catch (e) {
      showToast(e.message, 'error');
    }
  }, [request, showToast]);

  useEffect(() => {
    loadAdminProducts();
  }, [loadAdminProducts]);

  const handleArchiveToggle = async (p) => {
    try {
      if (p.status === 'archived') {
        await request(`/products/${p.id}/unarchive`, { method: 'PATCH' });
        showToast('Product restored!', 'success');
      } else {
        await request(`/products/${p.id}`, { method: 'DELETE' });
        showToast('Product archived.', 'info');
      }
      await loadAdminProducts();
      await loadCatalogData();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handlePermanentDelete = async (p) => {
    if (!window.confirm(`Permanently delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await request(`/products/${p.id}/permanent`, { method: 'DELETE' });
      showToast('Product permanently deleted.', 'info');
      await loadAdminProducts();
      await loadCatalogData();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2C1810]">Product Catalog Management</h1>
          <p className="text-sm text-[#7F8C8D]">Manage bakery SKUs, pricing, and availability</p>
        </div>
        <button
          type="button"
          onClick={() => setProductFormModal({ open: true, product: null })}
          className="btn-primary"
        >
          <i className="fa-solid fa-plus" /> Add New Product
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8DCCF] shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-[#FAF5EF] border-b border-[#E8DCCF] text-xs uppercase text-[#7F8C8D]">
              <th className="p-4">SKU</th>
              <th className="p-4">Product Name</th>
              <th className="p-4">Price</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {adminProducts.map((p) => (
              <tr key={p.id} className="border-b border-[#FAF5EF] hover:bg-[#FAF5EF]/50">
                <td className="p-4 font-mono text-xs text-[#7F8C8D]">{p.sku}</td>
                <td className="p-4 font-bold text-[#2C1810]">{p.name}</td>
                <td className="p-4 font-bold text-[#8B4513]">
                  {money(p.sale_price ?? p.price)}
                  {p.sale_price && <span className="text-xs text-[#7F8C8D] line-through ml-1.5">{money(p.price)}</span>}
                </td>
                <td className="p-4">
                  <span className={`status-badge status-${p.status}`}>{p.status}</span>
                </td>
                <td className="p-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setProductFormModal({ open: true, product: p })}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveToggle(p)}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    {p.status === 'archived' ? 'Unarchive' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete(p)}
                    className="btn-secondary py-1 px-2.5 text-xs text-[#E74C3C]"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ProductFormModal onSaved={loadAdminProducts} />
    </div>
  );
}
