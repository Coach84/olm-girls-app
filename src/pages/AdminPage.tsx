import { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useFeedbackStore } from '../stores/feedbackStore';
import { supabase, isDemoMode } from '../lib/supabase';
import type { Profile } from '../types';
import { Shield, Users, MessageSquare, Bug, Download, Trash2, Check, X, UserCheck, UserX } from 'lucide-react';
import { DataMigration } from '../components/common/DataMigration';

export function AdminPage() {
  const { user } = useAuthStore();
  const { feedback, approveFeedback, rejectFeedback, deleteFeedback } = useFeedbackStore();
  const isCoach = user?.role === 'coach';

  const [tab, setTab] = useState<'users' | 'moderation' | 'data' | 'bugs'>('users');
  const [users, setUsers] = useState<Profile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Bug/feature reports from Supabase
  const [reports, setReports] = useState<{ id: string; type: string; title: string; description: string; reporter_name: string; created_at: string; status: string }[]>([]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportType, setReportType] = useState<'bug' | 'feature'>('bug');
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  if (!isCoach) return <div className="text-center py-12"><p className="text-gray-500">Coach access only</p></div>;

  const fetchUsers = async () => {
    setLoadingUsers(true);
    if (isDemoMode) {
      setUsers([{ id: 'demo', user_id: 'demo', name: 'Mark (Demo)', role: 'coach', approved: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
      setLoadingUsers(false);
      return;
    }
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (!error && data) setUsers(data);
    setLoadingUsers(false);
  };

  const fetchReports = async () => {
    if (isDemoMode) return;
    const { data } = await supabase.from('bug_reports').select('*').order('created_at', { ascending: false });
    if (data) setReports(data);
  };

  useEffect(() => { fetchUsers(); fetchReports(); }, []);

  const handleApproveUser = async (profileId: string) => {
    const { error } = await supabase.from('profiles').update({ approved: true }).eq('id', profileId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.id === profileId ? { ...u, approved: true } : u));
    }
  };

  const handleRejectUser = async (profileId: string) => {
    if (!confirm('Remove this user? They will need to register again.')) return;
    await supabase.from('profiles').delete().eq('id', profileId);
    setUsers((prev) => prev.filter((u) => u.id !== profileId));
  };

  const handleChangeRole = async (profileId: string, newRole: string) => {
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', profileId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.id === profileId ? { ...u, role: newRole as Profile['role'] } : u));
    }
  };

  const handleRevokeAccess = async (profileId: string) => {
    if (!confirm('Revoke access? User will not be able to log in.')) return;
    const { error } = await supabase.from('profiles').update({ approved: false }).eq('id', profileId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.id === profileId ? { ...u, approved: false } : u));
    }
  };

  const pendingUsers = users.filter((u) => !u.approved);
  const approvedUsers = users.filter((u) => u.approved);
  const pendingFeedback = feedback.filter((f) => f.moderation_status === 'pending');

  const handleSubmitReport = async () => {
    if (!reportTitle.trim() || !user) return;
    const report = {
      type: reportType,
      title: reportTitle.trim(),
      description: reportDesc.trim(),
      reporter_id: user.id,
      reporter_name: user.name,
      status: 'open',
    };
    if (!isDemoMode) {
      const { data, error } = await supabase.from('bug_reports').insert(report).select().single();
      if (!error && data) setReports((prev) => [data, ...prev]);
    } else {
      setReports((prev) => [{ ...report, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...prev]);
    }
    setReportTitle(''); setReportDesc(''); setShowReportForm(false);
  };

  const handleExportData = () => {
    const data = {
      exported_at: new Date().toISOString(),
      exported_by: user?.name,
      note: 'To export full database, use Supabase dashboard > Database > Backups',
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `olm-girls-export-${new Date().toISOString().split('T')[0]}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const roleEmoji: Record<string, string> = { coach: '🏋️', player: '⚽', parent: '👨‍👩‍👧' };

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Shield size={24} className="text-olm-blue" />
        <h2 className="text-2xl font-bold text-gray-900">Admin Panel</h2>
      </div>

      {/* Pending users alert */}
      {pendingUsers.length > 0 && tab !== 'users' && (
        <button onClick={() => setTab('users')} className="w-full bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-left">
          <span className="text-sm font-semibold text-amber-800">⚠️ {pendingUsers.length} user{pendingUsers.length > 1 ? 's' : ''} waiting for approval</span>
        </button>
      )}

      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
        {([
          { key: 'users' as const, label: `Users${pendingUsers.length > 0 ? ` (${pendingUsers.length})` : ''}`, icon: <Users size={13} /> },
          { key: 'moderation' as const, label: `Moderation${pendingFeedback.length > 0 ? ` (${pendingFeedback.length})` : ''}`, icon: <MessageSquare size={13} /> },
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
        <div className="space-y-4">
          {loadingUsers && <div className="text-center py-4"><div className="w-6 h-6 border-3 border-olm-blue border-t-transparent rounded-full spinner mx-auto" /></div>}

          {/* Pending approval */}
          {pendingUsers.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-amber-700 mb-2">⏳ Pending Approval ({pendingUsers.length})</h3>
              <div className="space-y-2">
                {pendingUsers.map((u) => (
                  <div key={u.id} className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{roleEmoji[u.role] || '👤'}</span>
                          <span className="font-semibold text-sm">{u.name}</span>
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full capitalize">{u.role}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Registered {new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleApproveUser(u.id)} className="flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                          <UserCheck size={14} /> Approve
                        </button>
                        <button onClick={() => handleRejectUser(u.id)} className="flex items-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                          <UserX size={14} /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Approved users */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 mb-2">✅ Active Users ({approvedUsers.length})</h3>
            <div className="space-y-2">
              {approvedUsers.map((u) => (
                <div key={u.id} className="bg-white border border-gray-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span>{roleEmoji[u.role] || '👤'}</span>
                      <span className="font-medium text-sm">{u.name}</span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">{u.role}</span>
                      {u.id === user?.id && <span className="text-xs text-olm-blue">(you)</span>}
                    </div>
                    {u.id !== user?.id && (
                      <div className="flex gap-1">
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u.id, e.target.value)}
                          className="text-xs border border-gray-200 rounded px-2 py-1"
                        >
                          <option value="coach">Coach</option>
                          <option value="player">Player</option>
                          <option value="parent">Parent</option>
                        </select>
                        <button onClick={() => handleRevokeAccess(u.id)} className="text-xs text-red-500 hover:underline px-2">
                          Revoke
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Moderation */}
      {tab === 'moderation' && (
        <div>
          {pendingFeedback.length === 0 && feedback.length === 0 && (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200">
              <Check size={40} className="text-green-400 mx-auto" />
              <p className="mt-2 text-gray-500 text-sm">No feedback to moderate</p>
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
                <p className="text-xs text-gray-400 mt-1">by {r.reporter_name} • {new Date(r.created_at).toLocaleDateString('en-GB')}</p>
              </div>
            ))}</div>
          )}
        </div>
      )}

      {/* Data */}
      {tab === 'data' && (
        <div className="space-y-4">
          <DataMigration />
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2">📥 Export Data (GDPR)</h3>
            <p className="text-xs text-gray-500 mb-3">For full database export, use the Supabase dashboard. This exports local app data.</p>
            <button onClick={handleExportData} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
              <Download size={16} /> Export Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
