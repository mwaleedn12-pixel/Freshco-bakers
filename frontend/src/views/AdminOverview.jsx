import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { money } from '../api/client';

export default function AdminOverview() {
  const { request, showToast } = useApp();
  const [data, setData] = useState(null);

  useEffect(() => {
    request('/analytics/dashboard')
      .then(setData)
      .catch((e) => showToast(e.message, 'error'));
  }, [request, showToast]);

  if (!data) {
    return <div className="text-center py-12 text-[#7F8C8D]">Loading analytics dashboard...</div>;
  }

  const stats = [
    { label: 'Total Gross Revenue', value: money(data.revenue), icon: 'fa-coins', color: 'text-[#27AE60]' },
    { label: 'Total Orders', value: data.total_orders, icon: 'fa-receipt', color: 'text-[#8B4513]' },
    { label: 'Pending Kitchen Orders', value: data.pending_orders, icon: 'fa-fire-burner', color: 'text-[#E67E22]' },
    { label: 'Low Stock Alerts', value: data.low_stock_count, icon: 'fa-triangle-exclamation', color: 'text-[#E74C3C]' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#2C1810]">Executive Dashboard</h1>
        <p className="text-sm text-[#7F8C8D]">Live omnichannel performance across Website &amp; POS</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-[#E8DCCF] p-5 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold uppercase text-[#7F8C8D]">{s.label}</span>
              <i className={`fa-solid ${s.icon} ${s.color} text-lg`} />
            </div>
            <div className="text-2xl font-extrabold text-[#2C1810]">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E8DCCF] p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#2C1810] mb-4">Top Selling Products</h2>
        {(!data.top_products || data.top_products.length === 0) ? (
          <p className="text-sm text-[#7F8C8D]">No sales recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {data.top_products.map((tp, idx) => (
              <div key={tp.name} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF5EF] border border-[#E8DCCF]">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#8B4513] text-white text-xs font-bold flex items-center justify-center">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-sm text-[#2C1810]">{tp.name}</span>
                </div>
                <span className="text-sm font-extrabold text-[#8B4513]">{tp.sold_quantity} sold</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
