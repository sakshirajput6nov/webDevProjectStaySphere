import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bed,
  Calendar,
  Heart,
  Clock,
  CheckCircle2,
  FileText,
  MapPin,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  User,
  XCircle,
  Download,
  Trash2,
  Edit2,
  Save,
  Compass,
  ShoppingBag,
  Repeat,
  Sofa,
  ShoppingCart,
  Search,
  MessageSquareWarning,
  Sparkles,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { MOCK_PROPERTIES } from '../data/mockProperties';
import { FALLBACK_AVATAR_IMAGE, getPropertyFallbackImage } from '../data/facilityAssets';
import ChangePasswordModal from '../components/ChangePasswordModal';
import api from '../services/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [visits, setVisits] = useState([]);
  const [savedProperties, setSavedProperties] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [myFurniture, setMyFurniture] = useState([]);
  const [savedFurniture, setSavedFurniture] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [recommendedProps, setRecommendedProps] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Complaint submission form
  const [compCategory, setCompCategory] = useState('Maintenance');
  const [compPropertyId, setCompPropertyId] = useState('');
  const [compSubject, setCompSubject] = useState('');
  const [compDescription, setCompDescription] = useState('');
  const [submittingComp, setSubmittingComp] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // Editable Profile fields
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileCollege, setProfileCollege] = useState(user?.college || '');
  const [profileStatus, setProfileStatus] = useState('');

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfilePhone(user.phone || '');
      setProfileCollege(user.college || '');
    }
  }, [user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch real student bookings
      try {
        const bRes = await api.get('/bookings/my-bookings');
        if (bRes.data && Array.isArray(bRes.data)) {
          setBookings(bRes.data);
        }
      } catch {
        const localBookings = JSON.parse(localStorage.getItem('staysphere_bookings') || '[]');
        setBookings(localBookings);
      }

      // 2. Fetch real student visits
      try {
        const vRes = await api.get('/visits/my-visits');
        if (vRes.data && Array.isArray(vRes.data)) {
          setVisits(vRes.data);
        }
      } catch {
        const localVisits = JSON.parse(localStorage.getItem('staysphere_visits') || '[]');
        setVisits(localVisits);
      }

      // 3. Fetch real saved properties
      try {
        const sRes = await api.get('/auth/saved-properties');
        if (sRes.data && Array.isArray(sRes.data)) {
          setSavedProperties(sRes.data);
        }
      } catch {
        setSavedProperties([]);
      }

      // 4. Fetch grocery/tiffin orders, subscriptions, complaints & recommended accommodations
      const [ordRes, subRes, mfRes, sfRes, cmpRes, recRes] = await Promise.all([
        api.get('/orders/my-orders').catch(() => ({ data: [] })),
        api.get('/subscriptions/my-subscriptions').catch(() => ({ data: [] })),
        api.get('/furniture/my-listings').catch(() => ({ data: [] })),
        api.get('/furniture/saved/list').catch(() => ({ data: [] })),
        api.get('/complaints/my-complaints').catch(() => ({ data: [] })),
        api.get('/properties', { params: { featured: 'true' } }).catch(() => ({ data: MOCK_PROPERTIES })),
      ]);
      setOrders(Array.isArray(ordRes.data) ? ordRes.data : []);
      setSubscriptions(Array.isArray(subRes.data) ? subRes.data : []);
      setMyFurniture(Array.isArray(mfRes.data) ? mfRes.data : []);
      setSavedFurniture(Array.isArray(sfRes.data) ? sfRes.data : []);
      setComplaints(Array.isArray(cmpRes.data) ? cmpRes.data : []);
      const recList = Array.isArray(recRes.data) ? recRes.data : MOCK_PROPERTIES;
      setRecommendedProps(recList.slice(0, 3));
      if (recList[0]?._id && !compPropertyId) {
        setCompPropertyId(recList[0]._id);
      }

      try {
        const storedSearches = JSON.parse(localStorage.getItem('staysphere_recent_searches') || '[]');
        setRecentSearches(
          storedSearches.length > 0
            ? storedSearches
            : ['Noida • PG', 'Ghaziabad • Hostel', 'Bangalore • 2BHK Flat']
        );
      } catch {
        setRecentSearches(['Noida • PG', 'Ghaziabad • Hostel']);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setSubmittingComp(true);
    try {
      const res = await api.post('/complaints', {
        propertyId: compPropertyId || undefined,
        category: compCategory,
        subject: compSubject,
        description: compDescription,
      });
      if (res.data?.complaint) {
        setComplaints((prev) => [res.data.complaint, ...prev]);
        setCompSubject('');
        setCompDescription('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmittingComp(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Cancel this food/essentials order?')) return;
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status: 'Cancelled' });
      if (res.data?.order) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.order : o)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not cancel order.');
    }
  };

  const handleSubscriptionStatus = async (subId, status) => {
    try {
      const res = await api.patch(`/subscriptions/${subId}/status`, { status });
      if (res.data?.subscription) {
        setSubscriptions((prev) =>
          prev.map((s) => (s._id === subId ? res.data.subscription : s))
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update subscription.');
    }
  };

  const handleMarkFurnitureSold = async (itemId) => {
    try {
      const res = await api.put(`/furniture/${itemId}`, { status: 'Sold' });
      if (res.data?.listing) {
        setMyFurniture((prev) => prev.map((f) => (f._id === itemId ? res.data.listing : f)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not mark item sold.');
    }
  };

  const handleDeleteFurniture = async (itemId) => {
    if (!window.confirm('Delete this furniture listing?')) return;
    try {
      await api.delete(`/furniture/${itemId}`);
      setMyFurniture((prev) => prev.filter((f) => f._id !== itemId));
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete listing.');
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const cancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this bed reservation?')) return;
    try {
      await api.delete(`/bookings/${bookingId}`);
    } catch {
      // Fallback local update
    }
    const updated = bookings.filter((b) => b._id !== bookingId && b.id !== bookingId);
    setBookings(updated);
    localStorage.setItem('staysphere_bookings', JSON.stringify(updated));
  };

  const cancelVisit = async (visitId) => {
    if (!window.confirm('Cancel this scheduled physical visit?')) return;
    try {
      await api.delete(`/visits/${visitId}`);
    } catch {
      // Fallback local update
    }
    const updated = visits.filter((v) => v.id !== visitId && v._id !== visitId);
    setVisits(updated);
    localStorage.setItem('staysphere_visits', JSON.stringify(updated));
  };

  const [removingSavedId, setRemovingSavedId] = useState(null);
  const [savedError, setSavedError] = useState('');

  const removeSavedProperty = async (propId) => {
    setSavedError('');
    setRemovingSavedId(propId);
    try {
      await api.post(`/auth/saved-properties/${propId}`);
      setSavedProperties((prev) =>
        prev.filter((p) => String(p._id) !== String(propId) && String(p.id) !== String(propId))
      );
    } catch (err) {
      setSavedError(err.response?.data?.message || 'Failed to remove saved property.');
    } finally {
      setRemovingSavedId(null);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileStatus('Saving...');
    try {
      const res = await api.put('/auth/profile', {
        name: profileName,
        phone: profilePhone,
        college: profileCollege,
      });
      if (res.data?.user) {
        localStorage.setItem('staysphere_user', JSON.stringify(res.data.user));
        setProfileStatus('Profile updated successfully!');
        setIsEditingProfile(false);
      }
    } catch (err) {
      setProfileStatus(err.response?.data?.message || 'Failed to update profile');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Student Welcome Header */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={user?.avatar || FALLBACK_AVATAR_IMAGE}
              alt={profileName || 'Student'}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_AVATAR_IMAGE;
              }}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-white/30 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Welcome back, {profileName || user?.name || 'Student'}!
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-900">
                  Verified Student
                </span>
              </div>
              <p className="text-xs text-brand-200 mt-1">
                {profileCollege || user?.college || 'College Resident'} • {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20 flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              <span>Change Password</span>
            </button>
            <Link
              to="/cart"
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20 flex items-center gap-1.5"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart ({itemCount})</span>
            </Link>
            <Link
              to="/properties"
              className="px-4 py-2.5 rounded-xl bg-white text-brand-800 font-bold text-xs shadow-md hover:bg-brand-50 transition-colors"
            >
              Explore More PGs
            </Link>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-white/10 text-center">
          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
            <span className="text-xl font-extrabold block">{bookings.length}</span>
            <span className="text-[11px] text-brand-200">Active Bookings</span>
          </div>
          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
            <span className="text-xl font-extrabold block">{visits.length}</span>
            <span className="text-[11px] text-brand-200">Upcoming Visits</span>
          </div>
          <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
            <span className="text-xl font-extrabold block">{savedProperties.length}</span>
            <span className="text-[11px] text-brand-200">Saved Properties</span>
          </div>
        </div>
      </div>

      {/* Recent Searches & Quick Discovery Strip */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-700 flex items-center gap-1.5 mr-1">
          <Search className="w-3.5 h-3.5 text-brand-600" />
          Recent Searches:
        </span>
        {recentSearches.map((term) => (
          <Link
            key={term}
            to={`/properties?q=${encodeURIComponent(term.split(' • ')[0])}`}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 font-semibold transition-colors"
          >
            {term}
          </Link>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('bookings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'bookings'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bed className="w-4 h-4" />
          <span>My Room & Bed Bookings ({bookings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('visits')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'visits'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Scheduled Physical Visits ({visits.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('saved')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'saved'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Saved Properties ({savedProperties.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Food & Grocery Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'subscriptions'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Repeat className="w-4 h-4" />
          <span>Subscriptions ({subscriptions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('furniture')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'furniture'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sofa className="w-4 h-4" />
          <span>Furniture ({myFurniture.length + savedFurniture.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('complaints')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'complaints'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span>Complaints ({complaints.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Tenant Profile & ID</span>
        </button>
      </div>

      {/* Tab 1: My Bookings */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Bed className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">No Active Bookings Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Explore our verified stays in 360° virtual reality and lock your exact bed today.
              </p>
              <Link
                to="/properties"
                className="px-4 py-2 bg-brand-600 text-white font-bold text-xs rounded-xl inline-block"
              >
                Find a Bed
              </Link>
            </div>
          ) : (
            bookings.map((booking) => {
              const targetPropId = booking.propertyId || booking.property?._id || booking.property?.id;
              return (
              <div
                key={booking._id || booking.id || booking.bookingReference}
                role="button"
                tabIndex={0}
                onClick={() => targetPropId && navigate(`/properties/${targetPropId}`)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && targetPropId) {
                    e.preventDefault();
                    navigate(`/properties/${targetPropId}`);
                  }
                }}
                className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:border-brand-300 hover:shadow-lg transition-all space-y-4 cursor-pointer"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded border border-brand-200">
                        {booking.bookingReference || 'STAY-719302'}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {booking.status || 'Confirmed'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">
                      {booking.propertyTitle || booking.property?.title}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{booking.propertyAddress || (booking.property?.address?.street + ', ' + booking.property?.address?.city)}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-xs text-slate-500">Monthly Rent</div>
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{booking.monthlyRent?.toLocaleString('en-IN')}{' '}
                      <span className="text-xs font-normal text-slate-500">/mo</span>
                    </div>
                  </div>
                </div>

                {/* Details Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Allocated Space</span>
                    <span className="font-bold text-slate-800">
                      Room {booking.roomNumber} • {booking.bedNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Move-in Date</span>
                    <span className="font-semibold text-slate-800">
                      {booking.startDate ? new Date(booking.startDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : 'Immediate'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Tenure</span>
                    <span className="font-semibold text-slate-800">{booking.durationMonths || 6} Months</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Move-in Total Paid</span>
                    <span className="font-bold text-emerald-600">
                      ₹{booking.totalPaid?.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.print();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Receipt</span>
                    </button>
                    <span className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Stay Details</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      cancelBooking(booking._id || booking.id);
                    }}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold"
                  >
                    Cancel Reservation
                  </button>
                </div>
              </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: My Scheduled Visits */}
      {activeTab === 'visits' && (
        <div className="space-y-4">
          {visits.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">No Visits Scheduled</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Schedule a zero-cost physical tour with the verified owner.
              </p>
              <Link
                to="/properties"
                className="px-4 py-2 bg-brand-600 text-white font-bold text-xs rounded-xl inline-block"
              >
                Browse Stays to Schedule Visit
              </Link>
            </div>
          ) : (
            visits.map((visit) => (
              <div
                key={visit.id || visit._id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {visit.status || 'Confirmed'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Appointment ID: #{visit.id || visit._id}
                    </span>
                  </div>
                  <h4 className="font-bold text-base text-slate-900">{visit.propertyTitle || visit.property?.title}</h4>
                  <p className="text-xs text-slate-500">{visit.propertyAddress || visit.property?.address?.street}</p>
                  <div className="flex items-center gap-4 text-xs font-semibold text-brand-700 pt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {visit.visitDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {visit.timeSlot}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Link
                    to={`/properties/${visit.propertyId || visit.property?._id || visit.property?.id}`}
                    className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold text-center"
                  >
                    View Property
                  </Link>
                  <button
                    onClick={() => cancelVisit(visit.id || visit._id)}
                    className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Saved Properties */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-2">
              <span>{savedError}</span>
              <button onClick={() => setSavedError('')} className="font-bold hover:underline">
                Dismiss
              </button>
            </div>
          )}
          {savedProperties.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">No Saved Properties Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Click the heart icon on any PG or flat to save it here for quick access and comparison.
              </p>
              <Link
                to="/properties"
                className="px-4 py-2 bg-brand-600 text-white font-bold text-xs rounded-xl inline-block"
              >
                Browse Stays
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedProperties.map((prop) => {
                const propKey = prop._id || prop.id;
                const isRemoving = String(removingSavedId) === String(propKey);
                return (
                  <div
                    key={propKey}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/properties/${propKey}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/properties/${propKey}`);
                      }
                    }}
                    aria-label={`Open saved property ${prop.title}`}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-brand-300 transition-all flex flex-col justify-between cursor-pointer group"
                  >
                    <div className="relative h-44 bg-slate-900">
                      <img
                        src={prop.images?.[0] || getPropertyFallbackImage(prop)}
                        alt={prop.title}
                        onError={(e) => {
                          e.currentTarget.src = getPropertyFallbackImage(prop);
                        }}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/90 text-slate-800 backdrop-blur-sm">
                          {prop.propertyType}
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-600 text-white">
                          {prop.genderPreference}
                        </span>
                      </div>
                      {prop.virtualTour?.panoramaUrl && (
                        <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white flex items-center gap-1">
                          <Compass className="w-3 h-3" />
                          360° Tour
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isRemoving}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSavedProperty(propKey);
                        }}
                        className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-red-600 hover:bg-red-50 border border-red-200 text-[10px] font-bold flex items-center gap-1 shadow transition-colors disabled:opacity-50"
                        title="Remove from saved"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{isRemoving ? 'Removing...' : 'Remove'}</span>
                      </button>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                          {prop.title}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {prop.address?.city}, {prop.address?.landmark || prop.address?.street}
                          </span>
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-semibold">Monthly Rent</span>
                          <span className="text-sm font-extrabold text-slate-900">
                            ₹{(prop.pricing?.startingPrice || 0).toLocaleString('en-IN')}/mo
                          </span>
                        </div>
                        <span className="px-3 py-1.5 bg-brand-600 group-hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition-colors">
                          View Details
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Food & Grocery Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Food or Daily Essential Orders Yet</h3>
              <p className="text-xs text-slate-500">Order milk, curd, fruits, or ready-to-cook pre-cut veggies anytime.</p>
              <Link to="/essentials" className="inline-block px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
                Shop Daily Essentials
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded">
                      {ord.orderReference}
                    </span>
                    <span className="font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded">
                      {ord.status}
                    </span>
                  </div>
                  <span className="text-base font-extrabold text-slate-900">
                    ₹{ord.totalAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-slate-600">
                  <strong>Delivery Slot:</strong> {ord.deliverySlot} • {ord.deliveryAddress?.line1}, {ord.deliveryAddress?.city}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ord.items?.map((it, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                      {it.name} ({it.packLabel}) × {it.quantity}
                    </span>
                  ))}
                </div>
                {ord.status === 'Placed' && (
                  <button
                    onClick={() => handleCancelOrder(ord._id)}
                    className="text-red-600 font-bold hover:underline"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 5: Subscriptions */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          {subscriptions.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
              <Repeat className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Active Tiffin or Dairy Subscriptions</h3>
              <Link to="/tiffin" className="inline-block px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
                Explore Tiffin Plans
              </Link>
            </div>
          ) : (
            subscriptions.map((sub) => (
              <div key={sub._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                      {sub.subscriptionReference}
                    </span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {sub.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{sub.serviceName}</h4>
                  <p className="text-slate-600">
                    {sub.planName} • ₹{sub.pricePerCycle}/{sub.frequency} • {sub.deliverySlot}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {sub.status === 'Active' && (
                    <button
                      onClick={() => handleSubscriptionStatus(sub._id, 'Paused')}
                      className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-700 font-bold"
                    >
                      Pause
                    </button>
                  )}
                  {sub.status === 'Paused' && (
                    <button
                      onClick={() => handleSubscriptionStatus(sub._id, 'Active')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                    >
                      Resume
                    </button>
                  )}
                  {sub.status !== 'Cancelled' && (
                    <button
                      onClick={() => handleSubscriptionStatus(sub._id, 'Cancelled')}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-bold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 6: Furniture Listings & Favorites */}
      {activeTab === 'furniture' && (
        <div className="space-y-6 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">My Furniture Listings for Sale ({myFurniture.length})</h3>
            <Link to="/furniture" className="px-3.5 py-2 rounded-xl bg-brand-600 text-white font-bold">
              Manage / Sell Furniture
            </Link>
          </div>
          {myFurniture.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500">
              You haven't listed any furniture for sale yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myFurniture.map((f) => (
                <div
                  key={f._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/furniture/${f._id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/furniture/${f._id}`);
                    }
                  }}
                  className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-brand-300 hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {f.status}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{f.title}</h4>
                    <p className="text-slate-500">
                      ₹{f.price} • {f.inquiries?.length || 0} buyer inquiries
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {f.status !== 'Sold' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkFurnitureSold(f._id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                      >
                        Mark Sold
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFurniture(f._id);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-bold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-sm font-bold text-slate-900 pt-2">Saved Furniture Favorites ({savedFurniture.length})</h3>
          {savedFurniture.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500">
              Bookmark study tables, chairs, or beds in the Furniture Marketplace to view them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {savedFurniture.map((f) => (
                <Link key={f._id} to={`/furniture/${f._id}`} className="bg-white rounded-2xl p-4 border border-slate-200 hover:shadow-md">
                  <span className="font-bold text-slate-900 block">{f.title}</span>
                  <span className="text-brand-600 font-extrabold">₹{f.price}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Complaints & Support */}
      {activeTab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-xs">
          <form onSubmit={handleSubmitComplaint} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <MessageSquareWarning className="w-4 h-4 text-brand-600" /> Submit Complaint / Feedback
            </h3>
            <select
              value={compCategory}
              onChange={(e) => setCompCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold"
            >
              {['Maintenance', 'Security', 'Food & Mess', 'Billing & Deposit', 'Noise & Rules', 'Other'].map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={compPropertyId}
              onChange={(e) => setCompPropertyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            >
              <option value="">General Platform Support</option>
              {recommendedProps.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>{p.title}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={compSubject}
              onChange={(e) => setCompSubject(e.target.value)}
              placeholder="Subject *"
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <textarea
              rows="3"
              required
              value={compDescription}
              onChange={(e) => setCompDescription(e.target.value)}
              placeholder="Describe the issue or feedback clearly *"
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <button
              type="submit"
              disabled={submittingComp}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold"
            >
              {submittingComp ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {complaints.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                No complaints or support tickets submitted yet.
              </div>
            ) : (
              complaints.map((c) => (
                <div key={c._id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">{c.complaintRef}</span>
                      <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">{c.category}</span>
                    </div>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">{c.status}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{c.subject}</h4>
                  <p className="text-slate-600">{c.description}</p>
                  {c.adminNote && (
                    <p className="text-emerald-700 bg-emerald-50 p-2 rounded-lg font-medium">
                      Admin Note: {c.adminNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 8: Tenant Profile */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm max-w-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-emerald-500" />
              <div>
                <h3 className="font-bold text-slate-900">Student Identity & Profile</h3>
                <p className="text-xs text-slate-500">Verified profile enables instant zero-brokerage leases</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsChangePasswordOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-xs font-bold text-brand-700 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </button>
              <button
                onClick={() => {
                  setIsEditingProfile(!isEditingProfile);
                  setProfileStatus('');
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>{isEditingProfile ? 'Cancel Edit' : 'Edit Profile'}</span>
              </button>
            </div>
          </div>

          {profileStatus && (
            <div className="p-3 bg-brand-50 border border-brand-200 text-brand-800 rounded-xl text-xs font-medium">
              {profileStatus}
            </div>
          )}

          {isEditingProfile ? (
            <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 font-bold mb-1">Full Legal Name</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Mobile Phone</label>
                <input
                  type="text"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
                  placeholder="+91 98765 43210"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">College / Organization</label>
                <input
                  type="text"
                  value={profileCollege}
                  onChange={(e) => setProfileCollege(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
                  placeholder="e.g. Christ University"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile Changes</span>
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-bold block mb-1">Full Legal Name</span>
                <span className="font-semibold text-slate-800">{profileName || user?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block mb-1">Registered Email</span>
                <span className="font-semibold text-slate-800">{user?.email}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block mb-1">Mobile Phone</span>
                <span className="font-semibold text-slate-800">{profilePhone || user?.phone || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block mb-1">College / Organization</span>
                <span className="font-semibold text-slate-800">{profileCollege || user?.college || 'Not specified'}</span>
              </div>
            </div>
          )}

          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>KYC Verified & Pre-Approved</span>
            </div>
            <p className="text-[11px] text-emerald-700">
              Your student government ID is verified. You can reserve any bed on StaySphere without manual screening delays.
            </p>
          </div>
        </div>
      )}

      {/* Recommended Accommodations Section */}
      {recommendedProps.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              Recommended Stays for You
            </h3>
            <Link to="/properties" className="text-xs font-bold text-brand-600 hover:underline">
              Explore All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recommendedProps.map((prop) => (
              <Link
                key={prop._id || prop.id}
                to={`/properties/${prop._id || prop.id}`}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all"
              >
                <img
                  src={prop.images?.[0] || getPropertyFallbackImage(prop)}
                  alt={prop.title}
                  onError={(e) => {
                    e.currentTarget.src = getPropertyFallbackImage(prop);
                  }}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 text-xs">
                  <span className="text-[10px] font-bold uppercase text-brand-600">
                    {prop.propertyType} • {prop.address?.city}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 line-clamp-1 mt-0.5">{prop.title}</h4>
                  <span className="font-extrabold text-slate-900 block mt-1">
                    ₹{(prop.pricing?.startingPrice || 8000).toLocaleString('en-IN')}/mo
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
}
