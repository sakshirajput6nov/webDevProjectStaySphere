import React from 'react';

export function BarChartCard({ title, subtitle, data = [], colorClass = 'bg-brand-600' }) {
  const maxVal = Math.max(1, ...data.map((d) => d.value || 0));

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No analytics available yet.</p>
      ) : (
        <div className="space-y-2.5">
          {data.map((item) => {
            const pct = Math.max(6, Math.round(((item.value || 0) / maxVal) * 100));
            return (
              <div key={item.label} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-slate-700">
                  <span className="truncate">{item.label}</span>
                  <span className="font-bold text-slate-900">{item.displayValue ?? item.value}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.colorClass || colorClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TrendColumnsCard({ title, subtitle, data = [], accent = '#4f46e5' }) {
  const maxVal = Math.max(1, ...data.map((d) => d.value || 0));

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No monthly trend data yet.</p>
      ) : (
        <div className="h-44 flex items-end justify-between gap-2 pt-4 px-1">
          {data.map((point) => {
            const hPct = Math.max(12, Math.round(((point.value || 0) / maxVal) * 100));
            return (
              <div key={point.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                <span className="text-[10px] font-bold text-slate-600 opacity-85 group-hover:text-brand-700">
                  {point.displayValue ?? point.value}
                </span>
                <div className="w-full max-w-[34px] bg-slate-100 rounded-t-lg h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-t-lg transition-all duration-500"
                    style={{ height: `${hPct}%`, backgroundColor: point.color || accent }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-500 truncate max-w-full">
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
