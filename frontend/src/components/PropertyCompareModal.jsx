import React from 'react';
import { X, CheckCircle2, XCircle, Compass, Star, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PropertyCompareModal({ properties, isOpen, onClose, onRemove }) {
  if (!isOpen || !properties || properties.length === 0) return null;

  const getVacantBeds = (prop) =>
    prop.rooms?.reduce(
      (acc, r) => acc + (r.beds?.filter((b) => !b.isOccupied).length || 0),
      0
    ) || 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">Compare Accommodations</h3>
            <p className="text-xs text-slate-500">
              Side-by-side comparison of rent, deposit, vacant beds, and facilities.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4 text-slate-500 font-bold uppercase w-36">Feature</th>
                {properties.map((prop) => (
                  <th key={prop._id || prop.id} className="py-3 px-3 min-w-[190px] align-top">
                    <div className="relative rounded-xl overflow-hidden aspect-[16/9] mb-2 bg-slate-100">
                      <img
                        src={prop.images?.[0]}
                        alt={prop.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => onRemove(prop._id || prop.id)}
                        className="absolute top-1.5 right-1.5 bg-white/90 text-slate-700 hover:text-red-600 rounded-full p-1 shadow"
                        title="Remove from compare"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-bold text-slate-900 text-sm block">{prop.title}</span>
                    <span className="text-[11px] font-normal text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" /> {prop.address?.city}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Type / Rule</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3 font-bold text-slate-800">
                    {p.propertyType} • {p.genderPreference}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Monthly Rent</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3 font-extrabold text-brand-600">
                    ₹{(p.pricing?.startingPrice || 0).toLocaleString('en-IN')}/mo
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Security Deposit</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3 font-semibold text-slate-800">
                    ₹{(p.pricing?.securityDeposit || 0).toLocaleString('en-IN')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Vacant Beds</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3 font-bold text-emerald-700">
                    {getVacantBeds(p)} beds available
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">360° Virtual Tour</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3">
                    {p.virtualTour?.panoramaUrl ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <Compass className="w-3.5 h-3.5" /> Available
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <XCircle className="w-3.5 h-3.5" /> Photos Only
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Food Included</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3">
                    {p.foodIncluded ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                      </span>
                    ) : (
                      <span className="text-slate-500">Optional / Self</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Rating</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {p.rating || 4.8}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">Action</td>
                {properties.map((p) => (
                  <td key={p._id || p.id} className="py-3 px-3">
                    <Link
                      to={`/properties/${p._id || p.id}`}
                      onClick={onClose}
                      className="inline-block px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs"
                    >
                      View Details
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
