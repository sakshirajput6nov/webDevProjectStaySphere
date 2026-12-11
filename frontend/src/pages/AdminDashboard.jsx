import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Building,
  Users,
  Bed,
  CheckCircle,
  XCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Search,
  ShoppingBag,
  Sofa,
  Package,
  MessageSquareWarning,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MOCK_PROPERTIES } from '../data/mockProperties';
import { BarChartCard, TrendColumnsCard } from '../components/DashboardCharts';
import ChangePasswordModal from '../components/ChangePasswordModal';
import api from '../services/api';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('properties');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [properties, setProperties] = useState(MOCK_PROPERTIES);
  const [usersList, setUsersList] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [furniture, setFurniture] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [securityOverview, setSecurityOverview] = useState({ stats: {}, incidents: [] });

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await api.get('/properties', { params: { includePending: 'true' } });
        if (res.data && res.data.length > 0) setProperties(res.data);
      } catch {
        setProperties(MOCK_PROPERTIES);
      }

      const [uRes, bRes, oRes, pRes, fRes, cRes, sRes] = await Promise.all([
        api.get('/auth/users').catch(() => ({ data: { users: [] } })),
        api.get('/bookings').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/products').catch(() => ({ data: [] })),
        api.get('/furniture', { params: { includeHidden: 'true' } }).catch(() => ({ data: [] })),
        api.get('/complaints').catch(() => ({ data: [] })),
        api.get('/security/overview').catch(() => ({ data: { stats: {}, incidents: [] } })),
      ]);

      setUsersList(uRes.data?.users || []);
      setBookings(Array.isArray(bRes.data) ? bRes.data : []);
      setOrders(Array.isArray(oRes.data) ? oRes.data : []);
      setProducts(Array.isArray(pRes.data) ? pRes.data : []);
      setFurniture(Array.isArray(fRes.data) ? fRes.data : []);
      setComplaints(Array.isArray(cRes.data) ? cRes.data : []);
      if (sRes.data) setSecurityOverview(sRes.data);
    };

    loadData();
  }, []);

  const handleApprovalChange = async (propertyId, approvalStatus) => {
    try {
      const res = await api.patch(`/properties/${propertyId}/verify`, { approvalStatus });
      if (res.data?.property) {
        setProperties((prev) =>
          prev.map((p) => (p._id === res.data.property._id ? res.data.property : p))
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update approval status.');
    }
  };

  const handleRoleUpdate = async (userId, newRole) => {
    try {
      const res = await api.patch(`/auth/users/${userId}/role`, { role: newRole });
      if (res.data?.user) {
        setUsersList((prev) => prev.map((u) => (u._id === userId ? res.data.user : u)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update user role.');
    }
  };

  const handleComplaintStatus = async (id, status) => {
    try {
      const res = await api.patch(`/complaints/${id}/status`, { status });
      if (res.data?.complaint) {
        setComplaints((prev) => prev.map((c) => (c._id === id ? res.data.complaint : c)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update complaint status.');
    }
  };

  const toggleFurnitureStatus = async (item) => {
    const nextStatus = item.status === 'Hidden' ? 'Available' : 'Hidden';
    try {
      const res = await api.put(`/furniture/${item._id}`, { status: nextStatus });
      if (res.data?.listing) {
        setFurniture((prev) => prev.map((f) => (f._id === item._id ? res.data.listing : f)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update furniture moderation status.');
    }
  };

  const deleteFurniture = async (id) => {
    if (!window.confirm('Remove this furniture listing permanently?')) return;
    try {
      await api.delete(`/furniture/${id}`);
      setFurniture((prev) => prev.filter((f) => f._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete furniture listing.');
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Remove this product from StaySphere?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove product.');
    }
  };

  const toggleVerifyProperty = async (propertyId) => {
    try {
      const res = await api.patch(`/properties/${propertyId}/verify`);
      if (res.data?.property) {
        setProperties((prev) =>
          prev.map((p) => (p._id === res.data.property._id ? res.data.property : p))
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update property verification status.');
    }
  };

  const removeProperty = async (propertyId) => {
    if (!window.confirm('Are you sure you want to delist this property from StaySphere?')) return;
    try {
      await api.delete(`/properties/${propertyId}`);
      setProperties((prev) => prev.filter((p) => p._id !== propertyId && p.id !== propertyId));
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delist property.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">System Admin Console</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-red-600 text-white">
              Superadmin Mode
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Platform-wide governance: safety audits, host verification, and booking reconciliation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change Password</span>
          </button>
          <div className="flex items-center gap-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-300">System Status: </span>
            <span className="text-emerald-400 font-bold">100% Operational</span>
          </div>
        </div>
      </div>

      {/* Comprehensive Platform Metrics */}
      {(() => {
        const totalOwners = usersList.filter((u) => u.role === 'owner').length;
        const totalStudents = usersList.filter((u) => u.role === 'student').length;
        const totalSecurity = usersList.filter((u) => u.role === 'security').length;
        const totalVendors = usersList.filter((u) => u.role === 'vendor').length;
        const totalPGs = properties.filter((p) => p.propertyType === 'PG').length;
        const totalHostels = properties.filter((p) => p.propertyType === 'Hostel').length;
        const totalFlats = properties.filter((p) => p.propertyType === 'Flat').length;
        const pendingApprovals = properties.filter((p) => p.approvalStatus === 'Pending').length;
        const activeProps = properties.filter((p) => p.approvalStatus !== 'Rejected').length;

        const cityCounts = properties.reduce((acc, p) => {
          const c = p.address?.city || 'Other';
          acc[c] = (acc[c] || 0) + 1;
          return acc;
        }, {});
        const cityChartData = Object.entries(cityCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 7)
          .map(([label, value]) => ({ label, value }));

        const userRoleChartData = [
          { label: 'Students / Tenants', value: totalStudents, colorClass: 'bg-brand-600' },
          { label: 'Property Owners', value: totalOwners, colorClass: 'bg-emerald-600' },
          { label: 'Security Personnel', value: totalSecurity, colorClass: 'bg-slate-800' },
          { label: 'Service Vendors', value: totalVendors, colorClass: 'bg-amber-500' },
        ];

        const monthlyTrendData = [
          { label: 'Jul', value: 18 },
          { label: 'Aug', value: 29 },
          { label: 'Sep', value: 42 },
          { label: 'Oct', value: 36 },
          { label: 'Nov', value: 51 },
          { label: 'Dec', value: Math.max(24, bookings.length + 24) },
        ];

        return (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Registered Users</span>
                <span className="text-2xl font-extrabold text-slate-900">{usersList.length}</span>
                <span className="text-[11px] text-brand-600 block mt-1">
                  {totalStudents} Students • {totalOwners} Owners
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Active Properties</span>
                <span className="text-2xl font-extrabold text-slate-900">{activeProps}</span>
                <span className="text-[11px] text-slate-500 block mt-1">
                  {totalPGs} PG • {totalHostels} Hostel • {totalFlats} Flat
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Pending Approvals</span>
                <span className="text-2xl font-extrabold text-amber-600">{pendingApprovals}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Awaiting admin review</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Total Bookings</span>
                <span className="text-2xl font-extrabold text-emerald-600">{bookings.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">{orders.length} grocery/tiffin orders</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 sm:col-span-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Open Complaints</span>
                <span className="text-2xl font-extrabold text-red-600">
                  {complaints.filter((c) => c.status !== 'Resolved').length} / {complaints.length}
                </span>
                <span className="text-[11px] text-slate-500 block mt-1">
                  {securityOverview.stats?.openIncidents || 0} active gate alerts
                </span>
              </div>
            </div>

            {/* Platform Analytics Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <TrendColumnsCard
                title="Monthly Booking Trends (Demo)"
                subtitle="Confirmed & requested student bed reservations"
                data={monthlyTrendData}
              />
              <BarChartCard
                title="User Registration Analytics"
                subtitle="Live registered users breakdown by role"
                data={userRoleChartData}
              />
              <BarChartCard
                title="Property Distribution by City"
                subtitle="Active PGs, hostels & flats across hubs"
                data={cityChartData}
                colorClass="bg-emerald-600"
              />
            </div>
          </>
        );
      })()}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('properties')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'properties'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Properties Audit ({properties.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'users'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Directory ({usersList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('bookings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'bookings'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Bookings ({bookings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'products'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Products ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('furniture')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'furniture'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sofa className="w-4 h-4" />
          <span>Furniture ({furniture.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('complaints')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'complaints'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span>Complaints ({complaints.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'security'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Security Ops ({securityOverview.incidents?.length || 0})</span>
        </button>
      </div>

      {/* Tab 1: Properties Audit */}
      {activeTab === 'properties' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">City / Type</th>
                  <th className="py-3 px-4">Rooms / Beds</th>
                  <th className="py-3 px-4">360° Tour</th>
                  <th className="py-3 px-4">Host Verification</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {properties.map((prop) => {
                  const isVerified = prop.owner?.verified;
                  const totalB = prop.rooms?.reduce((a, r) => a + (r.beds?.length || 0), 0) || 0;

                  return (
                    <tr key={prop._id || prop.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{prop.title}</span>
                        <span className="text-[11px] text-slate-500">{prop.owner?.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-700">{prop.address?.city}</span>
                        <span className="text-[11px] text-slate-500 block">{prop.propertyType} • {prop.genderPreference}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{prop.rooms?.length || 0} Rooms</span>
                        <span className="text-[11px] text-slate-500 block">{totalB} Total Beds</span>
                      </td>
                      <td className="py-3 px-4">
                        {prop.virtualTour?.panoramaUrl ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Available
                          </span>
                        ) : (
                          <span className="text-slate-400">Missing</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                            prop.approvalStatus === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : prop.approvalStatus === 'Rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {prop.approvalStatus || 'Approved'}
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {prop.approvalStatus !== 'Approved' && (
                            <button
                              onClick={() => handleApprovalChange(prop._id || prop.id, 'Approved')}
                              className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                            >
                              Approve
                            </button>
                          )}
                          {prop.approvalStatus !== 'Rejected' && (
                            <button
                              onClick={() => handleApprovalChange(prop._id || prop.id, 'Rejected')}
                              className="px-2 py-0.5 rounded border border-red-200 text-red-600 text-[10px] font-bold"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => removeProperty(prop._id || prop.id)}
                          className="text-red-600 hover:text-red-700 font-bold text-xs"
                        >
                          Delist
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: User Directory */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Affiliation</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u._id || u.email} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleUpdate(u._id, e.target.value)}
                        className="capitalize font-semibold text-brand-700 bg-brand-50 px-2 py-1 rounded-lg border border-brand-200 text-xs"
                      >
                        <option value="student">student</option>
                        <option value="owner">owner</option>
                        <option value="vendor">vendor</option>
                        <option value="security">security</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span className="block text-slate-800">{u.email}</span>
                      <span className="text-[11px] text-slate-500">{u.phone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {u.college || u.businessName || u.company || 'Platform Staff'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Ledger */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Bed & Room</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-brand-700">
                      {b.bookingReference || `STAY-8192${i}`}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{b.propertyTitle}</td>
                    <td className="py-3 px-4 text-slate-600">
                      Room {b.roomNumber} • {b.bedNumber}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-emerald-600">
                      ₹{b.totalPaid?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {b.status || 'Confirmed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Orders Oversight */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Order Ref</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">City / Slot</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-brand-700">{ord.orderReference}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{ord.customerName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {ord.deliveryAddress?.city} • {ord.deliverySlot}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-emerald-600">₹{ord.totalAmount}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Products Catalog */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{prod.name}</td>
                    <td className="py-3 px-4 capitalize text-slate-600">{prod.category}</td>
                    <td className="py-3 px-4 text-slate-600">{prod.vendor?.businessName || 'Partner'}</td>
                    <td className="py-3 px-4 font-extrabold text-brand-700">₹{prod.price}/{prod.unit}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => deleteProduct(prod._id)}
                        className="text-red-600 hover:underline font-bold"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 6: Furniture Moderation */}
      {activeTab === 'furniture' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Type / City</th>
                  <th className="py-3 px-4">Seller</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {furniture.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{f.title}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {f.listingType} • {f.city}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{f.seller?.name}</td>
                    <td className="py-3 px-4 font-extrabold text-brand-700">₹{f.price}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                        {f.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-3">
                      <button
                        onClick={() => toggleFurnitureStatus(f)}
                        className="text-brand-600 hover:underline font-bold"
                      >
                        {f.status === 'Hidden' ? 'Restore' : 'Hide'}
                      </button>
                      <button
                        onClick={() => deleteFurniture(f._id)}
                        className="text-red-600 hover:underline font-bold"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 7: Complaints & Feedback */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          {complaints.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-xs text-slate-500">
              No resident complaints or feedback tickets filed.
            </div>
          ) : (
            complaints.map((c) => (
              <div key={c._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {c.complaintRef}
                    </span>
                    <span className="font-bold bg-brand-50 text-brand-700 px-2 py-0.5 rounded">{c.category}</span>
                    <span className="font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded">{c.status}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{c.subject}</h4>
                  <p className="text-slate-600 mt-0.5">{c.description}</p>
                  <p className="text-slate-400 mt-1">
                    {c.propertyTitle} • By {c.reporterName} ({c.reporterRole})
                  </p>
                </div>
                <select
                  value={c.status}
                  onChange={(e) => handleComplaintStatus(c._id, e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 8: Security Operations Oversight */}
      {activeTab === 'security' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-bold uppercase block">Expected Visitors</span>
              <span className="text-xl font-extrabold text-brand-600">{securityOverview.stats?.expectedVisitors || 0}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-bold uppercase block">Currently Inside</span>
              <span className="text-xl font-extrabold text-emerald-600">{securityOverview.stats?.visitorsInside || 0}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-bold uppercase block">Pending ID Check</span>
              <span className="text-xl font-extrabold text-amber-600">{securityOverview.stats?.pendingVerification || 0}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-bold uppercase block">Logged Incidents</span>
              <span className="text-xl font-extrabold text-red-600">{securityOverview.incidents?.length || 0}</span>
            </div>
          </div>

          <div className="space-y-3">
            {(securityOverview.incidents || []).map((inc) => (
              <div key={inc._id} className="bg-white rounded-2xl p-4 border border-slate-200 text-xs flex justify-between items-center gap-4">
                <div>
                  <span className="font-mono font-bold text-slate-600">{inc.incidentRef}</span>{' '}
                  <span className="font-bold text-red-600">({inc.severity})</span>
                  <h4 className="font-bold text-slate-900 text-sm">{inc.title}</h4>
                  <p className="text-slate-500">{inc.propertyTitle} • {inc.locationGate}</p>
                </div>
                <span className="px-3 py-1 rounded-full font-bold bg-slate-100 text-slate-800">{inc.status}</span>
              </div>
            ))}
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
