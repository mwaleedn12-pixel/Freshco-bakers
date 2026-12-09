import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function ProductFormModal({ onSaved }) {
  const { productFormModal, setProductFormModal, request, loadCatalogData, showToast } = useApp();
  const { open, product } = productFormModal;

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setSku(product.sku || '');
      setPrice(product.price ?? '');
      setDescription(product.description || '');
      setImageUrl(product.images?.[0]?.image_url || '');
    } else {
      setName('');
      setSku('');
      setPrice('');
      setDescription('');
      setImageUrl('');
    }
  }, [product, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim(),
        price: Number(price),
        sale_price: null,
        description,
      };

      let saved;
      if (product) {
        saved = await request(`/products/${product.id}`, { method: 'PUT', body: payload });
      } else {
        saved = await request('/products', { method: 'POST', body: payload });
      }

      if (imageUrl.trim() && saved?.id && (!product || product.images?.[0]?.image_url !== imageUrl.trim())) {
        await request(`/products/${saved.id}/images`, {
          method: 'POST',
          body: { image_url: imageUrl.trim(), is_primary: true },
        });
      }

      showToast(product ? 'Product updated!' : 'Product created!', 'success');
      setProductFormModal({ open: false, product: null });
      await loadCatalogData();
      if (onSaved) onSaved();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[520px] p-7 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-extrabold text-[#2C1810]">{product ? 'Edit Product' : 'Add New Product'}</h2>
          <button
            type="button"
            onClick={() => setProductFormModal({ open: false, product: null })}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Product Name</label>
              <input className="form-control" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] mb-1">SKU</label>
              <input className="form-control" required value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Price (Rs)</label>
            <input type="number" step="0.01" className="form-control" required value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Image URL</label>
            <input className="form-control" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Description</label>
            <textarea rows={2} className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full justify-center py-3">
            {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
          </button>
        </form>
      </div>
    </div>
  );
}
