import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Phone,
  LogIn,
  LogOut,
  Building2,
  Plus,
  History,
  KeyRound
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FALLBACK_PROPERTY_IMAGE } from '../data/facilityAssets';
import ChangePasswordModal from '../components/ChangePasswordModal';

export default function SecurityDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('visitors');
  const [loading, setLoading] = useState(true);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [stats, setStats] = useState({
    totalVisitorsToday: 0,
    expectedVisitors: 0,
    visitorsInside: 0,
    completedVisits: 0,
    pendingVerification: 0,
    openIncidents: 0,
  });
  const [assignedProperties, setAssignedProperties] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);

  // New Incident state
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState('Medium');
  const [incGate, setIncGate] = useState('Main Gate A');
  const [incPropertyId, setIncPropertyId] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [submittingInc, setSubmittingInc] = useState(false);

  const loadSecurityData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/security/overview');
      if (res.data?.success) {
        setStats(res.data.stats || {});
        setAssignedProperties(res.data.assignedProperties || []);
        setVisitors(res.data.visitors || []);
        setIncidents(res.data.incidents || []);
        setEmergencyContacts(res.data.emergencyContacts || []);
        if (res.data.assignedProperties?.[0]?._id && !incPropertyId) {
          setIncPropertyId(res.data.assignedProperties[0]._id);
        }
      }
    } catch (err) {
      console.error('Security overview load failed:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSecurityData();
  }, [user]);

  const handleGateAction = async (visitId, action) => {
    try {
      const res = await api.patch(`/security/visitors/${visitId}`, { action });
      if (res.data?.visit) {
        await loadSecurityData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Gate action failed.');
    }
  };

  const handleCreateIncident = async (e) => {
    e.preventDefault();
    setSubmittingInc(true);
    try {
      const res = await api.post('/security/incidents', {
        propertyId: incPropertyId || undefined,
        severity: incSeverity,
        locationGate: incGate,
        title: incTitle,
        description: incDesc,
      });
      if (res.data?.incident) {
        setIncidents((prev) => [res.data.incident, ...prev]);
        setIncTitle('');
        setIncDesc('');
        loadSecurityData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not log incident.');
    } finally {
      setSubmittingInc(false);
    }
  };

  const handleResolveIncident = async (id, status) => {
    try {
      const res = await api.patch(`/security/incidents/${id}`, {
        status,
        actionTaken: status === 'Resolved' ? 'Resolved by Security Gate Personnel' : 'Under patrol review',
      });
      if (res.data?.incident) {
        setIncidents((prev) => prev.map((i) => (i._id === id ? res.data.incident : i)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update incident.');
    }
  };

  const expectedQueue = visitors.filter((v) => v.gateStatus !== 'Checked Out' && v.gateStatus !== 'Cancelled');
  const historyLogs = visitors.filter((v) => v.gateStatus === 'Checked Out' || v.gateStatus === 'Cancelled' || v.checkInTime);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-brand-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-700">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h1 className="text-2xl font-extrabold tracking-tight">Security Gate Operations Console</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500 text-white">
              Gate Guard Mode
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Officer: <strong>{user?.name}</strong> • Verify visitor IDs, track check-in/check-out records, and monitor assigned campus gates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 flex items-center gap-1.5"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change Password</span>
          </button>
          <div className="bg-white/10 border border-white/15 px-4 py-2 rounded-2xl text-xs">
            <span className="text-slate-300 block">Assigned Properties</span>
            <span className="text-lg font-extrabold text-white">{assignedProperties.length} Active Gates</span>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Visitors Today</span>
          <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{stats.totalVisitorsToday}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Expected Visitors</span>
          <span className="text-2xl font-extrabold text-brand-600 mt-1 block">{stats.expectedVisitors}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Currently Inside</span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">{stats.visitorsInside}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Completed Visits</span>
          <span className="text-2xl font-extrabold text-slate-700 mt-1 block">{stats.completedVisits}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 md:col-span-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Pending ID Check</span>
          <span className="text-2xl font-extrabold text-amber-600 mt-1 block">{stats.pendingVerification}</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'visitors', label: `Visitor Queue (${expectedQueue.length})`, icon: Users },
          { id: 'history', label: `Check-In / Out Logs (${historyLogs.length})`, icon: History },
          { id: 'properties', label: `Assigned Properties (${assignedProperties.length})`, icon: Building2 },
          { id: 'incidents', label: `Security Incidents (${incidents.length})`, icon: AlertTriangle },
          { id: 'emergency', label: 'Emergency Contacts', icon: Phone },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Visitor Gate Verification & Check-in/out */}
      {activeTab === 'visitors' && (
        <div className="space-y-4">
          {loading ? (
            <div className="h-40 rounded-2xl bg-slate-200 animate-pulse" />
          ) : expectedQueue.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-xs text-slate-500">
              All scheduled visitors have completed check-out for now.
            </div>
          ) : (
            expectedQueue.map((v) => (
              <div
                key={v._id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold border ${
                        v.gateStatus === 'Checked In'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-brand-50 text-brand-700 border-brand-200'
                      }`}
                    >
                      {v.gateStatus || 'Expected'}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold border ${
                        v.verificationStatus === 'Verified'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      ID: {v.verificationStatus || 'Pending'}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">
                    {v.visitorName} ({v.visitorPhone})
                  </h4>
                  <p className="text-slate-600">
                    <strong>Property:</strong> {v.propertyTitle} • <strong>Slot:</strong> {v.visitDate} ({v.timeSlot})
                  </p>
                  <p className="text-slate-500">
                    Purpose: {v.purpose || 'Property Inspection'} • ID Type: {v.idProofType || 'College / Govt ID'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {v.verificationStatus === 'Pending' && (
                    <button
                      onClick={() => handleGateAction(v._id, 'verify')}
                      className="px-3 py-2 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verify ID
                    </button>
                  )}
                  {v.gateStatus !== 'Checked In' && (
                    <button
                      onClick={() => handleGateAction(v._id, 'checkin')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Check In
                    </button>
                  )}
                  {v.gateStatus === 'Checked In' && (
                    <button
                      onClick={() => handleGateAction(v._id, 'checkout')}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Check Out
                    </button>
                  )}
                  <button
                    onClick={() => handleGateAction(v._id, 'reject')}
                    className="px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-bold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Deny Entry
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Security Visitor History */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-3 px-4">Visitor</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">ID Check</th>
                  <th className="py-3 px-4">Check-In</th>
                  <th className="py-3 px-4">Check-Out</th>
                  <th className="py-3 px-4">Gate Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {log.visitorName}
                      <span className="block text-[11px] font-normal text-slate-500">{log.visitorPhone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{log.propertyTitle}</td>
                    <td className="py-3 px-4 font-semibold">{log.verificationStatus}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {log.checkInTime ? new Date(log.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {log.checkOutTime ? new Date(log.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold">
                        {log.gateStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Assigned Properties */}
      {activeTab === 'properties' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignedProperties.map((prop) => (
            <Link
              key={prop._id}
              to={`/properties/${prop._id || prop.id}`}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer block"
            >
              <img
                src={prop.images?.[0] || FALLBACK_PROPERTY_IMAGE}
                alt={prop.title}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                }}
                className="w-full h-40 object-cover"
              />
              <div className="p-4 text-xs space-y-1.5">
                <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold">
                  {prop.propertyType} • {prop.genderPreference}
                </span>
                <h4 className="font-bold text-sm text-slate-900">{prop.title}</h4>
                <p className="text-slate-500">
                  {prop.address?.street}, {prop.address?.city}
                </p>
                <p className="text-slate-600 pt-1">
                  <strong>Host Contact:</strong> {prop.owner?.phone || '+91 91234 56789'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Tab 4: Security Incidents */}
      {activeTab === 'incidents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form onSubmit={handleCreateIncident} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-red-600" /> Report Security Incident
            </h3>
            <input
              type="text"
              required
              value={incTitle}
              onChange={(e) => setIncTitle(e.target.value)}
              placeholder="Incident headline *"
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={incSeverity}
                onChange={(e) => setIncSeverity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 font-semibold"
              >
                <option value="Low">Low Severity</option>
                <option value="Medium">Medium Severity</option>
                <option value="High">High Severity</option>
                <option value="Critical">Critical Alert</option>
              </select>
              <input
                type="text"
                value={incGate}
                onChange={(e) => setIncGate(e.target.value)}
                placeholder="Gate / Floor"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <select
              value={incPropertyId}
              onChange={(e) => setIncPropertyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            >
              {assignedProperties.map((p) => (
                <option key={p._id} value={p._id}>{p.title}</option>
              ))}
            </select>
            <textarea
              rows="3"
              required
              value={incDesc}
              onChange={(e) => setIncDesc(e.target.value)}
              placeholder="Detailed incident observation..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <button
              type="submit"
              disabled={submittingInc}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {submittingInc ? 'Logging...' : 'Submit Incident Report'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {incidents.map((inc) => (
              <div key={inc._id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {inc.incidentRef}
                    </span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full ${
                        inc.severity === 'High' || inc.severity === 'Critical'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span className="font-bold bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded-full">
                      {inc.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {inc.status !== 'Resolved' && (
                      <button
                        onClick={() => handleResolveIncident(inc._id, 'Resolved')}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
                <h4 className="font-bold text-sm text-slate-900">{inc.title}</h4>
                <p className="text-slate-600">{inc.description}</p>
                <p className="text-slate-400">
                  {inc.propertyTitle} • Gate: {inc.locationGate} • Reported by {inc.reporterName}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Emergency Contacts */}
      {activeTab === 'emergency' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {emergencyContacts.map((c) => (
            <div key={c.role} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{c.role}</h4>
                <p className="text-brand-700 font-extrabold text-base mt-1">{c.phone}</p>
                <span className="inline-flex items-center gap-1 text-slate-500 mt-1">
                  <Clock className="w-3.5 h-3.5" /> {c.availability}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
}
