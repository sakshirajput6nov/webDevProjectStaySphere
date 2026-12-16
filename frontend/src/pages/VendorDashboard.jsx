import React, { useState, useEffect } from 'react';
import { Store, Package, ShoppingBag, Repeat, Plus, Trash2, X, CheckCircle2, KeyRound } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from '../components/ChangePasswordModal';

export default function VendorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('dairy');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('pack');
  const [dietaryType, setDietaryType] = useState('Veg');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadVendorData = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, sRes] = await Promise.all([
        api.get('/products/vendor/my-products').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/subscriptions').catch(() => ({ data: [] })),
      ]);
      setProducts(Array.isArray(pRes.data) ? pRes.data : []);
      setOrders(Array.isArray(oRes.data) ? oRes.data : []);
      setSubscriptions(Array.isArray(sRes.data) ? sRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVendorData();
  }, [user]);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/products', {
        name,
        category,
        price: Number(price),
        unit,
        dietaryType,
        description,
        image:
          image.trim() ||
          'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80',
        city: user?.serviceCity || 'All Cities',
      });
      if (res.data?.product) {
        setProducts((prev) => [res.data.product, ...prev]);
        setShowAddProduct(false);
        setName('');
        setPrice('');
        setDescription('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating product.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleProductAvailability = async (prod) => {
    try {
      const res = await api.put(`/products/${prod._id}`, {
        isAvailable: !prod.isAvailable,
      });
      if (res.data?.product) {
        setProducts((prev) => prev.map((p) => (p._id === prod._id ? res.data.product : p)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating availability.');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Remove this product from marketplace?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting product.');
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status });
      if (res.data?.order) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.order : o)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update order status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">Vendor & Service Partner Portal</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500 text-white">
              {user?.vendorType || 'partner'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {user?.businessName || user?.name} • Manage tiffins, daily essentials, pre-cut produce & incoming orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 flex items-center gap-2"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change Password</span>
          </button>
          <button
            onClick={() => setShowAddProduct(true)}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product / Service</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase block mb-1">Active Catalog</span>
          <span className="text-2xl font-extrabold text-slate-900">{products.length}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase block mb-1">Incoming Orders</span>
          <span className="text-2xl font-extrabold text-brand-600">{orders.length}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase block mb-1">Active Subscriptions</span>
          <span className="text-2xl font-extrabold text-emerald-600">
            {subscriptions.filter((s) => s.status === 'Active').length}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'products', label: `Catalog (${products.length})`, icon: Package },
          { id: 'orders', label: `Incoming Orders (${orders.length})`, icon: ShoppingBag },
          { id: 'subscriptions', label: `Subscriptions (${subscriptions.length})`, icon: Repeat },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Products */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-3 text-center text-xs text-slate-500 py-8">Loading catalog...</div>
          ) : products.length === 0 ? (
            <div className="col-span-3 bg-white rounded-2xl p-10 text-center border border-slate-200 text-xs text-slate-500">
              No products added yet. Click "Add Product / Service" above to list items.
            </div>
          ) : (
            products.map((prod) => (
              <div key={prod._id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between gap-3 text-xs">
                <div className="flex gap-3">
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div>
                    <span className="text-[10px] font-bold uppercase text-brand-600">{prod.category}</span>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{prod.name}</h4>
                    <span className="font-extrabold text-slate-900 block mt-1">
                      ₹{prod.price}/{prod.unit}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => toggleProductAvailability(prod)}
                    className={`px-3 py-1 rounded-lg font-bold border ${
                      prod.isAvailable
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {prod.isAvailable ? 'In Stock (Toggle)' : 'Paused (Toggle)'}
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(prod._id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-xs text-slate-500">
              No incoming orders yet.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                      {ord.orderReference}
                    </span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {ord.status}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900">
                    {ord.customerName} ({ord.customerPhone}) — ₹{ord.totalAmount}
                  </p>
                  <p className="text-slate-500">
                    {ord.deliveryAddress?.line1}, {ord.deliveryAddress?.city} • {ord.deliverySlot}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={ord.status}
                    onChange={(e) => handleOrderStatus(ord._id, e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  >
                    {['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Subscriptions */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          {subscriptions.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-xs text-slate-500">
              No active recurring subscriptions yet.
            </div>
          ) : (
            subscriptions.map((sub) => (
              <div key={sub._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-brand-700">{sub.subscriptionReference}</span>
                  <h4 className="font-bold text-sm text-slate-900">{sub.serviceName}</h4>
                  <p className="text-slate-500">
                    {sub.planName} • {sub.deliverySlot} • {sub.deliveryAddress?.line1}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700">
                  {sub.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setShowAddProduct(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Store className="w-5 h-5 text-brand-600" /> Add Marketplace Product
            </h3>

            <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product / Meal Name *"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300"
                >
                  <option value="tiffin">Tiffin Service</option>
                  <option value="dairy">Dairy Product</option>
                  <option value="groceries">Groceries</option>
                  <option value="fruits">Fresh Fruits</option>
                  <option value="vegetables">Fresh Vegetables</option>
                  <option value="toiletries">Toiletries</option>
                  <option value="stationery">Stationery</option>
                  <option value="household">Household Essentials</option>
                  <option value="pre-cut-fruits">Pre-Cut Fruits</option>
                  <option value="pre-cut-vegetables">Pre-Cut Vegetables</option>
                </select>
                <select
                  value={dietaryType}
                  onChange={(e) => setDietaryType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300"
                >
                  <option value="Veg">Veg</option>
                  <option value="Non-Veg">Non-Veg</option>
                  <option value="Vegan">Vegan</option>
                  <option value="NA">Not Applicable</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price (₹) *"
                  className="px-3 py-2 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Unit (e.g. 500g)"
                  className="px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <textarea
                rows="3"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Product description *"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Image URL (Optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold"
              >
                {submitting ? 'Saving...' : 'Publish Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
}
