import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Compass,
  MapPin,
  ShieldCheck,
  Bed,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  Users,
  Award,
  Zap,
  Star,
  Utensils,
  Milk,
  Sofa
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import PannellumViewer from '../components/PannellumViewer';
import { MOCK_PROPERTIES, CITIES } from '../data/mockProperties';
import { PROPERTY_TYPE_SHOWCASE, FACILITIES_CATALOG } from '../data/facilityAssets';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [selectedBudget, setSelectedBudget] = useState('');
  const [activeTabCity, setActiveTabCity] = useState('All');
  const [liveProperties, setLiveProperties] = useState(MOCK_PROPERTIES);
  const [savedPropertyIds, setSavedPropertyIds] = useState([]);
  const [savingIds, setSavingIds] = useState({});

  useEffect(() => {
    api
      .get('/properties')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setLiveProperties(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedPropertyIds([]);
      return;
    }
    api
      .get('/auth/saved-properties')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        const ids = [];
        list.forEach((p) => {
          if (p?._id) ids.push(String(p._id));
          if (p?.id) ids.push(String(p.id));
        });
        setSavedPropertyIds(ids);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleToggleSaveProperty = async (property) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const mongoId = property._id ? String(property._id) : null;
    const slugId = property.id ? String(property.id) : null;
    const targetId = mongoId || slugId;
    if (!targetId || savingIds[targetId]) return;
    setSavingIds((prev) => ({ ...prev, [targetId]: true }));
    try {
      const res = await api.post(`/auth/saved-properties/${targetId}`);
      const isNowSaved = Boolean(res.data?.isSaved);
      setSavedPropertyIds((prev) => {
        const next = new Set(prev);
        if (isNowSaved) {
          if (mongoId) next.add(mongoId);
          if (slugId) next.add(slugId);
        } else {
          if (mongoId) next.delete(mongoId);
          if (slugId) next.delete(slugId);
        }
        return Array.from(next);
      });
    } catch {
      // ignore on home preview
    } finally {
      setSavingIds((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCity && selectedCity !== 'All Cities') params.append('city', selectedCity);
    if (selectedGender && selectedGender !== 'All') params.append('gender', selectedGender);
    if (selectedBudget) params.append('maxPrice', selectedBudget);
    navigate(`/properties?${params.toString()}`);
  };

  const filteredFeatured = (
    activeTabCity === 'All'
      ? liveProperties.filter((p) => p.isFeatured).concat(liveProperties.filter((p) => !p.isFeatured))
      : liveProperties.filter((p) => p.address?.city?.toLowerCase() === activeTabCity.toLowerCase())
  ).slice(0, 6);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/60 via-white to-slate-50 pt-12 pb-20 border-b border-slate-200/60">
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-10">
            {/* Pill */}
            <div className="inline-flex items-center gap-2 bg-brand-100 text-brand-800 text-xs font-bold px-3.5 py-1.5 rounded-full mb-6 border border-brand-200 shadow-sm">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>Find Your Space. Simplify Your Life.</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              PGs, 360° Tours, Tiffins, Fresh Produce & <span className="bg-gradient-to-r from-brand-600 to-brand-800 bg-clip-text text-transparent">Furniture</span> in One App.
            </h1>

            {/* Subtext */}
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed">
              Moving cities for college or work? Discover verified PGs, hostels & flats with 360° tours, subscribe to daily tiffins & milk, order zero-prep pre-cut fruits/veggies, and furnish your room affordably.
            </p>
          </div>

          {/* Quick Search Bar Widget */}
          <div className="max-w-4xl mx-auto bg-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-slate-200/80">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {/* City */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  City / Location
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">Select City (e.g. Bangalore)</option>
                    {CITIES.filter((c) => c !== 'All Cities').map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Gender Preference */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Stay Preference
                </label>
                <select
                  value={selectedGender}
                  onChange={(e) => setSelectedGender(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Any Gender</option>
                  <option value="Boys">Boys Only PG</option>
                  <option value="Girls">Girls Only PG</option>
                  <option value="Unisex">Unisex / Co-Living</option>
                </select>
              </div>

              {/* Max Budget */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Max Budget
                </label>
                <select
                  value={selectedBudget}
                  onChange={(e) => setSelectedBudget(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Any Budget</option>
                  <option value="8000">Up to ₹8,000 / mo</option>
                  <option value="12000">Up to ₹12,000 / mo</option>
                  <option value="16000">Up to ₹16,000 / mo</option>
                  <option value="25000">Luxury (₹16,000+)</option>
                </select>
              </div>

              {/* Search Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-brand-600 hover:bg-brand-700 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 h-[42px]"
                >
                  <Search className="w-4 h-4" />
                  Find Beds
                </button>
              </div>
            </form>
          </div>

          {/* Quick Metrics */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto text-center">
            <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200">
              <span className="text-2xl font-extrabold text-slate-900 block">450+</span>
              <span className="text-xs text-slate-500 font-medium">Verified PGs & Flats</span>
            </div>
            <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200">
              <span className="text-2xl font-extrabold text-brand-600 block">100%</span>
              <span className="text-xs text-slate-500 font-medium">360° Tour Coverage</span>
            </div>
            <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200">
              <span className="text-2xl font-extrabold text-emerald-600 block">0</span>
              <span className="text-xs text-slate-500 font-medium">Brokerage Fees</span>
            </div>
            <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200">
              <span className="text-2xl font-extrabold text-slate-900 block">4-in-1</span>
              <span className="text-xs text-slate-500 font-medium">Stay • Food • Pre-Cut • Furniture</span>
            </div>
          </div>

          {/* 4-Pillar Ecosystem Strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
            <Link
              to="/properties"
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-400 hover:shadow-lg transition-all flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">PGs, Hostels & Flats</h3>
                <p className="text-xs text-slate-500 mt-0.5">360° room walkthroughs & bed availability</p>
              </div>
            </Link>

            <Link
              to="/tiffin"
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-400 hover:shadow-lg transition-all flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Tiffins & Daily Dairy</h3>
                <p className="text-xs text-slate-500 mt-0.5">Breakfast/Lunch/Dinner plans & fresh milk</p>
              </div>
            </Link>

            <Link
              to="/pre-cut"
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-lg transition-all flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                <Milk className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Pre-Cut Fruits & Veggies</h3>
                <p className="text-xs text-slate-500 mt-0.5">Washed, peeled & chopped bowls — zero prep</p>
              </div>
            </Link>

            <Link
              to="/furniture"
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-lg transition-all flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Sofa className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Furniture Marketplace</h3>
                <p className="text-xs text-slate-500 mt-0.5">Buy or sell second-hand study desks & beds</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 360° Live Tour Interactive Spotlight Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-950 text-white rounded-3xl p-6 sm:p-10 shadow-2xl overflow-hidden relative border border-slate-800">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 bg-brand-900/60 text-brand-300 text-xs font-bold px-3 py-1 rounded-full border border-brand-700">
                <Compass className="w-4 h-4 text-brand-400" />
                <span>TRY THE IMMERSIVE VIEWER</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Inspect Every Corner. No Surprises on Move-in Day.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Walk through rooms, check the mattress quality, assess the study desk natural lighting, inspect the attached bathroom, and measure storage space directly from your smartphone or laptop.
              </p>
              <div className="space-y-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>True equirectangular spatial high-resolution panoramic photography</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Click interactive hot-spots to navigate between rooms</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Inspect study socket positions, wardrobe width & balcony view</span>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  to="/properties/prop-101"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 font-bold text-xs text-white shadow-lg transition-colors"
                >
                  <span>Explore UrbanNest 360° Tour</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Embedded 360 Live Viewer Preview */}
            <div className="lg:col-span-7">
              <PannellumViewer
                panoramaUrl={MOCK_PROPERTIES[0].virtualTour.panoramaUrl}
                scenes={MOCK_PROPERTIES[0].virtualTour.scenes}
                title="UrbanNest Premier Student Bedroom"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties Grid with City Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Featured Verified Stays
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Top-rated student residencies with individual bed booking and 360° virtual inspections.
            </p>
          </div>

          {/* City Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0">
            {['All', 'Noida', 'Greater Noida', 'Ghaziabad', 'Delhi', 'Gurgaon', 'Bangalore', 'Pune', 'Hyderabad'].map((city) => (
              <button
                key={city}
                onClick={() => setActiveTabCity(city)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  activeTabCity === city
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFeatured.map((property) => {
            const pid = String(property._id || property.id);
            const isPropSaved =
              (property._id && savedPropertyIds.includes(String(property._id))) ||
              (property.id && savedPropertyIds.includes(String(property.id)));
            return (
              <PropertyCard
                key={pid}
                property={property}
                isSaved={Boolean(isPropSaved)}
                isSaveLoading={Boolean(savingIds[pid])}
                onToggleSave={handleToggleSaveProperty}
              />
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 hover:border-brand-500 bg-white hover:bg-brand-50 text-slate-800 hover:text-brand-700 font-bold text-xs transition-all shadow-sm"
          >
            <span>View All {liveProperties.length}+ Available Properties</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Visual Property Types & Facilities Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div>
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-slate-900">Browse by Accommodation Style</h2>
            <p className="text-xs text-slate-500 mt-1">
              From shared PGs & university hostels to independent studio, 1BHK, 2BHK, and 3BHK apartments.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {PROPERTY_TYPE_SHOWCASE.map((item) => (
              <Link
                key={item.label}
                to={item.query}
                className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-200 border border-slate-200 shadow-sm hover:shadow-xl transition-all"
              >
                <img
                  src={item.image}
                  alt={item.label}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-3.5">
                  <span className="text-xs sm:text-sm font-bold text-white">{item.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-5">
            <h2 className="text-2xl font-extrabold text-slate-900">Explore Campus & Living Facilities</h2>
            <p className="text-xs text-slate-500 mt-1">
              Preview real amenities available across verified StaySphere hostels, PGs, and gated apartments.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { label: 'Swimming Pool', image: '/images/facilities/swimming-pool.jpg', query: '/properties?q=Swimming%20Pool' },
              { label: 'Fitness Gym', image: '/images/facilities/gym.jpg', query: '/properties?q=Gym' },
              { label: 'Laundry Room', image: '/images/facilities/laundry-room.jpg', query: '/properties?q=Laundry' },
              { label: 'Dedicated Parking', image: '/images/facilities/parking.jpg', query: '/properties?q=Parking' },
              { label: 'Garden Courtyard', image: '/images/facilities/garden.jpg', query: '/properties?q=Garden' },
              { label: 'CCTV & Security', image: '/images/facilities/cctv-security.jpg', query: '/properties?q=CCTV' },
              { label: 'Front Reception', image: '/images/facilities/reception.jpg', query: '/properties' },
              { label: 'Mess & Cafeteria', image: '/images/facilities/mess-cafeteria.jpg', query: '/properties?q=Mess' },
              { label: 'Wi-Fi Workspace', image: '/images/facilities/wifi-workspace.jpg', query: '/properties?q=WiFi' },
              { label: 'Indoor Games', image: '/images/facilities/indoor-games.jpg', query: '/properties?q=Indoor%20Games' },
              { label: 'Outdoor Sports', image: '/images/facilities/outdoor-sports.jpg', query: '/properties?q=Sports' },
              { label: 'Study Area', image: '/images/accommodation/study-area.jpg', query: '/properties?q=Study' },
            ].map((fac) => (
              <Link
                key={fac.label}
                to={fac.query}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-brand-300 transition-all cursor-pointer group"
              >
                <img
                  src={fac.image}
                  alt={fac.label}
                  loading="lazy"
                  className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="p-2 text-center">
                  <span className="text-[11px] font-bold text-slate-800 group-hover:text-brand-600">{fac.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Everyday Conveniences Spotlight: Essentials, Pre-Cut & Furniture */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Everything Beyond Rent — Sorted in One Account
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            From your morning milk & tiffin to study tables when relocating to cities like Ghaziabad, Delhi, or Bangalore.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            role="button"
            tabIndex={0}
            onClick={() => navigate('/tiffin')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/tiffin');
              }
            }}
            className="bg-gradient-to-br from-amber-50 to-white rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full mb-3">
                Food & Daily Essentials
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                Home-Style Tiffins, Milk, Curd & Paneer
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Subscribe to monthly veg/protein tiffins or schedule daily 7 AM milk, curd, paneer & farm-fresh fruit baskets right to your PG door.
              </p>
            </div>
            <div className="flex gap-2">
              <span className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs">
                Tiffin Plans
              </span>
              <Link
                to="/essentials"
                onClick={(e) => e.stopPropagation()}
                className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 hover:bg-amber-50 font-bold text-xs"
              >
                Daily Dairy
              </Link>
            </div>
          </div>

          <Link
            to="/pre-cut"
            className="bg-gradient-to-br from-emerald-50 to-white rounded-3xl p-6 border border-emerald-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-4 cursor-pointer group"
          >
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full mb-3">
                Ready-to-Use Produce
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                Pre-Cut Fruit Bowls & Chopped Veggies
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Zero peeling, zero chopping. Ozone-washed diced onions, tomatoes, stir-fry mixes & fresh fruit bowls sealed fresh under 2 hours of dispatch.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 group-hover:bg-emerald-700 text-white font-bold text-xs w-fit">
              <span>Order Pre-Cut Produce</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/furniture"
            className="bg-gradient-to-br from-indigo-50 to-white rounded-3xl p-6 border border-indigo-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-4 cursor-pointer group"
          >
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full mb-3">
                Buy & Sell Furniture
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                Student Study Tables, Chairs & Mattresses
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Grab gently used study desks, ergonomic chairs, wardrobes & new mattresses from verified students and coordinate pickup directly.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 group-hover:bg-indigo-700 text-white font-bold text-xs w-fit">
              <span>Explore Marketplace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* Why StaySphere Value Proposition */}
      <section id="why-staysphere" className="bg-slate-100/70 py-16 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-slate-900">
              Why Students & Owners Trust StaySphere
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Say goodbye to fake photos, unexpected brokerage charges, and chaotic roommate disputes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">360° Virtual Inspection</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tour every corner of your prospective room online. No hidden angles or outdated photos. See real lighting and exact furnishings before scheduling a visit.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <Bed className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Individual Bed Reservation</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pick your specific bed (Window side, study corner, upper bunk). Real-time inventory prevents double bookings and guarantees your space.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Zero Brokerage & Verified Hosts</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connect directly with background-checked property owners. No middleman cuts, 100% refundable deposits, and transparent digital lease agreements.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
