import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE, money } from '../api/client';

export default function CartModal() {
  const {
    cartModalOpen,
    setCartModalOpen,
    cart,
    updateCartQty,
    clearCart,
    currentUser,
    token,
    settings,
    refreshSettings,
    request,
    showToast,
    setOrderConfirmData,
    switchTab,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('DELIVERY');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [promoCode, setPromoCode] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!cartModalOpen) return;
    refreshSettings();

    if (!currentUser) {
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setNotes('');
      setPromoCode('');
      setReceiptFile(null);
      return;
    }

    setCustomerName(currentUser.name || '');
    setNotes('');
    setPromoCode('');
    setReceiptFile(null);

    request('/orders?limit=1')
      .then((res) => {
        const lastOrder = res?.items?.[0];
        if (lastOrder) {
          if (lastOrder.customer_phone) setCustomerPhone(lastOrder.customer_phone);
          if (lastOrder.delivery_address) setDeliveryAddress(lastOrder.delivery_address);
        }
      })
      .catch(() => {});
  }, [cartModalOpen, currentUser, refreshSettings, request]);

  useEffect(() => {
    setPaymentMethod(orderType === 'DELIVERY' ? 'COD' : 'CASH');
  }, [orderType]);

  if (!cartModalOpen) return null;

  const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const flatFee = Number(settings?.['delivery.fee_flat']?.value?.amount ?? settings?.['delivery.fee_flat']?.value ?? 150);
  const freeAbove = Number(settings?.['delivery.free_above']?.value?.amount ?? settings?.['delivery.free_above']?.value ?? 3000);
  const deliveryFee = orderType === 'DELIVERY' && subtotal > 0 ? (subtotal >= freeAbove ? 0 : flatFee) : 0;

  const upperPromo = promoCode.trim().toUpperCase();
  const discountRate = upperPromo === 'FRESHCO20' ? 0.2 : upperPromo === 'WELCOME10' || upperPromo === 'FRESH10' ? 0.1 : 0;
  const discount = Number((subtotal * discountRate).toFixed(2));
  const total = Number((subtotal - discount + deliveryFee).toFixed(2));

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return showToast('Your cart is empty.', 'error');
    if (!/^03\d{9}$/.test(customerPhone.trim())) {
      return showToast('WhatsApp / Phone must be in format 03XXXXXXXXX (11 digits).', 'error');
    }
    if (orderType === 'DELIVERY' && !deliveryAddress.trim()) {
      return showToast('Please enter a delivery address.', 'error');
    }
    if (paymentMethod === 'ONLINE' && !receiptFile) {
      return showToast('Please upload your payment receipt for Online Transfer.', 'error');
    }

    setPlacing(true);
    try {
      let order;
      const pickupLocation = 'H324+QHM, Adiyala Rd, Ali Town Rawalpindi';
      const finalNotes =
        orderType === 'PICKUP'
          ? `Pickup at: ${pickupLocation}${notes ? ' | ' + notes : ''}`
          : notes;

      if (currentUser) {
        let addressId = null;
        if (orderType === 'DELIVERY' && deliveryAddress.trim()) {
          localStorage.setItem('freshco_saved_address', deliveryAddress.trim());
          const addrRes = await request('/addresses', {
            method: 'POST',
            body: { line1: deliveryAddress.trim(), is_default: true },
          });
          addressId = addrRes.id;
        }
        await request('/cart/items', { method: 'DELETE' });
        for (const item of cart) {
          await request('/cart/items', {
            method: 'POST',
            body: { product_id: item.product_id, quantity: item.quantity },
          });
        }
        order = await request('/orders', {
          method: 'POST',
          body: {
            order_type: orderType,
            address_id: addressId,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            payment_method: paymentMethod,
            coupon_code: upperPromo || null,
            notes: finalNotes,
          },
        });
      } else {
        order = await request('/orders/guest', {
          method: 'POST',
          auth: false,
          body: {
            order_type: orderType,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            delivery_address: orderType === 'DELIVERY' ? deliveryAddress.trim() : null,
            payment_method: paymentMethod,
            coupon_code: upperPromo || null,
            notes: finalNotes,
            items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
          },
        });
      }

      if (paymentMethod === 'ONLINE' && receiptFile && order?.id) {
        const fd = new FormData();
        fd.append('file', receiptFile);
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        await fetch(`${API_BASE}/orders/${order.id}/receipt`, { method: 'POST', headers, body: fd });
      }

      clearCart();
      setCartModalOpen(false);
      setOrderConfirmData(order);
      showToast(`Order ${order.order_number} placed successfully!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[820px] max-h-[90vh] overflow-y-auto p-7 border border-[#E8DCCF]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-extrabold text-[#2C1810] flex items-center gap-2">
            <i className="fa-solid fa-basket-shopping text-[#8B4513]" /> Your Cart
          </h2>
          <button type="button" onClick={() => setCartModalOpen(false)} className="btn-secondary px-3 py-1.5 text-xs">
            ✕
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="text-center py-12 text-[#7F8C8D] space-y-4">
            <i className="fa-solid fa-basket-shopping text-4xl opacity-40 block" />
            <p className="font-semibold">Your bakery basket is empty.</p>
            <button
              type="button"
              onClick={() => {
                setCartModalOpen(false);
                switchTab('catalog');
              }}
              className="btn-primary"
            >
              <i className="fa-solid fa-cookie-bite" /> Browse Menu
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Delivery & Contact */}
            <div className="space-y-3.5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#8B4513]">Contact &amp; Delivery</h3>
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
                <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Special Instructions</label>
                <input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>

            {/* Right: Items & Payment */}
            <div className="space-y-3.5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#8B4513]">Order Summary</h3>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {cart.map((item, idx) => (
                  <div key={`${item.product_id}-${idx}`} className="flex items-center justify-between gap-2 bg-[#FAF5EF] p-2.5 rounded-xl border border-[#E8DCCF]">
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{item.name}</div>
                      <div className="text-xs text-[#7F8C8D]">{money(item.price)} each</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => updateCartQty(idx, -1)} className="w-7 h-7 rounded-lg bg-white border border-[#E8DCCF] font-bold cursor-pointer">-</button>
                      <span className="text-sm font-bold w-5 text-center">{item.quantity}</span>
                      <button type="button" onClick={() => updateCartQty(idx, 1)} className="w-7 h-7 rounded-lg bg-white border border-[#E8DCCF] font-bold cursor-pointer">+</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                <div>
                  <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Promo Code</label>
                  <input className="form-control uppercase" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} />
                </div>
              </div>

              {paymentMethod === 'ONLINE' && (
                <div>
                  <label className="block text-xs font-bold text-[#7F8C8D] mb-1">Upload Payment Receipt (.jpg, .png, .pdf) *</label>
                  <input type="file" required accept=".jpg,.jpeg,.png,.pdf" className="form-control text-xs" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
                </div>
              )}

              <div className="bg-[#FAF5EF] rounded-2xl p-3.5 text-sm space-y-1.5 border border-[#E8DCCF]">
                <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                {discount > 0 && <div className="flex justify-between text-[#27AE60] font-semibold"><span>Discount ({upperPromo})</span><span>-{money(discount)}</span></div>}
                <div className="flex justify-between"><span>Delivery Fee</span><span>{deliveryFee === 0 ? 'FREE' : money(deliveryFee)}</span></div>
                <div className="flex justify-between font-extrabold text-base pt-2 border-t border-[#E8DCCF]">
                  <span>Total</span><span className="text-[#8B4513]">{money(total)}</span>
                </div>
              </div>

              <button type="submit" disabled={placing} className="btn-primary w-full justify-center py-3">
                {placing ? 'Placing Order...' : `Place Order (${money(total)})`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
