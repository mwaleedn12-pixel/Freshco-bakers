import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function CustomCakeView() {
  const { currentUser, request, showToast, setAuthModalOpen } = useApp();

  const [flavour, setFlavour] = useState('Belgian Chocolate & Caramel');
  const [size, setSize] = useState('3 Lbs');
  const [type, setType] = useState('Birthday Tier Cake');
  const [cream, setCream] = useState('Swiss Meringue Buttercream');
  const [theme, setTheme] = useState('');
  const [message, setMessage] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [myRequests, setMyRequests] = useState([]);

  const loadMyRequests = useCallback(async () => {
    if (!currentUser) return setMyRequests([]);
    try {
      const res = await request('/custom-cakes');
      setMyRequests(res?.items || []);
    } catch (_) {}
  }, [currentUser, request]);

  useEffect(() => {
    loadMyRequests();
  }, [loadMyRequests]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to submit a custom cake request.', 'error');
      setAuthModalOpen(true);
      return;
    }
    setSubmitting(true);
    try {
      await request('/custom-cakes', {
        method: 'POST',
        body: { flavour, size, type, cream, theme, message, requested_date: requestedDate },
      });
      showToast('Custom cake request submitted! Our pastry chef will quote it shortly.', 'success');
      setTheme('');
      setMessage('');
      loadMyRequests();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id, action) => {
    try {
      await request(`/custom-cakes/${id}/${action}`, { method: 'PATCH' });
      showToast(`Request ${action}ed!`, 'success');
      loadMyRequests();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8">
      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-7 shadow-sm">
        <span className="status-badge status-PREPARING mb-2">3-Step Cake Studio</span>
        <h1 className="text-2xl font-extrabold text-[#2C1810] mb-1">Custom Celebration Cake Architect</h1>
        <p className="text-sm text-[#7F8C8D] mb-6">Tell us your vision and our master decorators will craft a personalized quote.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">1. Flavour &amp; Sponge</label>
              <select className="form-control" value={flavour} onChange={(e) => setFlavour(e.target.value)}>
                <option>Belgian Chocolate &amp; Caramel</option>
                <option>Red Velvet &amp; Vanilla</option>
                <option>Lotus Biscoff Crunch</option>
                <option>Strawberry Shortcake</option>
                <option>Classic Madagascar Vanilla</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">2. Weight &amp; Tiers</label>
              <select className="form-control" value={size} onChange={(e) => setSize(e.target.value)}>
                <option>2 Lbs (Single Tier)</option>
                <option>3 Lbs</option>
                <option>4 Lbs (2 Tiers)</option>
                <option>6 Lbs (3 Tiers)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Occasion Type</label>
              <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
                <option>Birthday Tier Cake</option>
                <option>Wedding Cake</option>
                <option>Anniversary</option>
                <option>Corporate Event</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Frosting</label>
              <select className="form-control" value={cream} onChange={(e) => setCream(e.target.value)}>
                <option>Swiss Meringue Buttercream</option>
                <option>Dark Chocolate Ganache</option>
                <option>Fondant Finish</option>
                <option>Cream Cheese Frosting</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">3. Theme / Color Palette</label>
              <input className="form-control" placeholder="e.g. Gold & Ivory Floral" value={theme} onChange={(e) => setTheme(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Event Date</label>
              <input type="date" className="form-control" required value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Cake Message / Inscription</label>
            <textarea rows={2} className="form-control" placeholder="Happy Birthday Sara!" value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full justify-center py-3">
            {submitting ? 'Submitting...' : 'Submit Custom Cake Request'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-7 shadow-sm">
        <h2 className="text-xl font-extrabold text-[#2C1810] mb-4">Your Cake Requests</h2>
        {!currentUser ? (
          <p className="text-sm text-[#7F8C8D]">Sign in to view your custom cake requests and quotes.</p>
        ) : myRequests.length === 0 ? (
          <p className="text-sm text-[#7F8C8D]">No custom cake requests yet.</p>
        ) : (
          <div className="space-y-3">
            {myRequests.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#E8DCCF] space-y-2">
                <div className="flex justify-between items-center">
                  <strong className="text-sm text-[#2C1810]">{c.flavour} ({c.size})</strong>
                  <span className={`status-badge status-${c.status}`}>{c.status}</span>
                </div>
                <div className="text-xs text-[#7F8C8D]">
                  Date: {c.requested_date || 'TBD'} · Theme: {c.theme || 'Standard'}
                </div>
                {c.quote_amount && (
                  <div className="text-sm font-extrabold text-[#8B4513]">Quoted Price: {money(c.quote_amount)}</div>
                )}
                <div className="flex gap-2 pt-1">
                  {c.status === 'quoted' && (
                    <button type="button" onClick={() => handleAction(c.id, 'accept')} className="btn-primary py-1.5 px-3 text-xs">
                      Accept Quote
                    </button>
                  )}
                  {['pending', 'quoted'].includes(c.status) && (
                    <button type="button" onClick={() => handleAction(c.id, 'cancel')} className="btn-secondary py-1.5 px-3 text-xs text-[#E74C3C]">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
