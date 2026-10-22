import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HeroSearch from './components/HeroSearch';
import CategoryBar from './components/CategoryBar';
import PropertyCard from './components/PropertyCard';
import { MOCK_PROPERTIES } from './data/mockProperties';

export default function App() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = MOCK_PROPERTIES.filter((p) => {
    if (activeCategory === 'Girls Only' && p.genderPreference !== 'Girls') return false;
    if (activeCategory === 'Boys Only' && p.genderPreference !== 'Boys') return false;
    if (activeCategory === 'Meals Included' && !p.foodIncluded) return false;
    if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar />
      <HeroSearch query={query} setQuery={setQuery} onSearch={() => {}} />
      <CategoryBar activeCategory={activeCategory} onSelectCategory={setActiveCategory} />
      <main className="max-w-7xl mx-auto px-4 py-8 flex-1">
        <h2 className="text-xl font-bold mb-4">Available Accommodations ({filtered.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
