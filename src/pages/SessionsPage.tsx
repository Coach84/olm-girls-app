import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import { DRILL_CATEGORY_LABELS } from '../types';
import {
  Plus,
  ClipboardList,
  Clock,
  Calendar,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,

} from 'lucide-react';
import { PitchView } from '../components/pitch/PitchView';
import { ContentLifecycleRow } from '../components/common/ContentLifecycleRow';

export function SessionsPage() {
  const { user } = useAuthStore();
  const { sessions, fetchSessions, deleteSession } = useSessionStore();

  const isCoach = user?.role === 'coach';
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [expandedDrill, setExpandedDrill] = useState<string | null>(null);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session?')) return;
    await deleteSession(id);
  };

  const handleCopyTLDR = (tldr: string) => {
    navigator.clipboard.writeText(tldr);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Training Sessions</h2>
          <p className="text-gray-500 text-sm">{sessions.length} sessions</p>
        </div>
        {isCoach && (
          <Link
            to="/sessions/new"
            className="flex items-center gap-2 bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors"
          >
            <Plus size={16} />
            New Session
          </Link>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <ClipboardList size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500 font-medium">No sessions yet</p>
          <p className="text-gray-400 text-sm mt-1">
            {isCoach
              ? 'Create a session using AI or build one from the drill library.'
              : 'Sessions will appear here once coaches create them.'}
          </p>
          {isCoach && (
            <Link
              to="/sessions/new"
              className="inline-block mt-4 bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              + Create Session
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              {/* Session header */}
              <div
                className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() =>
                  setExpandedSession(
                    expandedSession === session.id ? null : session.id
                  )
                }
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{session.title}</h3>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          session.status === 'published'
                            ? 'bg-green-100 text-green-700'
                            : session.status === 'completed'
                            ? 'bg-gray-100 text-gray-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {session.status}
                      </span>
                    </div>
                    {session.theme && (
                      <p className="text-sm text-gray-500 mb-2">🎯 {session.theme}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      {session.date && (
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(session.date).toLocaleDateString('en-GB', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {session.total_duration_minutes} min
                      </span>
                      <span className="flex items-center gap-1">
                        <ClipboardList size={12} />
                        {session.session_drills.length} drills
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.tldr && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyTLDR(session.tldr!);
                        }}
                        className="p-2 text-gray-400 hover:text-olm-blue hover:bg-blue-50 rounded-lg"
                        title="Copy WhatsApp TLDR"
                      >
                        <Copy size={16} />
                      </button>
                    )}
                    {isCoach && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(session.id);
                        }}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    {expandedSession === session.id ? (
                      <ChevronUp size={18} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={18} className="text-gray-400" />
                    )}
                  </div>
                </div>
              </div>

              {/* Lifecycle row */}
              <div className="px-4 pb-2">
                <ContentLifecycleRow
                  contentType="session"
                  contentId={session.id}
                  contentTitle={session.title}
                  voteMode="simple"
                  sessionDate={session.date}
                />
              </div>

              {/* Expanded session detail */}
              {expandedSession === session.id && (
                <div className="border-t border-gray-100">
                  {/* TLDR */}
                  {session.tldr && (
                    <div className="p-4 bg-blue-50 border-b border-blue-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-blue-700">📱 WhatsApp TLDR</span>
                        <button
                          onClick={() => handleCopyTLDR(session.tldr!)}
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                        {session.tldr}
                      </pre>
                    </div>
                  )}

                  {/* Drills list */}
                  <div className="divide-y divide-gray-100">
                    {session.session_drills
                      .sort((a, b) => a.order_index - b.order_index)
                      .map((sd, index) => {
                        const drill = sd.drill;
                        if (!drill) return null;
                        const drillKey = `${session.id}-${sd.id}`;
                        return (
                          <div key={sd.id}>
                            <div
                              className="p-4 hover:bg-gray-50 cursor-pointer flex items-center gap-3"
                              onClick={() =>
                                setExpandedDrill(
                                  expandedDrill === drillKey ? null : drillKey
                                )
                              }
                            >
                              <span className="text-lg font-bold text-gray-300 w-6">
                                {index + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900 text-sm truncate">
                                    {drill.title}
                                  </span>
                                  {drill.ai_generated && (
                                    <Sparkles size={12} className="text-purple-500 shrink-0" />
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                                  <span>{sd.duration_override || drill.duration_minutes} min</span>
                                  <span>{DRILL_CATEGORY_LABELS[drill.category]}</span>
                                  {sd.coach_lead_name && (
                                    <span className="text-olm-blue">👤 {sd.coach_lead_name}</span>
                                  )}
                                </div>
                              </div>
                              {expandedDrill === drillKey ? (
                                <ChevronUp size={14} className="text-gray-400" />
                              ) : (
                                <ChevronDown size={14} className="text-gray-400" />
                              )}
                            </div>

                            {expandedDrill === drillKey && (
                              <div className="px-4 pb-4 pl-12 space-y-3">
                                <p className="text-sm text-gray-600">{drill.description}</p>

                                {drill.pitch_elements.length > 0 && (
                                  <PitchView elements={drill.pitch_elements} />
                                )}

                                {drill.setup && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-gray-500 mb-1">📋 Setup</h5>
                                    <p className="text-xs text-gray-600 whitespace-pre-wrap">{drill.setup}</p>
                                  </div>
                                )}

                                {drill.coaching_points.length > 0 && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-gray-500 mb-1">🎯 Coaching Points</h5>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                      {drill.coaching_points.map((p, i) => (
                                        <li key={i}>• {p}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {drill.progressions.length > 0 && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-gray-500 mb-1">📈 Progressions</h5>
                                    <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
                                      {drill.progressions.map((p, i) => (
                                        <li key={i}>{p}</li>
                                      ))}
                                    </ol>
                                  </div>
                                )}

                                {sd.notes && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-gray-500 mb-1">📝 Notes</h5>
                                    <p className="text-xs text-gray-600">{sd.notes}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {/* Session footer */}
                  <div className="p-3 bg-gray-50 text-xs text-gray-400 flex justify-between">
                    <span>Created by {session.created_by_name || 'Unknown'}</span>
                    <span>{new Date(session.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
