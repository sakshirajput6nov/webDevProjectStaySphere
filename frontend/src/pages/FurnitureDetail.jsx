import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Send,
  Heart,
  CheckCircle2,
  ShieldCheck,
  Ruler,
  Clock
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function FurnitureDetail() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [selectedImg, setSelectedImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  const [message, setMessage] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');
  const [sending, setSending] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);

  useEffect(() => {
    const loadItem = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/furniture/${id}`);
        setItem(res.data);
      } catch {
        setItem(null);
      } finally {
        setLoading(false);
      }
    };
    loadItem();
  }, [id]);

  const handleInquiry = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSending(true);
    try {
      const res = await api.post(`/furniture/${item._id}/inquire`, {
        message,
        preferredPickupDate: pickupDate,
        buyerPhone,
      });
      if (res.data?.listing) setItem(res.data.listing);
      setInquirySent(true);
      setMessage('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send inquiry.');
    } finally {
      setSending(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/furniture/${item._id}/save`);
      setIsSaved(!!res.data?.isSaved);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Furniture Listing Not Found</h2>
        <Link to="/furniture" className="text-brand-600 font-bold text-xs">
          ← Back to Furniture Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/furniture"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Furniture Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm">
            <img
              src={item.images?.[selectedImg] || item.images?.[0]}
              alt={item.title}
              onError={(e) => {
                e.currentTarget.src = '/images/accommodation/bedroom.jpg';
              }}
              className="w-full h-80 sm:h-96 object-cover"
            />
            {item.images?.length > 1 && (
              <div className="p-3 flex gap-2 overflow-x-auto border-t border-slate-100">
                {item.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImg(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 ${
                      selectedImg === idx ? 'border-brand-600' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold border border-brand-200">
                  {item.listingType}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 font-bold">
                  Condition: {item.condition}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  {item.status}
                </span>
              </div>

              <button
                onClick={handleSave}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700"
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save Listing'}</span>
              </button>
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900">{item.title}</h1>
            <p className="text-slate-500 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-brand-500" />
              {item.locality}, {item.city}
            </p>

            <p className="text-slate-700 leading-relaxed text-sm">{item.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {item.dimensions && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 flex items-center gap-1 font-bold uppercase text-[10px]">
                    <Ruler className="w-3 h-3" /> Dimensions
                  </span>
                  <span className="font-bold text-slate-800 mt-1 block">{item.dimensions}</span>
                </div>
              )}
              {item.ageMonths !== undefined && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 flex items-center gap-1 font-bold uppercase text-[10px]">
                    <Clock className="w-3 h-3" /> Item Age
                  </span>
                  <span className="font-bold text-slate-800 mt-1 block">
                    {item.ageMonths === 0 ? 'Brand New' : `${item.ageMonths} Months Old`}
                  </span>
                </div>
              )}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
                <span className="text-slate-400 flex items-center gap-1 font-bold uppercase text-[10px]">
                  <ShieldCheck className="w-3 h-3" /> Pickup & Payment
                </span>
                <span className="font-semibold text-slate-700 mt-1 block">
                  Direct Buyer-Seller Pickup
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Price, Seller Info & Direct Inquiry */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-5 text-xs sticky top-24">
          <div className="pb-4 border-b border-slate-100">
            <span className="text-slate-500 uppercase font-bold text-[10px]">
              {item.listingType === 'Rent' ? 'Monthly Rental Plan' : 'Asking Price'}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-slate-900">
                ₹{(item.listingType === 'Rent' ? item.rentPerMonth || item.price : item.price)?.toLocaleString('en-IN')}
              </span>
              {item.listingType === 'Rent' && (
                <span className="text-sm font-bold text-emerald-700">/month</span>
              )}
              {item.originalPrice && (
                <span className="text-sm line-through text-slate-400">
                  ₹{item.originalPrice?.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            {item.listingType === 'Rent' && (
              <p className="text-[11px] text-slate-600 mt-1">
                {item.securityDeposit
                  ? `Refundable Deposit: ₹${item.securityDeposit.toLocaleString('en-IN')}`
                  : 'Zero/low deposit'}
                {item.minRentalMonths ? ` • Min tenure: ${item.minRentalMonths} months` : ''}
              </p>
            )}
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Seller Details</span>
            <span className="font-bold text-sm text-slate-900 block">{item.seller?.name}</span>
            {item.seller?.phone && (
              <span className="flex items-center gap-1.5 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-brand-600" /> {item.seller.phone}
              </span>
            )}
            {item.seller?.email && (
              <span className="flex items-center gap-1.5 text-slate-600">
                <Mail className="w-3.5 h-3.5 text-brand-600" /> {item.seller.email}
              </span>
            )}
          </div>

          {inquirySent ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <span>Inquiry sent! The seller can now see your message and phone number.</span>
            </div>
          ) : (
            <form onSubmit={handleInquiry} className="space-y-3">
              <h3 className="font-bold text-slate-900 text-sm">Contact Seller for Pickup</h3>
              <textarea
                rows="3"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi! Is this still available? Can I inspect/pick it up this weekend?"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="tel"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="Your contact phone"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                disabled={sending || item.status === 'Sold'}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{item.status === 'Sold' ? 'Marked Sold' : sending ? 'Sending...' : 'Send Buyer Inquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
