import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function ChangePasswordModal() {
  const { changePwModalOpen, setChangePwModalOpen, request, showToast } = useApp();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  if (!changePwModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return showToast('New passwords do not match.', 'error');
    }
    setSaving(true);
    try {
      await request('/auth/change-password', {
        method: 'POST',
        body: { old_password: oldPassword, new_password: newPassword },
      });
      showToast('Password updated successfully!', 'success');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setChangePwModalOpen(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[420px] p-7 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-extrabold text-[#2C1810] flex items-center gap-2">
            <i className="fa-solid fa-key text-[#8B4513]" /> Change Password
          </h2>
          <button type="button" onClick={() => setChangePwModalOpen(false)} className="btn-secondary px-3 py-1.5 text-xs">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Current Password</label>
            <input type="password" className="form-control" required value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">New Password</label>
            <input type="password" className="form-control" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Confirm New Password</label>
            <input type="password" className="form-control" required minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full justify-center py-3">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
