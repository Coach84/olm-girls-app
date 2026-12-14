import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePatternStore } from '../stores/patternStore';
import { useAuthStore } from '../stores/authStore';
import type { PatternType } from '../types';
import { Plus, Target, Shield, ArrowRightLeft, Flag, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { PatternAnimationPlayer } from '../components/patterns/PatternAnimationPlayer';
import { ApprovalPanel } from '../components/common/LifecycleWidgets';
import { ContentLifecycleRow } from '../components/common/ContentLifecycleRow';

const TYPE_LABELS: Record<PatternType, { label: string; icon: React.ReactNode; color: string }> = {
  offensive: { label: 'Offensive', icon: <Target size={14} />, color: 'bg-green-100 text-green-700' },
  defensive: { label: 'Defensive', icon: <Shield size={14} />, color: 'bg-red-100 text-red-700' },
  transition: { label: 'Transition', icon: <ArrowRightLeft size={14} />, color: 'bg-purple-100 text-purple-700' },
  'set-piece': { label: 'Set Piece', icon: <Flag size={14} />, color: 'bg-amber-100 text-amber-700' },
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-600' },
  proposed: { label: 'Proposed', color: 'bg-blue-100 text-blue-700' },
  voting: { label: 'Voting', color: 'bg-purple-100 text-purple-700' },
  approved: { label: 'Approved ✓', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700' },
};

export function PatternsPage() {
  const { patterns, fetchPatterns, getVoteResult, deletePattern, submitForVoting } = usePatternStore();

  useEffect(() => { fetchPatterns(); }, [fetchPatterns]);
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const isCoach = user?.role === 'coach';

  const [expanded, setExpanded] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<PatternType | 'all'>('all');

  const filtered = patterns.filter(
    (p) => typeFilter === 'all' || p.pattern_type === typeFilter
  );


  const handleDelete = (id: string) => {
    if (confirm('Delete this pattern?')) deletePattern(id);
  };

  const handleSubmitForVoting = (id: string) => {
    submitForVoting(id, 5);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Patterns of Play</h2>
          <p className="text-gray-500 text-sm">{patterns.length} patterns</p>
        </div>
        {isCoach && (
          <Link
            to="/patterns/new"
            className="flex items-center gap-1 bg-olm-blue text-white px-3 py-2 rounded-lg text-sm font-semibold"
          >
            <Plus size={16} /> New Pattern
          </Link>
        )}
      </div>

      {/* Type filter */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        <button
          onClick={() => setTypeFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
            typeFilter === 'all' ? 'bg-olm-blue text-white' : 'bg-gray-100 text-gray-600'
          }`}
        >
          All
        </button>
        {(Object.entries(TYPE_LABELS) as [PatternType, typeof TYPE_LABELS[PatternType]][]).map(([key, { label, icon }]) => (
          <button
            key={key}
            onClick={() => setTypeFilter(key)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              typeFilter === key ? 'bg-olm-blue text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Target size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500 font-medium">No patterns yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Create offensive and defensive patterns for the team to follow.
          </p>
          {isCoach && (
            <Link to="/patterns/new" className="inline-block mt-4 bg-olm-blue text-white px-4 py-2 rounded-lg text-sm font-semibold">
              + Create Pattern
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((pattern) => {
            const typeInfo = TYPE_LABELS[pattern.pattern_type];
            const statusInfo = STATUS_LABELS[pattern.status];
            const voteResult = getVoteResult(pattern.id);
            const isExpanded = expanded === pattern.id;

            return (
              <div key={pattern.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div
                  className="p-4 cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpanded(isExpanded ? null : pattern.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-gray-900">{pattern.title}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${typeInfo.color}`}>
                          {typeInfo.icon} {typeInfo.label}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 line-clamp-2">{pattern.description}</p>
                      {pattern.status === 'voting' && (
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          <span className="text-green-600">✓ {voteResult.approved} approve</span>
                          <span className="text-red-600">✗ {voteResult.rejected} reject</span>
                          {voteResult.deadline && (
                            <span className="text-gray-400 flex items-center gap-1">
                              <Clock size={10} />
                              Deadline: {new Date(voteResult.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {isExpanded ? <ChevronUp size={18} className="text-gray-400 mt-1" /> : <ChevronDown size={18} className="text-gray-400 mt-1" />}
                  </div>
                </div>

                {/* Lifecycle row */}
                <div className="px-4 pb-2">
                  <ContentLifecycleRow
                    contentType="pattern"
                    contentId={pattern.id}
                    contentTitle={pattern.title}
                    editLink={`/patterns/${pattern.id}/edit`}
                    voteMode="majority"
                  />
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 p-4 space-y-4">
                    {/* Instructions */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-1">📋 Instructions</h4>
                      <p className="text-sm text-gray-600 whitespace-pre-wrap">{pattern.instructions}</p>
                    </div>

                    {/* Animation player */}
                    {pattern.frames.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">🎬 Animation</h4>
                        <PatternAnimationPlayer frames={pattern.frames} title={pattern.title} />
                      </div>
                    )}

                    {/* Approval & Lifecycle */}
                    {isCoach && (
                      <ApprovalPanel
                        contentType="pattern"
                        contentId={pattern.id}
                        contentTitle={pattern.title}
                      />
                    )}

                    {/* Actions */}
                    {isCoach && (
                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        {pattern.status === 'draft' && (
                          <>
                            <button
                              onClick={() => navigate(`/patterns/${pattern.id}/edit`)}
                              className="flex-1 bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => handleSubmitForVoting(pattern.id)}
                              className="flex-1 bg-purple-500 text-white py-2 rounded-lg text-sm font-semibold"
                            >
                              🗳️ Submit for Vote
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(pattern.id)}
                          className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    )}

                    <div className="text-xs text-gray-400">
                      Created by {pattern.created_by_name || 'Unknown'} • {new Date(pattern.created_at).toLocaleDateString()}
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
