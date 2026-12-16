import React, { useState } from 'react';
import { X, ShieldCheck, Clock, Package, Thermometer, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function ProductDetailModal({ product, isOpen, onClose }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [selectedPackIdx, setSelectedPackIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !product) return null;

  const packs = product.packSizes?.length > 0
    ? product.packSizes
    : [{ label: product.unit || 'Standard', price: product.price }];
  const currentPack = packs[selectedPackIdx] || packs[0];

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await addToCart({
      productId: product._id || product.id,
      packLabel: currentPack.label,
      quantity,
      customNote: customNote.trim(),
    });
    setSubmitting(false);
    if (res.requireAuth) {
      onClose();
      navigate('/login');
      return;
    }
    if (res.success) {
      onClose();
    } else {
      alert(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-56 object-cover rounded-2xl border border-slate-200"
            />
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold border border-brand-200">
                {product.subCategory || product.category}
              </span>
              {product.dietaryType && product.dietaryType !== 'NA' && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  {product.dietaryType}
                </span>
              )}
              {product.vendor?.businessName && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                  {product.vendor.businessName}
                </span>
              )}
            </div>

            {product.comboItems?.length > 0 && (
              <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-800 block mb-1.5">Included Inside:</span>
                <ul className="space-y-1">
                  {product.comboItems.map((ci) => (
                    <li key={ci} className="flex items-center gap-1.5 text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{ci}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <form onSubmit={handleAdd} className="space-y-3.5 text-xs flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-lg font-extrabold text-slate-900 pr-6">{product.name}</h3>
              <p className="text-slate-600 leading-relaxed">{product.description}</p>

              {product.hygieneInfo?.preparationMethod && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 space-y-1.5 text-[11px] text-emerald-900">
                  <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                    <ShieldCheck className="w-4 h-4" />
                    Hygiene, Freshness & Storage Guide
                  </div>
                  <p>
                    <strong>Prep:</strong> {product.hygieneInfo.preparationMethod}
                  </p>
                  <p className="flex items-start gap-1">
                    <Package className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{product.hygieneInfo.packagingType}</span>
                  </p>
                  <p className="flex items-start gap-1">
                    <Clock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{product.hygieneInfo.freshnessWindow}</span>
                  </p>
                  <p className="flex items-start gap-1">
                    <Thermometer className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{product.hygieneInfo.storageInstruction}</span>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Package Size</label>
                  <select
                    value={selectedPackIdx}
                    onChange={(e) => setSelectedPackIdx(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    {packs.map((p, idx) => (
                      <option key={`${p.label || 'pack'}-${idx}`} value={idx}>
                        {p.label || product.unit || 'Standard'} (₹{p.price})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {product.customizable && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Custom Combo / Prep Preference (Optional)
                  </label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Swap papaya for extra pomegranate / extra spicy"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                <span className="text-xl font-extrabold text-brand-700">
                  ₹{(currentPack.price * quantity).toLocaleString('en-IN')}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2 shadow-md"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{submitting ? 'Adding...' : 'Add to Cart'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
