import React, { useState } from 'react';
import { ShoppingBag, Star, Sparkles, ShieldCheck, Repeat, Check, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product, onInspect, onSubscribe }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [selectedPackIdx, setSelectedPackIdx] = useState(0);
  const [deliveryFrequency, setDeliveryFrequency] = useState('once');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const packs = product.packSizes?.length > 0
    ? product.packSizes
    : [{ label: product.unit || 'Standard', price: product.price }];

  const currentPack = packs[selectedPackIdx] || packs[0];

  const handleAdd = async () => {
    const res = await addToCart({
      productId: product._id || product.id,
      packLabel: currentPack.label,
      quantity: 1,
      deliveryFrequency,
    });
    if (res.requireAuth) {
      navigate('/login');
      return;
    }
    if (res.success) {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1600);
    } else {
      alert(res.message);
    }
  };

  const getDietBadge = () => {
    if (product.dietaryType === 'Non-Veg') return 'bg-red-50 text-red-700 border-red-200';
    if (product.dietaryType === 'Vegan') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-green-50 text-green-700 border-green-200';
  };

  const stockLabel = !product.isAvailable || product.stockQuantity === 0
    ? 'Out of Stock'
    : product.stockQuantity <= 15
    ? `Only ${product.stockQuantity} left`
    : 'In Stock';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onInspect && onInspect(product)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && onInspect) {
          e.preventDefault();
          onInspect(product);
        }
      }}
      aria-label={`View details for ${product.name}`}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-brand-300 transition-all duration-300 overflow-hidden flex flex-col cursor-pointer group focus:outline-none focus:ring-2 focus:ring-brand-500"
    >
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80';
          }}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isPreCut && (
            <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              PRE-CUT READY
            </span>
          )}
          {product.dietaryType && product.dietaryType !== 'NA' && (
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm ${getDietBadge()}`}>
              {product.dietaryType}
            </span>
          )}
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm ${
              !product.isAvailable || product.stockQuantity === 0
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-white/95 text-emerald-700 border-emerald-200'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInspect && onInspect(product);
          }}
          className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-slate-800 text-[11px] font-bold px-2.5 py-1.5 rounded-xl shadow flex items-center gap-1"
        >
          <Eye className="w-3.5 h-3.5 text-brand-600" />
          Details
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-brand-600 truncate">
              {product.subCategory || product.category}
            </span>
            {product.rating > 0 ? (
              <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                {product.rating}
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-slate-400">New</span>
            )}
          </div>

          <h3 className="font-bold text-slate-900 text-sm line-clamp-1 mb-1">{product.name}</h3>
          <p className="text-slate-500 text-[11px] line-clamp-2 leading-relaxed">{product.description}</p>

          {(product.vendor?.businessName || product.mealTypes?.length > 0 || product.deliverySlots?.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-600">
              {product.vendor?.businessName && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold truncate max-w-full">
                  By {product.vendor.businessName}
                </span>
              )}
              {product.mealTypes?.length > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                  {product.mealTypes.join(' • ')}
                </span>
              )}
              {product.deliverySlots?.[0] && (
                <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-medium truncate max-w-full">
                  {product.deliverySlots[0]}
                </span>
              )}
            </div>
          )}

          {product.hygieneInfo?.freshnessWindow && (
            <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{product.hygieneInfo.freshnessWindow}</span>
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Pack / Plan Size
            </label>
            <select
              value={selectedPackIdx}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setSelectedPackIdx(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {packs.map((pack, idx) => (
                <option key={`${pack.label || 'pack'}-${idx}`} value={idx}>
                  {pack.label || product.unit || 'Standard'} — ₹{pack.price}
                </option>
              ))}
            </select>
          </div>

          {product.category === 'dairy' && (
            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span>Delivery:</span>
              <select
                value={deliveryFrequency}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setDeliveryFrequency(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-semibold"
              >
                <option value="once">One-Time</option>
                <option value="daily">Daily Morning</option>
                <option value="alternate-days">Alternate Days</option>
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div>
              <span className="text-lg font-extrabold text-slate-900">₹{currentPack.price}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {onSubscribe && product.subscriptionPlans?.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSubscribe(product);
                  }}
                  className="px-2.5 py-2 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 font-bold flex items-center gap-1"
                  title="Subscribe Daily/Monthly"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>Plan</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdd();
                }}
                disabled={!product.isAvailable}
                className={`px-3.5 py-2 rounded-xl font-bold text-white shadow-sm flex items-center gap-1.5 transition-all ${
                  addedFeedback
                    ? 'bg-emerald-600'
                    : 'bg-brand-600 hover:bg-brand-700 disabled:opacity-50'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Added</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
