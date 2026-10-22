import React from 'react';
export default function CategoryBar({ activeCategory, onSelectCategory }) {
  const categories = ['All', 'Girls Only', 'Boys Only', 'Single Room', 'Meals Included', 'Near Metro'];
  return (
    <div className="bg-white border-b border-slate-200 py-3 px-4 overflow-x-auto flex gap-2 justify-center">
      {categories.map((c) => (
        <button
          key={c}
          onClick={() => onSelectCategory(c)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
            activeCategory === c ? 'bg-brand-600 text-white border-brand-600' : 'bg-slate-100 text-slate-700'
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
