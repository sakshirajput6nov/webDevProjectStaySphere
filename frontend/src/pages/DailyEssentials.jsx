import React, { useState, useEffect } from 'react';
import { Milk, Apple, Carrot, Search, Sparkles, ShoppingBasket, BookOpen, Home as HomeIcon, Droplets } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import ServiceOrdersPanel from '../components/ServiceOrdersPanel';

const TABS = [
  { id: 'daily-essentials', label: 'All Essentials', icon: Sparkles },
  { id: 'dairy', label: 'Dairy', icon: Milk },
  { id: 'groceries', label: 'Groceries', icon: ShoppingBasket },
  { id: 'fruits', label: 'Fruits', icon: Apple },
  { id: 'vegetables', label: 'Vegetables', icon: Carrot },
  { id: 'toiletries', label: 'Toiletries', icon: Droplets },
  { id: 'stationery', label: 'Stationery', icon: BookOpen },
  { id: 'household', label: 'Household', icon: HomeIcon },
];

export default function DailyEssentials() {
  const [activeCat, setActiveCat] = useState('daily-essentials');
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectProduct, setInspectProduct] = useState(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const params = { category: activeCat };
        if (searchTerm.trim()) params.q = searchTerm.trim();
        const res = await api.get('/products', { params });
        setProducts(Array.isArray(res.data) ? res.data : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [activeCat, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-600 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
            <Milk className="w-3.5 h-3.5" /> Groceries, Dairy, Toiletries, Stationery & Household
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Daily Essentials Delivered Fresh
          </h1>
          <p className="text-xs sm:text-sm text-brand-100 mt-1 max-w-2xl">
            Milk, curd, groceries, toiletries, exam stationery, and dorm room utilities — delivered cleanly to your PG or flat.
          </p>
        </div>

        <Link
          to="/pre-cut"
          className="px-4 py-2.5 rounded-xl bg-white text-emerald-700 font-bold text-xs shadow-md hover:bg-emerald-50 flex-shrink-0"
        >
          Short on time? Explore Pre-Cut →
        </Link>
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveCat(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                  activeCat === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search milk, atta, notebooks, kettle..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <ServiceOrdersPanel title="My Daily Essentials Order History & Status" />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
          <ShoppingBasket className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No items found in this category</h3>
          <p className="text-xs text-slate-500">Try clearing your search or checking all daily essentials.</p>
          <button
            type="button"
            onClick={() => {
              setActiveCat('daily-essentials');
              setSearchTerm('');
            }}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
          >
            Show All Essentials
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((prod) => (
            <ProductCard
              key={prod._id || prod.id}
              product={prod}
              onInspect={setInspectProduct}
            />
          ))}
        </div>
      )}

      <ProductDetailModal
        product={inspectProduct}
        isOpen={!!inspectProduct}
        onClose={() => setInspectProduct(null)}
      />
    </div>
  );
}
