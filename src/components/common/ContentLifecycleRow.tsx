import { useApprovalStore } from '../../stores/approvalStore';
import { useAuthStore } from '../../stores/authStore';
import { STATUS_CONFIG, formatDeadline, isDeadlinePassed, type ContentStatus } from '../../lib/lifecycle';
import { CheckCircle, XCircle, Edit, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ContentLifecycleRowProps {
  contentType: 'drill' | 'session' | 'pattern' | 'scenario';
  contentId: string;
  contentTitle: string;
  editLink?: string;
  /** For drills/sessions: simple accept or edit. For patterns/scenarios: majority vote */
  voteMode: 'simple' | 'majority';
  sessionDate?: string;
  onEdit?: () => void;
}

/**
 * Compact lifecycle row shown on every content card
 * Shows: status badge, deadline, vote counts, quick actions (edit, approve, reject)
 */
export function ContentLifecycleRow({
  contentType,
  contentId,
  contentTitle,
  editLink,
  voteMode,
  sessionDate,
  onEdit,
}: ContentLifecycleRowProps) {
  const { user } = useAuthStore();
  const { getApproval, createApproval, updateStatus, addVote } = useApprovalStore();
  const isCoach = user?.role === 'coach';

  if (!isCoach || !user) return null;

  let approval = getApproval(contentType, contentId);
  const status: ContentStatus = approval?.status || 'draft';
  const config = STATUS_CONFIG[status];
  const myVote = approval?.approved_by?.includes(user.id) ? 'approve'
    : approval?.rejected_by?.includes(user.id) ? 'reject' : null;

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

  const handlePropose = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await ensureApproval();
    let deadline: string | undefined;
    if ((contentType === 'drill' || contentType === 'session') && sessionDate) {
      const d = new Date(sessionDate);
      d.setHours(d.getHours() - 1);
      deadline = d.toISOString();
    } else if (contentType === 'pattern' || contentType === 'scenario') {
      const d = new Date();
      d.setDate(d.getDate() + 5);
      deadline = d.toISOString();
    } else {
      const d = new Date();
      d.setHours(d.getHours() + 24);
      deadline = d.toISOString();
    }
    updateStatus(contentType, contentId, 'proposed', user.name);
    if (deadline) {
      useApprovalStore.setState((state) => ({
        approvals: state.approvals.map((a) =>
          a.content_type === contentType && a.content_id === contentId ? { ...a, deadline } : a
        ),
      }));
    }
  };

  const handleApprove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await ensureApproval();
    if (voteMode === 'simple') {
      updateStatus(contentType, contentId, 'approved', user.name);
    } else {
      addVote(contentType, contentId, user.id, 'approve', user.name);
    }
  };

  const handleReject = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await ensureApproval();
    if (voteMode === 'simple') {
      updateStatus(contentType, contentId, 'draft', user.name, 'Needs changes');
    } else {
      addVote(contentType, contentId, user.id, 'reject', user.name);
    }
  };

  const handleMarkApproved = async (e: React.MouseEvent) => {
    e.stopPropagation();
    updateStatus(contentType, contentId, 'approved', user.name);
  };

  const handleProposeEdit = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await ensureApproval();
    updateStatus(contentType, contentId, 'edit_proposed', user.name, 'Edit proposed');
  };

  return (
    <div className="flex items-center gap-2 flex-wrap mt-2 pt-2 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
      {/* Status badge */}
      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${config.bgColor} ${config.color}`}>
        {config.icon} {config.label}
      </span>

      {/* Deadline */}
      {approval?.deadline && (status === 'proposed' || status === 'edit_proposed') && (
        <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full ${
          isDeadlinePassed(approval.deadline) ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'
        }`}>
          <Clock size={9} /> {formatDeadline(approval.deadline)}
        </span>
      )}

      {/* Vote counts for majority mode */}
      {voteMode === 'majority' && (status === 'proposed' || status === 'edit_proposed') && approval && (
        <span className="text-xs text-gray-400">
          <span className="text-green-600">✓{approval.approved_by?.length || 0}</span>
          {' '}
          <span className="text-red-600">✗{approval.rejected_by?.length || 0}</span>
        </span>
      )}

      <div className="flex-1" />

      {/* Actions */}
      {status === 'draft' && (
        <button onClick={handlePropose} className="text-xs bg-blue-500 text-white px-2.5 py-1 rounded-lg font-medium hover:bg-blue-600">
          Propose
        </button>
      )}

      {(status === 'proposed' || status === 'edit_proposed') && (
        <>
          {myVote !== 'approve' && (
            <button onClick={handleApprove} className="text-xs bg-green-500 text-white px-2.5 py-1 rounded-lg font-medium hover:bg-green-600 flex items-center gap-1">
              <CheckCircle size={11} /> {voteMode === 'simple' ? 'Accept' : 'Approve'}
            </button>
          )}
          {myVote !== 'reject' && (
            <button onClick={handleReject} className="text-xs bg-red-500 text-white px-2.5 py-1 rounded-lg font-medium hover:bg-red-600 flex items-center gap-1">
              <XCircle size={11} /> {voteMode === 'simple' ? 'Needs Edit' : 'Reject'}
            </button>
          )}
          {myVote && (
            <span className="text-xs text-gray-400">
              You: {myVote === 'approve' ? '✓' : '✗'}
            </span>
          )}
          {voteMode === 'majority' && (
            <button onClick={handleMarkApproved} className="text-xs text-green-600 hover:underline">
              Finalise ✓
            </button>
          )}
        </>
      )}

      {status === 'approved' && (
        <button onClick={handleProposeEdit} className="text-xs text-amber-600 hover:underline flex items-center gap-1">
          <Edit size={11} /> Propose Change
        </button>
      )}

      {/* Edit button — always visible for coaches */}
      {editLink ? (
        <Link to={editLink} onClick={(e) => e.stopPropagation()} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium hover:bg-gray-200 flex items-center gap-1">
          <Edit size={11} /> Edit
        </Link>
      ) : onEdit ? (
        <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium hover:bg-gray-200 flex items-center gap-1">
          <Edit size={11} /> Edit
        </button>
      ) : null}
    </div>
  );
}
