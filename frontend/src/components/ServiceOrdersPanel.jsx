import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Repeat, ChevronDown, ChevronUp, Clock, ExternalLink } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/currency';

export default function ServiceOrdersPanel({ showSubscriptions = false, title = 'My Orders & Delivery Status' }) {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    setLoading(true);
    const requests = [api.get('/orders/my-orders').catch(() => ({ data: [] }))];
    if (showSubscriptions) {
      requests.push(api.get('/subscriptions/my-subscriptions').catch(() => ({ data: [] })));
    }
    Promise.all(requests)
      .then(([ordRes, subRes]) => {
        setOrders(Array.isArray(ordRes.data) ? ordRes.data : []);
        if (subRes) {
          setSubscriptions(Array.isArray(subRes.data) ? subRes.data : []);
        }
      })
      .finally(() => setLoading(false));
  }, [isOpen, isAuthenticated, showSubscriptions]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
      >
        <span className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-brand-600" />
          <span>{title}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-brand-600">
          <span>{isOpen ? 'Hide' : 'View Status'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 p-5 space-y-4 text-xs bg-slate-50/50">
          {!isAuthenticated ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-slate-600">Sign in with your StaySphere account to track orders and subscriptions.</p>
              <Link to="/login" className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold">
                Sign In
              </Link>
            </div>
          ) : loading ? (
            <div className="h-16 rounded-xl bg-slate-200 animate-pulse" />
          ) : (
            <>
              {showSubscriptions && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5 text-brand-600" />
                    Active Meal Subscriptions ({subscriptions.length})
                  </h4>
                  {subscriptions.length === 0 ? (
                    <p className="text-slate-500">No active meal subscriptions yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {subscriptions.slice(0, 4).map((sub) => (
                        <div key={sub._id} className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                              {sub.subscriptionReference}
                            </span>
                            <p className="font-bold text-slate-900 mt-1">{sub.serviceName}</p>
                            <p className="text-slate-500 text-[11px]">
                              {sub.planName} • {formatINR(sub.pricePerCycle)}/{sub.frequency}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                            {sub.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-600" />
                    Recent Orders ({orders.length})
                  </h4>
                  <Link to="/dashboard" className="text-brand-600 font-bold inline-flex items-center gap-1 hover:underline">
                    <span>Manage in Dashboard</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                {orders.length === 0 ? (
                  <p className="text-slate-500">No orders placed yet. Add items to your cart to place an order.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {orders.slice(0, 4).map((ord) => (
                      <div key={ord._id} className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                            {ord.orderReference}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                            {ord.status}
                          </span>
                        </div>
                        <p className="text-slate-600 truncate">
                          {ord.items?.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                        </p>
                        <div className="flex items-center justify-between text-slate-500 pt-1 border-t border-slate-100">
                          <span>{ord.deliverySlot}</span>
                          <span className="font-extrabold text-slate-900">{formatINR(ord.totalAmount || 0)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
