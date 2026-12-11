import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Trash2,
  MapPin,
  Clock,
  CheckCircle2,
  Plus,
  Minus,
  ArrowRight,
  Package
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const DELIVERY_SLOTS = [
  'Early Morning (6:30 AM - 8:00 AM)',
  'Morning (8:00 AM - 10:00 AM)',
  'Lunch Window (12:00 PM - 2:00 PM)',
  'Evening (5:00 PM - 7:30 PM)',
];

export default function CheckoutPage() {
  const { items, subtotal, updateQuantity, removeItem, fetchCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState(0);
  const [showNewAddress, setShowNewAddress] = useState(false);

  const [label, setLabel] = useState('My PG / Hostel');
  const [line1, setLine1] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Ghaziabad');
  const [pincode, setPincode] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');

  const [deliverySlot, setDeliverySlot] = useState(DELIVERY_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    const loadAddresses = async () => {
      try {
        const res = await api.get('/auth/addresses');
        if (Array.isArray(res.data) && res.data.length > 0) {
          setAddresses(res.data);
        } else {
          setShowNewAddress(true);
        }
      } catch {
        setShowNewAddress(true);
      }
    };
    loadAddresses();
  }, [isAuthenticated]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/addresses', {
        label,
        line1,
        landmark,
        city,
        pincode,
        phone,
        isDefault: true,
      });
      if (res.data?.addresses) {
        setAddresses(res.data.addresses);
        setSelectedAddressIdx(res.data.addresses.length - 1);
        setShowNewAddress(false);
        setLine1('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save address.');
    }
  };

  const deliveryFee = subtotal >= 399 || subtotal === 0 ? 0 : 25;
  const totalAmount = subtotal + deliveryFee;

  const handlePlaceOrder = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const chosenAddress =
      addresses[selectedAddressIdx] ||
      (line1 && city ? { label, line1, landmark, city, pincode, phone } : null);

    if (!chosenAddress?.line1 || !chosenAddress?.city) {
      alert('Please add or select a delivery address first.');
      setShowNewAddress(true);
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await api.post('/orders', {
        deliveryAddress: chosenAddress,
        deliverySlot,
        paymentMethod,
      });
      setPlacedOrder(res.data?.order);
      await fetchCart();
    } catch (err) {
      alert(err.response?.data?.message || 'Order failed. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingCart className="w-14 h-14 text-brand-500 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-900">Sign in to View Your Cart</h2>
        <p className="text-xs text-slate-500">
          Log in with your StaySphere student account to checkout tiffin, daily dairy, and pre-cut orders.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
        >
          Log In Now
        </Link>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="font-mono text-xs font-bold bg-brand-50 text-brand-700 px-3 py-1 rounded-full border border-brand-200">
            {placedOrder.orderReference}
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900">Order Confirmed!</h2>
          <p className="text-xs text-slate-600">
            Scheduled for <strong>{placedOrder.deliverySlot}</strong> at{' '}
            <strong>
              {placedOrder.deliveryAddress?.line1}, {placedOrder.deliveryAddress?.city}
            </strong>
            .
          </p>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex justify-between font-bold">
            <span>Total Payable ({placedOrder.paymentMethod}):</span>
            <span className="text-emerald-700 text-base">
              ₹{placedOrder.totalAmount?.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex gap-3 pt-2">
            <Link
              to="/dashboard"
              className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs"
            >
              Track in My Dashboard
            </Link>
            <Link
              to="/essentials"
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs"
            >
              Shop More
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-brand-600" />
            StaySphere Essentials Cart
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Separate from PG room bookings — unified delivery for food, dairy, fruits & pre-cut produce.
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800">Your Cart is Empty</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add morning milk, tiffin trial boxes, seasonal fruits, or ready-to-cook pre-cut vegetables.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/tiffin" className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs">
              Browse Tiffins
            </Link>
            <Link to="/essentials" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">
              Daily Essentials
            </Link>
            <Link to="/pre-cut" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs">
              Pre-Cut Produce
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Cart Items + Address & Slot */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Items ({items.length})</h2>
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item._id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                        <span className="text-slate-500 block">
                          {item.packLabel} • ₹{item.unitPrice}/unit
                        </span>
                        {item.deliveryFrequency !== 'once' && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-[10px]">
                            Prefers {item.deliveryFrequency}
                          </span>
                        )}
                        {item.customNote && (
                          <span className="block text-[11px] text-emerald-700 mt-0.5">
                            Note: {item.customNote}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          className="p-1.5 hover:text-brand-600"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="p-1.5 hover:text-brand-600"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-extrabold text-slate-900 w-16 text-right">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={() => removeItem(item._id)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address & Slot */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-brand-600" />
                  Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewAddress(!showNewAddress)}
                  className="text-brand-600 font-bold hover:underline"
                >
                  {showNewAddress ? 'Choose Saved' : '+ Add New Address'}
                </button>
              </div>

              {!showNewAddress && addresses.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr, idx) => (
                    <button
                      type="button"
                      key={addr._id || idx}
                      onClick={() => setSelectedAddressIdx(idx)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selectedAddressIdx === idx
                          ? 'border-brand-600 bg-brand-50/70'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-bold text-slate-900 block">{addr.label}</span>
                      <span className="text-slate-600 block">{addr.line1}</span>
                      <span className="text-slate-500">{addr.city} {addr.pincode}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Label (e.g. PG Room 101)"
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City (e.g. Ghaziabad)"
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / PG / Flat & Street *"
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Landmark (Optional)"
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Delivery Phone"
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 rounded-xl bg-slate-900 text-white font-bold"
                  >
                    Save Delivery Address
                  </button>
                </form>
              )}

              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-brand-600" /> Delivery Time Slot
                  </label>
                  <select
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold"
                  >
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="UPI on Delivery">UPI on Delivery</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs sticky top-24">
            <h2 className="text-base font-extrabold text-slate-900">Order Summary</h2>
            <div className="space-y-2 pb-3 border-b border-slate-100">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee (Free over ₹399)</span>
                <span className="font-bold text-emerald-600">
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center text-sm font-extrabold text-slate-900">
              <span>Total Payable</span>
              <span className="text-xl text-brand-700">₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={placingOrder}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{placingOrder ? 'Placing Order...' : 'Confirm & Place Order'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
