import { useState } from 'react';
import { useApprovalStore } from '../../stores/approvalStore';
import { useAuthStore } from '../../stores/authStore';
import {
  STATUS_CONFIG,
  formatDeadline,
  isDeadlinePassed,
  type ContentStatus,
  type ContentApproval,
} from '../../lib/lifecycle';
import { CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, Edit } from 'lucide-react';

/** Status badge */
export function StatusBadge({ status }: { status: ContentStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${config.bgColor} ${config.color}`}>
      {config.icon} {config.label}
    </span>
  );
}

/** Deadline badge */
export function DeadlineBadge({ deadline }: { deadline: string }) {
  const passed = isDeadlinePassed(deadline);
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
      passed ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
    }`}>
      <Clock size={10} />
      {passed ? '⚠️ Overdue' : formatDeadline(deadline)}
    </span>
  );
}

/** Approval timeline */
export function ApprovalTimeline({ approval }: { approval: ContentApproval }) {
  const [expanded, setExpanded] = useState(false);
  const recent = approval.history.slice(-3).reverse();
  const hasMore = approval.history.length > 3;

  const actionLabels: Record<string, string> = {
    created: 'created this',
    proposed: 'proposed for approval',
    approved: 'approved',
    rejected: 'rejected',
    edit_proposed: 'proposed an edit',
    edit_approved: 'approved the edit',
    archived: 'archived',
    commented: 'commented',
  };

  const items = expanded ? [...approval.history].reverse() : recent;

  return (
    <div className="space-y-1">
      {items.map((entry, i) => (
        <div key={i} className="flex items-start gap-2 text-xs">
          <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
            entry.action === 'approved' || entry.action === 'edit_approved' ? 'bg-green-500'
            : entry.action === 'rejected' ? 'bg-red-500'
            : entry.action === 'edit_proposed' ? 'bg-amber-500'
            : 'bg-gray-400'
          }`} />
          <div>
            <span className="font-medium text-gray-700">{entry.user_name}</span>{' '}
            <span className="text-gray-500">{actionLabels[entry.action] || entry.action}</span>
            {entry.comment && <p className="text-gray-500 italic mt-0.5">"{entry.comment}"</p>}
            <p className="text-gray-400">{new Date(entry.timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>
      ))}
      {hasMore && (
        <button onClick={() => setExpanded(!expanded)} className="text-xs text-olm-blue hover:underline flex items-center gap-1">
          {expanded ? <><ChevronUp size={12} /> Show less</> : <><ChevronDown size={12} /> Show {approval.history.length - 3} more</>}
        </button>
      )}
    </div>
  );
}

/** Approval action panel — vote, propose edit, etc. */
export function ApprovalPanel({
  contentType,
  contentId,
  contentTitle,
  sessionDate,
}: {
  contentType: 'drill' | 'session' | 'pattern' | 'scenario';
  contentId: string;
  contentTitle: string;
  sessionDate?: string;
}) {
  const { user } = useAuthStore();
  const { getApproval, createApproval, updateStatus, addVote, proposeEdit } = useApprovalStore();
  const isCoach = user?.role === 'coach';
  const [comment, setComment] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [showEditForm, setShowEditForm] = useState(false);

  if (!isCoach || !user) return null;

  let approval = getApproval(contentType, contentId);

  // Auto-create approval record if none exists
  const ensureApproval = async () => {
    if (!approval) {
      approval = await createApproval({
        content_type: contentType,
        content_id: contentId,
        content_title: contentTitle,
        status: 'draft',
        proposed_by: user.id,
        proposed_by_name: user.name,
        proposed_at: new Date().toISOString(),
      });
    }
    return approval!;
  };

  const handlePropose = async () => {
    const a = await ensureApproval();
    let deadline: string | undefined;
    if ((contentType === 'drill' || contentType === 'session') && sessionDate) {
      const d = new Date(sessionDate);
      d.setHours(d.getHours() - 1);
      deadline = d.toISOString();
    } else if (contentType === 'pattern' || contentType === 'scenario') {
      const d = new Date();
      d.setDate(d.getDate() + 5);
      deadline = d.toISOString();
    }
    updateStatus(contentType, contentId, 'proposed', user.name, comment || undefined);
    if (deadline && a) {
      // Update deadline via the store
      useApprovalStore.setState((state) => ({
        approvals: state.approvals.map((ap) =>
          ap.content_type === contentType && ap.content_id === contentId
            ? { ...ap, deadline }
            : ap
        ),
      }));
    }
    setComment('');
  };

  const handleVote = async (vote: 'approve' | 'reject') => {
    await ensureApproval();
    addVote(contentType, contentId, user.id, vote, user.name, comment || undefined);
    setComment('');
  };

  const handleApprove = () => {
    updateStatus(contentType, contentId, 'approved', user.name, comment || undefined);
    setComment('');
  };

  const handleProposeEdit = async () => {
    if (!editSummary.trim()) return;
    await ensureApproval();
    proposeEdit(contentType, contentId, user.name, editSummary.trim());
    setEditSummary('');
    setShowEditForm(false);
  };

  const status = approval?.status || 'draft';
  const myVote = approval?.approved_by?.includes(user.id) ? 'approve' : approval?.rejected_by?.includes(user.id) ? 'reject' : null;

  return (
    <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">Status</span>
          <StatusBadge status={status} />
        </div>
        {approval?.deadline && <DeadlineBadge deadline={approval.deadline} />}
      </div>

      {/* Timeline */}
      {approval && approval.history.length > 0 && (
        <div className="border-t border-gray-100 pt-3">
          <ApprovalTimeline approval={approval} />
        </div>
      )}

      {/* Vote counts */}
      {(status === 'proposed' || status === 'edit_proposed') && approval && (
        <div className="flex items-center gap-4 text-xs">
          <span className="text-green-600">✓ {approval.approved_by?.length || 0} approved</span>
          <span className="text-red-600">✗ {approval.rejected_by?.length || 0} rejected</span>
          {approval.edit_summary && (
            <span className="text-amber-600">✏️ Edit: {approval.edit_summary}</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        {/* Comment input */}
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional comment..."
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
        />

        <div className="flex gap-2 flex-wrap">
          {/* Draft -> Propose */}
          {status === 'draft' && (
            <button onClick={handlePropose} className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold">
              🔵 Propose for Approval
            </button>
          )}

          {/* Proposed -> Vote */}
          {(status === 'proposed' || status === 'edit_proposed') && (
            <>
              {!myVote && (
                <>
                  <button onClick={() => handleVote('approve')} className="flex-1 flex items-center justify-center gap-1 bg-green-500 text-white py-2 rounded-lg text-sm font-semibold">
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button onClick={() => handleVote('reject')} className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 rounded-lg text-sm font-semibold">
                    <XCircle size={14} /> Reject
                  </button>
                </>
              )}
              {myVote && (
                <p className="text-sm text-gray-500">
                  You voted: {myVote === 'approve' ? '✓ Approve' : '✗ Reject'}
                  <button onClick={() => handleVote(myVote === 'approve' ? 'reject' : 'approve')} className="ml-2 text-olm-blue underline">Change vote</button>
                </p>
              )}
              {/* Final approve (any coach can mark as approved) */}
              <button onClick={handleApprove} className="text-xs text-green-600 hover:underline">
                Mark as Approved ✓
              </button>
            </>
          )}

          {/* Approved -> Propose edit */}
          {status === 'approved' && (
            <>
              {!showEditForm ? (
                <button onClick={() => setShowEditForm(true)} className="flex items-center gap-1 text-sm text-amber-600 hover:underline">
                  <Edit size={14} /> Propose Edit
                </button>
              ) : (
                <div className="w-full space-y-2">
                  <input
                    type="text"
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    placeholder="Describe what you're changing..."
                    className="w-full px-3 py-2 border border-amber-200 rounded-lg text-sm bg-amber-50"
                  />
                  <div className="flex gap-2">
                    <button onClick={handleProposeEdit} disabled={!editSummary.trim()} className="flex-1 bg-amber-500 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
                      Submit Edit
                    </button>
                    <button onClick={() => setShowEditForm(false)} className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
