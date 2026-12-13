import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useFeedbackStore } from '../stores/feedbackStore';
import { Shield, Users, MessageSquare, Bug, Download, Trash2, Check, X } from 'lucide-react';

// In demo mode, we simulate user management with local state
interface SimUser { id: string; name: string; email: string; role: string; approved: boolean; created_at: string; }

export function AdminPage() {
  const { user } = useAuthStore();
  const { feedback, approveFeedback, rejectFeedback, deleteFeedback } = useFeedbackStore();
  const isCoach = user?.role === 'coach';

  const [tab, setTab] = useState<'users' | 'moderation' | 'data' | 'bugs'>('users');

  // Demo users
  const [demoUsers] = useState<SimUser[]>([
    { id: '1', name: 'Mark (Demo Coach)', email: 'demo@olm.com', role: 'coach', approved: true, created_at: new Date().toISOString() },
  ]);

  // Bug/feature reports
  const [reports, setReports] = useState<{ id: string; type: 'bug' | 'feature'; title: string; description: string; reporter: string; created_at: string; status: string }[]>([]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportType, setReportType] = useState<'bug' | 'feature'>('bug');
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  if (!isCoach) return <div className="text-center py-12"><p className="text-gray-500">Coach access only</p></div>;

  const pendingFeedback = feedback.filter((f) => f.moderation_status === 'pending');

  const handleSubmitReport = () => {
    if (!reportTitle.trim() || !user) return;
    setReports((prev) => [{ id: crypto.randomUUID(), type: reportType, title: reportTitle.trim(), description: reportDesc.trim(), reporter: user.name, created_at: new Date().toISOString(), status: 'open' }, ...prev]);
    setReportTitle(''); setReportDesc(''); setShowReportForm(false);
  };

  const handleExportData = () => {
    const data = {
      exported_at: new Date().toISOString(),
      exported_by: user?.name,
      localStorage_keys: Object.keys(localStorage).filter((k) => k.startsWith('olm-')),
      data: Object.keys(localStorage).filter((k) => k.startsWith('olm-')).reduce((acc, key) => {
        try { acc[key] = JSON.parse(localStorage.getItem(key) || '{}'); } catch { acc[key] = localStorage.getItem(key); }
        return acc;
      }, {} as Record<string, unknown>),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `olm-girls-data-export-${new Date().toISOString().split('T')[0]}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAllData = () => {
    if (!confirm('⚠️ This will delete ALL app data. Are you sure?')) return;
    if (!confirm('This cannot be undone. Type YES to confirm.')) return;
    Object.keys(localStorage).filter((k) => k.startsWith('olm-')).forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Shield size={24} className="text-olm-blue" />
        <h2 className="text-2xl font-bold text-gray-900">Admin Panel</h2>
      </div>

      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
        {([
          { key: 'users' as const, label: 'Users', icon: <Users size={13} /> },
          { key: 'moderation' as const, label: `Moderation ${pendingFeedback.length > 0 ? `(${pendingFeedback.length})` : ''}`, icon: <MessageSquare size={13} /> },
          { key: 'bugs' as const, label: 'Bugs/Ideas', icon: <Bug size={13} /> },
          { key: 'data' as const, label: 'Data', icon: <Download size={13} /> },
        ]).map(({ key, label, icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-md text-xs font-semibold ${tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            {icon} {label}
          </button>
        ))}
      </div>

      {/* Users */}
      {tab === 'users' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm text-gray-500 mb-3">User management will be available once Supabase is connected. In demo mode, this shows simulated users.</p>
          <div className="space-y-2">
            {demoUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                <div>
                  <span className="font-medium text-sm">{u.name}</span>
                  <span className="text-xs text-gray-500 ml-2">{u.email}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${u.approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{u.approved ? 'Approved' : 'Pending'}</span>
                </div>
                <span className="text-xs text-gray-400 capitalize">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Moderation */}
      {tab === 'moderation' && (
        <div>
          {pendingFeedback.length === 0 && (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200">
              <Check size={40} className="text-green-400 mx-auto" />
              <p className="mt-2 text-gray-500 text-sm">All feedback has been moderated</p>
            </div>
          )}
          <div className="space-y-2">
            {feedback.slice(0, 20).map((f) => (
              <div key={f.id} className={`bg-white rounded-lg border p-3 ${f.moderation_status === 'pending' ? 'border-amber-200' : f.moderation_status === 'rejected' ? 'border-red-200' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">{f.user_name}</span>
                    <span className="text-xs text-gray-400">({f.user_role})</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${f.moderation_status === 'approved' ? 'bg-green-100 text-green-700' : f.moderation_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{f.moderation_status}</span>
                  </div>
                  <div className="flex gap-1">
                    {f.moderation_status === 'pending' && (
                      <>
                        <button onClick={() => approveFeedback(f.id)} className="text-xs bg-green-500 text-white px-2 py-1 rounded">Approve</button>
                        <button onClick={() => rejectFeedback(f.id, 'Inappropriate')} className="text-xs bg-red-500 text-white px-2 py-1 rounded">Reject</button>
                      </>
                    )}
                    <button onClick={() => deleteFeedback(f.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={12} /></button>
                  </div>
                </div>
                <p className="text-sm text-gray-600">{f.content}</p>
                {f.moderation_reason && <p className="text-xs text-red-500 mt-1">Reason: {f.moderation_reason}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bug/Feature Reports */}
      {tab === 'bugs' && (
        <div>
          <button onClick={() => setShowReportForm(true)} className="w-full mb-4 flex items-center justify-center gap-2 bg-olm-blue text-white py-2.5 rounded-lg text-sm font-semibold">
            <Bug size={16} /> Submit Bug or Feature Request
          </button>
          {showReportForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
              <div className="flex items-center justify-between"><h3 className="font-semibold text-sm">New Report</h3><button onClick={() => setShowReportForm(false)} className="text-gray-400"><X size={16} /></button></div>
              <div className="flex gap-2">
                <button onClick={() => setReportType('bug')} className={`flex-1 py-2 rounded-lg text-sm font-semibold ${reportType === 'bug' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600'}`}>🐛 Bug</button>
                <button onClick={() => setReportType('feature')} className={`flex-1 py-2 rounded-lg text-sm font-semibold ${reportType === 'feature' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'}`}>💡 Feature</button>
              </div>
              <input type="text" value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} placeholder="Title" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <textarea value={reportDesc} onChange={(e) => setReportDesc(e.target.value)} placeholder="Describe..." rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none" />
              <button onClick={handleSubmitReport} disabled={!reportTitle.trim()} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">Submit</button>
            </div>
          )}
          {reports.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200"><p className="text-gray-500 text-sm">No reports yet</p></div>
          ) : (
            <div className="space-y-2">{reports.map((r) => (
              <div key={r.id} className="bg-white rounded-lg border border-gray-200 p-3">
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${r.type === 'bug' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{r.type === 'bug' ? '🐛 Bug' : '💡 Feature'}</span>
                  <span className="font-medium text-sm">{r.title}</span>
                </div>
                {r.description && <p className="text-xs text-gray-500 mt-1">{r.description}</p>}
                <p className="text-xs text-gray-400 mt-1">by {r.reporter} • {new Date(r.created_at).toLocaleDateString('en-GB')}</p>
              </div>
            ))}</div>
          )}
        </div>
      )}

      {/* Data */}
      {tab === 'data' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2">📥 Export Data</h3>
            <p className="text-xs text-gray-500 mb-3">Download all app data as JSON. Use this for GDPR data subject requests or backups.</p>
            <button onClick={handleExportData} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
              <Download size={16} /> Export All Data
            </button>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-4">
            <h3 className="font-semibold text-sm text-red-700 mb-2">🗑️ Delete All Data</h3>
            <p className="text-xs text-gray-500 mb-3">Permanently delete all app data. This cannot be undone. Use for GDPR right to erasure requests.</p>
            <button onClick={handleDeleteAllData} className="w-full bg-red-500 text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
              <Trash2 size={16} /> Delete All Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
