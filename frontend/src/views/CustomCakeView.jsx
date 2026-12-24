import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE, money } from '../api/client';

// Local Pakistani bakery custom cake pricing (PKR)
function calculateCakePrice({ flavour, size, cream, requestedDate }) {
  const basePerLb = 2000;

  let lbs = 2;
  let tierFee = 0;
  if (size.includes('6')) { lbs = 6; tierFee = 2200; }
  else if (size.includes('4')) { lbs = 4; tierFee = 1000; }
  else if (size.includes('3')) { lbs = 3; tierFee = 0; }

  let flavourUpchargePerLb = 0;
  const f = flavour.toLowerCase();
  if (f.includes('belgian') || f.includes('lotus') || f.includes('biscoff')) flavourUpchargePerLb = 400;
  else if (f.includes('red velvet')) flavourUpchargePerLb = 350;
  else if (f.includes('strawberry')) flavourUpchargePerLb = 200;

  let creamUpchargePerLb = 0;
  const c = cream.toLowerCase();
  if (c.includes('fondant')) creamUpchargePerLb = 800;
  else if (c.includes('ganache')) creamUpchargePerLb = 250;
  else if (c.includes('cream cheese')) creamUpchargePerLb = 200;

  let rushFee = 0;
  if (requestedDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDay = new Date(requestedDate);
    eventDay.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((eventDay - today) / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) rushFee = 1500;
    else if (diffDays === 2) rushFee = 800;
    else if (diffDays <= 4) rushFee = 400;
  }

  return (basePerLb + flavourUpchargePerLb + creamUpchargePerLb) * lbs + tierFee + rushFee;
}

export default function CustomCakeView() {
  const { currentUser, token, settings, refreshSettings, request, showToast, setAuthModalOpen } = useApp();

  // Cake Architect inputs (Left Column)
  const [flavour, setFlavour] = useState('Belgian Chocolate & Caramel');
  const [size, setSize] = useState('2 Lbs (Single Tier)');
  const [type, setType] = useState('Birthday Tier Cake');
  const [cream, setCream] = useState('Swiss Meringue Buttercream');
  const [theme, setTheme] = useState('');
  const [message, setMessage] = useState('');
  const [requestedDate, setRequestedDate] = useState('');

  // Personal Info & Order Summary inputs (Middle Column)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('DELIVERY');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Requests list (Right Column)
  const [myRequests, setMyRequests] = useState([]);

  const cakePrice = useMemo(
    () => calculateCakePrice({ flavour, size, cream, requestedDate }),
    [flavour, size, cream, requestedDate]
  );

  const flatFee = Number(settings?.['delivery.fee_flat']?.value?.amount ?? settings?.['delivery.fee_flat']?.value ?? 150);
  const freeAbove = Number(settings?.['delivery.free_above']?.value?.amount ?? settings?.['delivery.free_above']?.value ?? 3000);
  const deliveryFee = orderType === 'DELIVERY' ? (cakePrice >= freeAbove ? 0 : flatFee) : 0;
  const total = cakePrice + deliveryFee;

  useEffect(() => {
    setPaymentMethod(orderType === 'DELIVERY' ? 'COD' : 'CASH');
  }, [orderType]);

  const loadMyRequests = useCallback(async () => {
    if (!currentUser) return setMyRequests([]);
    try {
      const res = await request('/custom-cakes');
      setMyRequests(res?.items || []);
    } catch (_) {}
  }, [currentUser, request]);

  useEffect(() => {
    refreshSettings();
    loadMyRequests();
  }, [refreshSettings, loadMyRequests]);

  useEffect(() => {
    if (!currentUser) {
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      return;
    }
    setCustomerName(currentUser.name || '');
    request('/orders?limit=1')
      .then((res) => {
        const lastOrder = res?.items?.[0];
        if (lastOrder) {
          if (lastOrder.customer_phone) setCustomerPhone(lastOrder.customer_phone);
          if (lastOrder.delivery_address) setDeliveryAddress(lastOrder.delivery_address);
        }
      })
      .catch(() => {});
  }, [currentUser, request]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to submit a custom cake request.', 'error');
      setAuthModalOpen(true);
      return;
    }
    if (!requestedDate) {
      return showToast('Please select an event date.', 'error');
    }
    if (!/^03\d{9}$/.test(customerPhone.trim())) {
      return showToast('WhatsApp / Phone must be in format 03XXXXXXXXX (11 digits).', 'error');
    }
    if (orderType === 'DELIVERY' && !deliveryAddress.trim()) {
      return showToast('Please enter a delivery address.', 'error');
    }
    if (paymentMethod === 'ONLINE' && !receiptFile) {
      return showToast('Please upload your payment receipt for Online Transfer.', 'error');
    }

    setSubmitting(true);
    try {
      const cake = await request('/custom-cakes', {
        method: 'POST',
        body: {
          flavour,
          size,
          type,
          cream,
          theme,
          message,
          requested_date: requestedDate,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          order_type: orderType,
          delivery_address: orderType === 'DELIVERY' ? deliveryAddress.trim() : null,
          payment_method: paymentMethod,
        },
      });

      if (paymentMethod === 'ONLINE' && receiptFile && cake?.id) {
        const fd = new FormData();
        fd.append('file', receiptFile);
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        await fetch(`${API_BASE}/custom-cakes/${cake.id}/receipt`, { method: 'POST', headers, body: fd });
      }

      showToast('Custom cake request submitted!', 'success');
      setTheme('');
      setMessage('');
      setReceiptFile(null);
      loadMyRequests();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await request(`/custom-cakes/${id}/cancel`, { method: 'PATCH' });
      showToast('Cake request cancelled.', 'info');
      loadMyRequests();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Column 1: Custom Cake Architect */}
      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-6 shadow-sm space-y-4">
        <div>
          <span className="status-badge status-PREPARING mb-2">Step 1 · Cake Architect</span>
          <h1 className="text-xl font-extrabold text-[#2C1810]">Custom Cake Architect</h1>
          <p className="text-xs text-[#7F8C8D] mt-0.5">Live pricing based on Pakistani bakery rates.</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Flavour &amp; Sponge</label>
          <select className="form-control" value={flavour} onChange={(e) => setFlavour(e.target.value)}>
            <option>Belgian Chocolate &amp; Caramel</option>
            <option>Red Velvet &amp; Vanilla</option>
            <option>Lotus Biscoff Crunch</option>
            <option>Strawberry Shortcake</option>
            <option>Classic Madagascar Vanilla</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Weight &amp; Tiers</label>
          <select className="form-control" value={size} onChange={(e) => setSize(e.target.value)}>
            <option>2 Lbs (Single Tier)</option>
            <option>3 Lbs</option>
            <option>4 Lbs (2 Tiers)</option>
            <option>6 Lbs (3 Tiers)</option>
          </select>
        </div>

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

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Theme / Color Palette</label>
          <input className="form-control" value={theme} onChange={(e) => setTheme(e.target.value)} />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Event Date</label>
          <input type="date" className="form-control" required value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] uppercase mb-1">Cake Message / Inscription</label>
          <textarea rows={2} className="form-control" value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>

        <div className="bg-[#FAF5EF] border border-[#E8DCCF] rounded-2xl p-4 flex justify-between items-center">
          <span className="text-xs font-extrabold uppercase text-[#7F8C8D]">Cake Price</span>
          <span className="text-2xl font-extrabold text-[#8B4513]">{money(cakePrice)}</span>
        </div>
      </div>

      {/* Column 2: Personal Information & Order Summary */}
      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-6 shadow-sm space-y-4">
        <div>
          <span className="status-badge status-CONFIRMED mb-2">Step 2 · Details &amp; Summary</span>
          <h2 className="text-xl font-extrabold text-[#2C1810]">Order Summary</h2>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Full Name</label>
          <input
            className={`form-control ${currentUser ? 'bg-[#FAF5EF] cursor-not-allowed' : ''}`}
            required
            readOnly={!!currentUser}
            value={customerName}
            onChange={(e) => {
              if (!currentUser) setCustomerName(e.target.value);
            }}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] mb-1">WhatsApp / Phone</label>
          <input
            className="form-control"
            required
            maxLength={11}
            pattern="03[0-9]{9}"
            title="Format: 03XXXXXXXXX"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Order Type</label>
          <select className="form-control" value={orderType} onChange={(e) => setOrderType(e.target.value)}>
            <option value="DELIVERY">Home Delivery</option>
            <option value="PICKUP">Bakery Pickup</option>
          </select>
        </div>

        {orderType === 'DELIVERY' ? (
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Delivery Address</label>
            <input className="form-control" required value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Pickup Location</label>
            <input
              className="form-control bg-[#FAF5EF] cursor-not-allowed"
              readOnly
              value="H324+QHM, Adiyala Rd, Ali Town Rawalpindi"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Payment Method</label>
          <select className="form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {orderType === 'DELIVERY' ? (
              <>
                <option value="COD">Cash on Delivery</option>
                <option value="ONLINE">Online Transfer</option>
              </>
            ) : (
              <>
                <option value="CASH">Cash at Counter</option>
                <option value="CARD">Card</option>
                <option value="ONLINE">Online Transfer</option>
              </>
            )}
          </select>
        </div>

        {paymentMethod === 'ONLINE' && (
          <div>
            <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Upload Payment Receipt (.jpg, .png, .pdf) *</label>
            <input
              type="file"
              required
              accept=".jpg,.jpeg,.png,.pdf"
              className="form-control text-xs"
              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
            />
          </div>
        )}

        <div className="bg-[#FAF5EF] rounded-2xl p-4 text-sm space-y-2 border border-[#E8DCCF]">
          <div className="flex justify-between"><span>Cake Price</span><span className="font-bold">{money(cakePrice)}</span></div>
          <div className="flex justify-between"><span>Delivery Fee</span><span>{deliveryFee === 0 ? 'FREE' : money(deliveryFee)}</span></div>
          <div className="flex justify-between font-extrabold text-base pt-2 border-t border-[#E8DCCF]">
            <span>Total</span><span className="text-[#8B4513]">{money(total)}</span>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full justify-center py-3">
          {submitting ? 'Submitting...' : 'Submit Cake Request'}
        </button>
      </div>

      {/* Column 3: Your Requests */}
      <div className="bg-white rounded-3xl border border-[#E8DCCF] p-6 shadow-sm space-y-4">
        <div>
          <span className="status-badge status-READY mb-2">Step 3 · Status</span>
          <h2 className="text-xl font-extrabold text-[#2C1810]">Your Requests</h2>
        </div>

        {!currentUser ? (
          <p className="text-sm text-[#7F8C8D]">Sign in to submit and view your custom cake requests.</p>
        ) : myRequests.length === 0 ? (
          <p className="text-sm text-[#7F8C8D]">No custom cake requests yet.</p>
        ) : (
          <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
            {myRequests.map((c) => {
              const isPending = ['PENDING', 'pending'].includes(c.status);
              return (
                <div key={c.id} className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#E8DCCF] space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <strong className="text-sm text-[#2C1810]">{c.flavour} ({c.size})</strong>
                    <span className={`status-badge status-${c.status} shrink-0`}>{c.status}</span>
                  </div>
                  {c.order_number && (
                    <div className="text-xs font-mono font-bold text-[#8B4513]">Order #: {c.order_number}</div>
                  )}
                  <div className="text-xs text-[#7F8C8D]">
                    Date: {c.requested_date || 'TBD'} · {c.order_type || 'DELIVERY'}
                  </div>
                  <div className="text-sm font-extrabold text-[#8B4513]">
                    Cake Price: {money(c.cake_price || c.total || c.quote_amount || 0)}
                  </div>
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => handleCancel(c.id)}
                      className="btn-secondary py-1.5 px-3 text-xs text-[#E74C3C]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </form>
  );
}
