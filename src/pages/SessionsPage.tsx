import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import type { SessionBlock } from '../types/session';
import { SessionTimeline } from '../components/sessions/SessionTimeline';
import { ContentLifecycleRow } from '../components/common/ContentLifecycleRow';
import { FeedbackWidget } from '../components/common/FeedbackWidget';
import {
  Plus,
  ClipboardList,
  Clock,
  Calendar,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit,
  UserPlus,
} from 'lucide-react';

export function SessionsPage() {
  const { user } = useAuthStore();
  const { sessions, fetchSessions, deleteSession, updateSession } = useSessionStore();
  const isCoach = user?.role === 'coach';

  const [expandedSession, setExpandedSession] = useState<string | null>(null);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session?')) return;
    await deleteSession(id);
  };

  const handleCopyTLDR = (tldr: string) => {
    navigator.clipboard.writeText(tldr);
  };

  // Parse blocks from session notes (we store JSON blocks there)
  const getBlocks = (session: typeof sessions[0]): SessionBlock[] => {
    try {
      if (session.notes && session.notes.startsWith('[')) {
        return JSON.parse(session.notes);
      }
    } catch {}
    return [];
  };

  // Claim a volunteer slot
  const handleClaimSlot = async (session: typeof sessions[0], drillSlotId: string) => {
    if (!user) return;
    const blocks = getBlocks(session);
    let updated = false;
    for (const block of blocks) {
      if (block.type === 'single' && block.drill?.id === drillSlotId) {
        block.drill.coach_lead = user.name;
        block.drill.coach_volunteer_needed = false;
        block.drill.is_placeholder = false;
        updated = true;
      }
      if (block.type === 'parallel' && block.parallel_drills) {
        for (const d of block.parallel_drills) {
          if (d.id === drillSlotId) {
            d.coach_lead = user.name;
            d.coach_volunteer_needed = false;
            d.is_placeholder = false;
            updated = true;
          }
        }
      }
    }
    if (updated) {
      await updateSession(session.id, { notes: JSON.stringify(blocks) });
    }
  };

  // Get all volunteer-needed slots from a session
  const getVolunteerSlots = (session: typeof sessions[0]) => {
    const blocks = getBlocks(session);
    const slots: { blockTitle: string; drillId: string; drillTitle: string }[] = [];
    for (const block of blocks) {
      if (block.type === 'single' && block.drill?.coach_volunteer_needed) {
        slots.push({ blockTitle: block.title || '', drillId: block.drill.id, drillTitle: block.drill.title });
      }
      if (block.type === 'parallel' && block.parallel_drills) {
        for (const d of block.parallel_drills) {
          if (d.coach_volunteer_needed) {
            slots.push({ blockTitle: block.title || 'Parallel', drillId: d.id, drillTitle: d.title });
          }
        }
      }
    }
    return slots;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Training Sessions</h2>
          <p className="text-gray-500 text-sm">{sessions.length} sessions</p>
        </div>
        {isCoach && (
          <Link to="/sessions/new" className="flex items-center gap-2 bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-600">
            <Plus size={16} /> New Session
          </Link>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <ClipboardList size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500 font-medium">No sessions yet</p>
          {isCoach && (
            <Link to="/sessions/new" className="inline-block mt-4 bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold">
              + Create Session
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const isExpanded = expandedSession === session.id;
            const blocks = getBlocks(session);
            const volunteerSlots = getVolunteerSlots(session);
            const hasBlocks = blocks.length > 0;

            return (
              <div key={session.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandedSession(isExpanded ? null : session.id)}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{session.title}</h3>
                      {session.theme && <p className="text-sm text-gray-500 mt-0.5">🎯 {session.theme}</p>}
                      <div className="flex items-center gap-4 text-xs text-gray-400 mt-1.5">
                        {session.date && (
                          <span className="flex items-center gap-1">
                            <Calendar size={11} />
                            {new Date(session.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock size={11} /> {session.total_duration_minutes} min
                        </span>
                        {hasBlocks && <span>{blocks.length} blocks</span>}
                      </div>
                      {/* Volunteer needed banner */}
                      {volunteerSlots.length > 0 && (
                        <div className="mt-2 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-lg inline-flex items-center gap-1">
                          <UserPlus size={11} /> {volunteerSlots.length} drill{volunteerSlots.length > 1 ? 's' : ''} need a coach
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {session.tldr && (
                        <button onClick={(e) => { e.stopPropagation(); handleCopyTLDR(session.tldr!); }} className="p-1.5 text-gray-400 hover:text-olm-blue rounded-lg" title="Copy TLDR">
                          <Copy size={15} />
                        </button>
                      )}
                      {isCoach && (
                        <>
                          <Link to={`/sessions/${session.id}/edit`} onClick={(e) => e.stopPropagation()} className="p-1.5 text-gray-400 hover:text-olm-blue rounded-lg" title="Edit session">
                            <Edit size={15} />
                          </Link>
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(session.id); }} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg">
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                      {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                    </div>
                  </div>
                </div>

                {/* Lifecycle */}
                <div className="px-4 pb-2">
                  <ContentLifecycleRow contentType="session" contentId={session.id} contentTitle={session.title} voteMode="simple" sessionDate={session.date} />
                </div>

                {/* Expanded */}
                {isExpanded && (
                  <div className="border-t border-gray-100">
                    {/* TLDR */}
                    {session.tldr && (
                      <div className="p-4 bg-blue-50 border-b border-blue-100">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-blue-700">📱 WhatsApp TLDR</span>
                          <button onClick={() => handleCopyTLDR(session.tldr!)} className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Copy size={11} /> Copy</button>
                        </div>
                        <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">{session.tldr}</pre>
                      </div>
                    )}

                    {/* Block timeline */}
                    {hasBlocks && (
                      <div className="p-4">
                        <SessionTimeline blocks={blocks} />

                        {/* Volunteer claim buttons */}
                        {volunteerSlots.length > 0 && isCoach && (
                          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
                            <h4 className="text-sm font-semibold text-amber-800 mb-2">🙋 Drills needing a coach</h4>
                            <div className="space-y-2">
                              {volunteerSlots.map((slot) => (
                                <div key={slot.drillId} className="flex items-center justify-between bg-white rounded-lg p-2.5 border border-amber-100">
                                  <div>
                                    <span className="text-sm font-medium">{slot.drillTitle || 'Unnamed drill'}</span>
                                    {slot.blockTitle && <span className="text-xs text-gray-400 ml-2">in {slot.blockTitle}</span>}
                                  </div>
                                  <button onClick={() => handleClaimSlot(session, slot.drillId)} className="text-xs bg-olm-blue text-white px-3 py-1.5 rounded-lg font-semibold">
                                    I'll lead this
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Old-style drill list fallback (for sessions created before blocks) */}
                    {!hasBlocks && session.session_drills && session.session_drills.length > 0 && (
                      <div className="p-4 space-y-2">
                        {session.session_drills.sort((a, b) => a.order_index - b.order_index).map((sd, idx) => (
                          <div key={sd.id} className="bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                            <span className="text-lg font-bold text-gray-300">{idx + 1}</span>
                            <div className="flex-1">
                              <span className="font-medium text-sm">{sd.drill?.title || 'Drill'}</span>
                              <div className="text-xs text-gray-500 mt-0.5">
                                {sd.duration_override || sd.drill?.duration_minutes} min
                                {sd.coach_lead_name && <span className="text-olm-blue ml-2">👤 {sd.coach_lead_name}</span>}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Feedback */}
                    <div className="p-4 border-t border-gray-100">
                      <FeedbackWidget targetType="session" targetId={session.id} title="Session Feedback" />
                    </div>

                    {/* Footer */}
                    <div className="p-3 bg-gray-50 text-xs text-gray-400 flex justify-between">
                      <span>Created by {session.created_by_name || 'Unknown'}</span>
                      <span>{new Date(session.created_at).toLocaleDateString('en-GB')}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
