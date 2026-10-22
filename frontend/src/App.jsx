import React from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar />
      <main className="flex-1 p-8 text-center">
        <h1 className="text-2xl font-bold">StaySphere Shell Assembled</h1>
      </main>
      <Footer />
    </div>
  );
}
