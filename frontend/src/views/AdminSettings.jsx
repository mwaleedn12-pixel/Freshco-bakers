import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function AdminSettings() {
  const { settings, refreshSettings, request, showToast } = useApp();
  const [feeFlat, setFeeFlat] = useState(150);
  const [freeAbove, setFreeAbove] = useState(3000);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  useEffect(() => {
    setFeeFlat(Number(settings?.['delivery.fee_flat']?.value?.amount ?? settings?.['delivery.fee_flat']?.value ?? 150));
    setFreeAbove(Number(settings?.['delivery.free_above']?.value?.amount ?? settings?.['delivery.free_above']?.value ?? 3000));
  }, [settings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await request('/settings', {
        method: 'PUT',
        body: {
          settings: [
            { key: 'delivery.fee_flat', value: { amount: Number(feeFlat) }, category: 'delivery' },
            { key: 'delivery.free_above', value: { amount: Number(freeAbove) }, category: 'delivery' },
          ],
        },
      });
      await refreshSettings();
      showToast('Delivery settings saved!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await request('/auth/change-password', {
        method: 'POST',
        body: { old_password: oldPw, new_password: newPw },
      });
      setOldPw('');
      setNewPw('');
      showToast('Admin password updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-[#E8DCCF] p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#2C1810] mb-4">Delivery &amp; Store Settings</h2>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Flat Delivery Fee (Rs)</label>
            <input type="number" className="form-control" value={feeFlat} onChange={(e) => setFeeFlat(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Free Delivery Threshold (Rs)</label>
            <input type="number" className="form-control" value={freeAbove} onChange={(e) => setFreeAbove(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary">Save Settings</button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8DCCF] p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#2C1810] mb-4">Admin Account Security</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Current Password</label>
            <input type="password" className="form-control" required value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">New Password</label>
            <input type="password" className="form-control" required minLength={6} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  );
}
