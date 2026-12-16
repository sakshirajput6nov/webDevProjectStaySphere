import React, { useState, useEffect } from 'react';
import { Utensils, Repeat, Clock, CheckCircle2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import ServiceOrdersPanel from '../components/ServiceOrdersPanel';

export default function TiffinServices() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [tiffins, setTiffins] = useState([]);
  const [dietFilter, setDietFilter] = useState('All');
  const [mealFilter, setMealFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [inspectProduct, setInspectProduct] = useState(null);

  // Subscription modal state
  const [subscribeItem, setSubscribeItem] = useState(null);
  const [selectedPlanName, setSelectedPlanName] = useState('');
  const [selectedMeals, setSelectedMeals] = useState(['Lunch', 'Dinner']);
  const [deliverySlot, setDeliverySlot] = useState('Lunch (12:30 PM - 1:30 PM)');
  const [addressLine, setAddressLine] = useState('');
  const [addressCity, setAddressCity] = useState('Ghaziabad');
  const [subFeedback, setSubFeedback] = useState('');
  const [submittingSub, setSubmittingSub] = useState(false);

  useEffect(() => {
    const loadTiffins = async () => {
      try {
        setLoading(true);
        const params = { category: 'tiffin' };
        if (dietFilter !== 'All') params.dietaryType = dietFilter;
        if (mealFilter !== 'All') params.mealType = mealFilter;
        const res = await api.get('/products', { params });
        setTiffins(Array.isArray(res.data) ? res.data : []);
      } catch {
        setTiffins([]);
      } finally {
        setLoading(false);
      }
    };
    loadTiffins();
  }, [dietFilter, mealFilter]);

  const openSubscribe = (prod) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubscribeItem(prod);
    setSelectedPlanName(prod.subscriptionPlans?.[0]?.name || 'Monthly Plan');
    setDeliverySlot(prod.deliverySlots?.[0] || 'Lunch (12:30 PM - 1:30 PM)');
    const defaultAddr = user?.addresses?.[0];
    if (defaultAddr) {
      setAddressLine(defaultAddr.line1);
      setAddressCity(defaultAddr.city);
    }
    setSubFeedback('');
  };

  const toggleMeal = (meal) => {
    setSelectedMeals((prev) =>
      prev.includes(meal) ? prev.filter((m) => m !== meal) : [...prev, meal]
    );
  };

  const handleStartSubscription = async (e) => {
    e.preventDefault();
    if (!subscribeItem) return;
    setSubmittingSub(true);
    try {
      const matchedPlan = subscribeItem.subscriptionPlans?.find(
        (p) => p.name === selectedPlanName
      );
      await api.post('/subscriptions', {
        productId: subscribeItem._id,
        planName: selectedPlanName,
        frequency: matchedPlan?.frequency || 'monthly',
        mealTypes: selectedMeals.length > 0 ? selectedMeals : ['Lunch'],
        dietaryPreference: subscribeItem.dietaryType,
        deliverySlot,
        deliveryAddress: {
          label: 'Hostel / PG',
          line1: addressLine,
          city: addressCity,
          phone: user?.phone,
        },
      });
      setSubFeedback('Subscription activated! Manage or pause anytime in My Dashboard.');
      setTimeout(() => setSubscribeItem(null), 1500);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to activate subscription.');
    } finally {
      setSubmittingSub(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-brand-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
            <Utensils className="w-3.5 h-3.5" /> Homestyle Tiffin & Meal Subscriptions
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Fresh Meals Delivered to Your PG or Flat
          </h1>
          <p className="text-xs sm:text-sm text-amber-100 mt-1 max-w-2xl">
            Order a single trial meal box or activate flexible daily, weekly, or monthly breakfast, lunch, and dinner plans.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white/15 p-1.5 rounded-2xl text-xs font-bold">
            {['All', 'Breakfast', 'Lunch', 'Dinner'].map((meal) => (
              <button
                key={meal}
                onClick={() => setMealFilter(meal)}
                className={`px-3 py-2 rounded-xl transition-all ${
                  mealFilter === meal ? 'bg-white text-slate-900 shadow' : 'text-white hover:bg-white/10'
                }`}
              >
                {meal === 'All' ? 'All Meals' : meal}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-white/15 p-1.5 rounded-2xl text-xs font-bold">
            {['All', 'Veg', 'Non-Veg'].map((diet) => (
              <button
                key={diet}
                onClick={() => setDietFilter(diet)}
                className={`px-3.5 py-2 rounded-xl transition-all ${
                  dietFilter === diet ? 'bg-white text-slate-900 shadow' : 'text-white hover:bg-white/10'
                }`}
              >
                {diet}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ServiceOrdersPanel showSubscriptions={true} title="My Meal Orders & Active Tiffin Subscriptions" />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : tiffins.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
          <Utensils className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No meal plans match these filters</h3>
          <p className="text-xs text-slate-500">Try selecting All Meals or switching dietary preferences.</p>
          <button
            type="button"
            onClick={() => {
              setDietFilter('All');
              setMealFilter('All');
            }}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiffins.map((item) => (
            <ProductCard
              key={item._id || item.id}
              product={item}
              onInspect={setInspectProduct}
              onSubscribe={openSubscribe}
            />
          ))}
        </div>
      )}

      <ProductDetailModal
        product={inspectProduct}
        isOpen={!!inspectProduct}
        onClose={() => setInspectProduct(null)}
      />

      {subscribeItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setSubscribeItem(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
              <Repeat className="w-5 h-5 text-brand-600" />
              Activate Tiffin Plan
            </h3>
            <p className="text-xs text-slate-500 mb-4">{subscribeItem.name}</p>

            {subFeedback ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                <span>{subFeedback}</span>
              </div>
            ) : (
              <form onSubmit={handleStartSubscription} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Choose Plan</label>
                  <select
                    value={selectedPlanName}
                    onChange={(e) => setSelectedPlanName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold"
                  >
                    {(subscribeItem.subscriptionPlans || []).map((pl) => (
                      <option key={pl.name} value={pl.name}>
                        {pl.name} — ₹{pl.price}/{pl.frequency}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Meals Included</label>
                  <div className="flex gap-2">
                    {['Breakfast', 'Lunch', 'Dinner'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleMeal(m)}
                        className={`flex-1 py-1.5 rounded-lg border font-bold ${
                          selectedMeals.includes(m)
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Preferred Slot
                  </label>
                  <select
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {(subscribeItem.deliverySlots || ['Lunch (12:30 PM - 1:30 PM)']).map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PG / Flat Street Address *</label>
                  <input
                    type="text"
                    required
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Room 101, CampusGate Hostel, Crossing Republik"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={addressCity}
                    onChange={(e) => setAddressCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingSub}
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow"
                >
                  {submittingSub ? 'Activating...' : 'Confirm Tiffin Subscription'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
