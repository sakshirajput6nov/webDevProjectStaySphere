import React from 'react';
import { Search, MapPin, Users } from 'lucide-react';

export default function HeroSearch({ city, setCity, query, setQuery, onSearch }) {
  return (
    <section className="bg-gradient-to-b from-brand-50/60 to-white py-12 px-4 border-b border-slate-200">
      <div className="max-w-4xl mx-auto text-center space-y-4">
        <h1 className="text-4xl font-extrabold text-slate-900">
          Find Verified Student PGs Near Campus
        </h1>
        <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-200 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by college, landmark, or PG..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 p-2 text-sm border rounded-xl"
          />
          <button onClick={onSearch} className="px-6 py-2 bg-brand-600 text-white rounded-xl text-sm font-bold">
            Search
          </button>
        </div>
      </div>
    </section>
  );
}
