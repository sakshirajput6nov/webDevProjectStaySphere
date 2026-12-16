import React, { useState, useEffect } from 'react';
import { Sofa, Plus, Search, MapPin, Heart, ArrowRight, X, Tag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CITIES } from '../data/mockProperties';

const FURNITURE_CATEGORIES = [
  'All',
  'Bed',
  'Mattress',
  'Study Table',
  'Chair',
  'Wardrobe',
  'Sofa',
  'Bookshelf',
  'Storage Unit',
  'Other',
];

export default function FurnitureMarketplace() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [listings, setListings] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('All');
  const [listingType, setListingType] = useState('All');
  const [condition, setCondition] = useState('All');
  const [city, setCity] = useState('All Cities');
  const [maxPrice, setMaxPrice] = useState(15000);

  // Sell furniture modal
  const [showSellModal, setShowSellModal] = useState(false);
  const [title, setTitle] = useState('');
  const [sellCategory, setSellCategory] = useState('Study Table');
  const [sellType, setSellType] = useState('Second-Hand');
  const [sellCondition, setSellCondition] = useState('Like New');
  const [price, setPrice] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [sellCity, setSellCity] = useState('Ghaziabad');
  const [locality, setLocality] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrlsText, setImageUrlsText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadFurniture = async () => {
    try {
      setLoading(true);
      const params = { maxPrice };
      if (category !== 'All') params.category = category;
      if (listingType !== 'All') params.listingType = listingType;
      if (condition !== 'All') params.condition = condition;
      if (city !== 'All Cities') params.city = city;
      if (searchTerm.trim()) params.q = searchTerm.trim();

      const res = await api.get('/furniture', { params });
      setListings(Array.isArray(res.data) ? res.data : []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFurniture();
  }, [category, listingType, condition, city, maxPrice, searchTerm]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/furniture/saved/list')
      .then((res) => {
        if (Array.isArray(res.data)) {
          setSavedIds(res.data.map((f) => f._id));
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleToggleFavorite = async (id) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/furniture/${id}/save`);
      if (res.data?.savedFurniture) {
        setSavedIds(res.data.savedFurniture.map(String));
      }
    } catch {
      // ignore
    }
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedImages = imageUrlsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post('/furniture', {
        title,
        category: sellCategory,
        listingType: sellType,
        condition: sellCondition,
        price: Number(price),
        rentPerMonth: sellType === 'Rent' ? Number(price) : undefined,
        securityDeposit: sellType === 'Rent' && securityDeposit ? Number(securityDeposit) : undefined,
        city: sellCity,
        locality,
        description,
        images: parsedImages,
      });

      if (res.data?.listing) {
        setListings((prev) => [res.data.listing, ...prev]);
        setShowSellModal(false);
        setTitle('');
        setPrice('');
        setSecurityDeposit('');
        setLocality('');
        setDescription('');
        setImageUrlsText('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to publish furniture listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-brand-900 to-brand-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
            <Sofa className="w-3.5 h-3.5" /> New & Second-Hand Student Furniture
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Furnish Your Room or Sell When Moving Out
          </h1>
          <p className="text-xs sm:text-sm text-brand-100 mt-1 max-w-2xl">
            Buy study tables, ergonomic chairs, mattresses & beds from seniors or verified partners, with direct pickup & zero middleman markup.
          </p>
        </div>

        <button
          onClick={() => (isAuthenticated ? setShowSellModal(true) : navigate('/login'))}
          className="px-4 py-2.5 rounded-xl bg-white text-brand-800 hover:bg-brand-50 font-bold text-xs shadow-lg flex items-center gap-2 flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Sell Your Furniture</span>
        </button>
      </div>

      {/* Filters Row */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search study table, chair..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 font-semibold"
          >
            {FURNITURE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>

          <select
            value={listingType}
            onChange={(e) => setListingType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 font-semibold"
          >
            <option value="All">Buy & Rent Options</option>
            <option value="Second-Hand">Second-Hand (Buy)</option>
            <option value="New">Brand New (Buy)</option>
            <option value="Rent">Monthly Rental (Rent)</option>
          </select>

          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 font-semibold"
          >
            <option value="All">Any Condition</option>
            <option value="Brand New">Brand New</option>
            <option value="Like New">Like New</option>
            <option value="Gently Used">Gently Used</option>
            <option value="Fair">Fair</option>
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 font-semibold"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4 pt-1">
          <span className="font-bold text-slate-600">Max Price: ₹{maxPrice.toLocaleString('en-IN')}</span>
          <input
            type="range"
            min="500"
            max="20000"
            step="500"
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-56 accent-brand-600"
          />
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Sofa className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No furniture matches these filters</h3>
          <p className="text-xs text-slate-500 mt-1">Try widening your city or maximum price filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((item) => {
            const isSaved = savedIds.includes(String(item._id));
            return (
              <div
                key={item._id || item.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/furniture/${item._id || item.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/furniture/${item._id || item.id}`);
                  }
                }}
                aria-label={`View furniture listing ${item.title}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-brand-300 transition-all overflow-hidden flex flex-col cursor-pointer group focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <div className="relative aspect-[16/10] bg-slate-100">
                  <img
                    src={item.images?.[0]}
                    alt={item.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = '/images/accommodation/bedroom.jpg';
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow ${
                        item.listingType === 'Rent'
                          ? 'bg-emerald-600 text-white'
                          : item.listingType === 'New'
                          ? 'bg-brand-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {item.listingType === 'Rent' ? 'Monthly Rent' : item.listingType}
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 shadow">
                      {item.condition}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(item._id);
                    }}
                    className={`absolute top-3 right-3 p-2 rounded-full shadow ${
                      isSaved ? 'bg-red-500 text-white' : 'bg-white/90 text-slate-600 hover:text-red-500'
                    }`}
                    title="Save to favorites"
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
                  </button>

                  {item.status !== 'Available' && (
                    <span className="absolute bottom-3 left-3 bg-slate-900/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                      {item.status}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-bold text-brand-600 flex items-center gap-1">
                        <Tag className="w-3 h-3" /> {item.category}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {item.city}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm line-clamp-1">{item.title}</h3>
                    <p className="text-slate-500 text-[11px] line-clamp-2 mt-1">{item.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-lg font-extrabold text-slate-900">
                        ₹{(item.listingType === 'Rent' ? item.rentPerMonth || item.price : item.price)?.toLocaleString('en-IN')}
                        {item.listingType === 'Rent' && (
                          <span className="text-xs font-semibold text-emerald-700">/mo</span>
                        )}
                      </span>
                      {item.listingType === 'Rent' && item.securityDeposit ? (
                        <span className="block text-[10px] text-slate-500">
                          Deposit: ₹{item.securityDeposit.toLocaleString('en-IN')}
                        </span>
                      ) : item.originalPrice ? (
                        <span className="ml-1.5 text-[11px] line-through text-slate-400">
                          ₹{item.originalPrice?.toLocaleString('en-IN')}
                        </span>
                      ) : null}
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-600 group-hover:bg-brand-700 text-white font-bold transition-colors">
                      <span>View & Contact</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sell Furniture Modal */}
      {showSellModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-8 relative">
            <button
              onClick={() => setShowSellModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-extrabold text-slate-900 mb-1">Sell / List Furniture</h3>
            <p className="text-xs text-slate-500 mb-4">
              Moving out or upgrading? List your item for verified students nearby.
            </p>

            <form onSubmit={handleCreateListing} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Wooden Study Desk + Lamp"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={sellCategory}
                    onChange={(e) => setSellCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {FURNITURE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Listing Type</label>
                  <select
                    value={sellType}
                    onChange={(e) => setSellType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="Second-Hand">Second-Hand (Sell)</option>
                    <option value="New">New (Sell)</option>
                    <option value="Rent">Monthly Rental (Rent Out)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Condition</label>
                  <select
                    value={sellCondition}
                    onChange={(e) => setSellCondition(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="Like New">Like New</option>
                    <option value="Gently Used">Gently Used</option>
                    <option value="Fair">Fair</option>
                    <option value="Brand New">Brand New</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {sellType === 'Rent' ? 'Monthly Rent (₹/mo) *' : 'Selling Price (₹) *'}
                  </label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={sellType === 'Rent' ? '650' : '1800'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {sellType === 'Rent' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Refundable Deposit (₹, optional)</label>
                  <input
                    type="number"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    placeholder="1500"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City *</label>
                  <select
                    value={sellCity}
                    onChange={(e) => setSellCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {CITIES.filter((c) => c !== 'All Cities').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Locality / Campus *</label>
                  <input
                    type="text"
                    required
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="Crossing Republik"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows="3"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Condition details, age in months, self-pickup window..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Photo URLs (Comma-separated, optional)
                </label>
                <input
                  type="text"
                  value={imageUrlsText}
                  onChange={(e) => setImageUrlsText(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow"
              >
                {submitting ? 'Publishing...' : 'Publish Furniture Listing'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
