import React, { useState, useEffect } from 'react';
import { Sparkles, ShieldCheck, Clock, Thermometer, Package, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import ServiceOrdersPanel from '../components/ServiceOrdersPanel';

export default function PreCutProduce() {
  const [subTab, setSubTab] = useState('pre-cut');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectProduct, setInspectProduct] = useState(null);

  useEffect(() => {
    const loadPreCut = async () => {
      try {
        setLoading(true);
        const res = await api.get('/products', { params: { category: subTab, isPreCut: 'true' } });
        setProducts(Array.isArray(res.data) ? res.data : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    loadPreCut();
  }, [subTab]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Save 45 Mins Every Day • Zero Prep
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready-to-Eat Pre-Cut Fruits & Ready-to-Cook Veggies
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-2xl">
              Washed in RO & ozone water, peeled, uniformly diced, and sealed fresh right before dispatch for busy college students and working pros.
            </p>
          </div>

          <div className="flex gap-2 bg-white/15 p-1.5 rounded-2xl text-xs font-bold flex-shrink-0">
            {[
              { id: 'pre-cut', label: 'All Pre-Cut' },
              { id: 'pre-cut-fruits', label: 'Pre-Cut Fruits' },
              { id: 'pre-cut-vegetables', label: 'Pre-Cut Veggies' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`px-3.5 py-2 rounded-xl transition-all ${
                  subTab === t.id ? 'bg-white text-emerald-900 shadow' : 'text-white hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Food Hygiene, Freshness & Packaging Promises */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-xs">
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-300 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="block">3-Stage Ozone & RO Wash</strong>
              <span className="text-emerald-100 text-[11px]">Sanitized food-grade prep surfaces</span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3 flex items-start gap-2.5">
            <Package className="w-4 h-4 text-emerald-300 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="block">BPA-Free Tamper Seal</strong>
              <span className="text-emerald-100 text-[11px]">Breathable leak-proof fresh packs</span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-emerald-300 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="block">Cut-to-Order Dispatch</strong>
              <span className="text-emerald-100 text-[11px]">Chopped under 2 hrs before delivery</span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3 flex items-start gap-2.5">
            <Thermometer className="w-4 h-4 text-emerald-300 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="block">Chilled 2°C – 5°C Chain</strong>
              <span className="text-emerald-100 text-[11px]">Keep refrigerated up to 24-48 hrs</span>
            </div>
          </div>
        </div>
      </div>

      <ServiceOrdersPanel title="My Pre-Cut Produce Orders & Delivery Status" />

      {/* Product Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-2">
          <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No pre-cut items available right now</h3>
          <p className="text-xs text-slate-500">Check back shortly or switch category tabs above.</p>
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

      <div className="bg-slate-900 text-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>
            Want a custom fruit bowl or vegetable mix? Click <strong>Details</strong> on any customizable pack to leave your prep note!
          </span>
        </div>
      </div>

      <ProductDetailModal
        product={inspectProduct}
        isOpen={!!inspectProduct}
        onClose={() => setInspectProduct(null)}
      />
    </div>
  );
}
