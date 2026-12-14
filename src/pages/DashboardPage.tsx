import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useApprovalStore } from '../stores/approvalStore';
import { StatusBadge, DeadlineBadge } from '../components/common/LifecycleWidgets';
import {
  Dumbbell,
  ClipboardList,
  Sparkles,
  Target,
  Users,

  Plus,
  AlertTriangle,

  Bell,
} from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuthStore();
  const { fetchApprovals, getPendingApprovals, getUrgentApprovals } = useApprovalStore();

  useEffect(() => { fetchApprovals(); }, [fetchApprovals]);
  const isCoach = user?.role === 'coach';

  const pending = getPendingApprovals();
  const urgent = getUrgentApprovals();

  const contentTypeLinks: Record<string, string> = {
    drill: '/drills',
    session: '/sessions',
    pattern: '/patterns',
    scenario: '/team',
  };

  const contentTypeIcons: Record<string, string> = {
    drill: '🏋️',
    session: '📋',
    pattern: '🎯',
    scenario: '👕',
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome, {user?.name} 👋
        </h2>
        <p className="text-gray-500 mt-1">
          {isCoach
            ? "Here's your coaching hub."
            : "See what's coming up in training."}
        </p>
      </div>

      {/* Urgent approvals - red banner */}
      {isCoach && urgent.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
          <h3 className="font-semibold text-red-800 flex items-center gap-2 mb-2">
            <AlertTriangle size={16} />
            Urgent — Deadline within 24 hours ({urgent.length})
          </h3>
          <div className="space-y-2">
            {urgent.map((a) => (
              <Link
                key={a.id}
                to={contentTypeLinks[a.content_type] || '/'}
                className="flex items-center justify-between bg-white rounded-lg p-3 border border-red-100 hover:border-red-300 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span>{contentTypeIcons[a.content_type]}</span>
                  <div>
                    <span className="text-sm font-medium text-gray-900">{a.content_title}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StatusBadge status={a.status} />
                      <span className="text-xs text-gray-500">by {a.proposed_by_name}</span>
                    </div>
                  </div>
                </div>
                {a.deadline && <DeadlineBadge deadline={a.deadline} />}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Pending approvals */}
      {isCoach && pending.length > 0 && pending.length !== urgent.length && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
          <h3 className="font-semibold text-blue-800 flex items-center gap-2 mb-2">
            <Bell size={16} />
            Awaiting Your Review ({pending.length - urgent.length})
          </h3>
          <div className="space-y-2">
            {pending
              .filter((a) => !urgent.find((u) => u.id === a.id))
              .map((a) => (
                <Link
                  key={a.id}
                  to={contentTypeLinks[a.content_type] || '/'}
                  className="flex items-center justify-between bg-white rounded-lg p-3 border border-blue-100 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span>{contentTypeIcons[a.content_type]}</span>
                    <div>
                      <span className="text-sm font-medium text-gray-900">{a.content_title}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StatusBadge status={a.status} />
                        <span className="text-xs text-gray-500">by {a.proposed_by_name}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.deadline && <DeadlineBadge deadline={a.deadline} />}
                    <span className="text-xs text-green-600">✓{a.approved_by?.length || 0}</span>
                    <span className="text-xs text-red-600">✗{a.rejected_by?.length || 0}</span>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      )}

      {/* No pending items message */}
      {isCoach && pending.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div>
            <p className="text-sm font-medium text-green-800">All caught up!</p>
            <p className="text-xs text-green-600">No items waiting for approval.</p>
          </div>
        </div>
      )}

      {/* Quick actions for coaches */}
      {isCoach && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/drills/generate"
              className="flex items-center gap-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white p-4 rounded-xl hover:shadow-lg transition-shadow"
            >
              <Sparkles size={24} />
              <div>
                <p className="font-semibold">AI Generate</p>
                <p className="text-xs opacity-80">Create drill with AI</p>
              </div>
            </Link>
            <Link
              to="/drills/new"
              className="flex items-center gap-3 bg-olm-blue text-white p-4 rounded-xl hover:shadow-lg transition-shadow"
            >
              <Plus size={24} />
              <div>
                <p className="font-semibold">New Drill</p>
                <p className="text-xs opacity-80">Create manually</p>
              </div>
            </Link>
            <Link
              to="/sessions/new"
              className="flex items-center gap-3 bg-olm-green text-white p-4 rounded-xl hover:shadow-lg transition-shadow"
            >
              <ClipboardList size={24} />
              <div>
                <p className="font-semibold">New Session</p>
                <p className="text-xs opacity-80">Plan training</p>
              </div>
            </Link>
            <Link
              to="/patterns/new"
              className="flex items-center gap-3 bg-olm-gold text-white p-4 rounded-xl hover:shadow-lg transition-shadow"
            >
              <Target size={24} />
              <div>
                <p className="font-semibold">New Pattern</p>
                <p className="text-xs opacity-80">Create tactic</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Features */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Features
        </h3>

        <Link to="/drills" className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 hover:border-olm-blue hover:shadow-sm transition-all">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center"><Dumbbell size={24} className="text-olm-blue" /></div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">Drill Library</h4>
            <p className="text-sm text-gray-500">Browse, create, and share training drills</p>
          </div>
        </Link>

        <Link to="/sessions" className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 hover:border-olm-green hover:shadow-sm transition-all">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center"><ClipboardList size={24} className="text-olm-green" /></div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">Training Sessions</h4>
            <p className="text-sm text-gray-500">Full session plans with drills and timings</p>
          </div>
        </Link>

        <Link to="/patterns" className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 hover:border-amber-400 hover:shadow-sm transition-all">
          <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center"><Target size={24} className="text-olm-gold" /></div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">Patterns of Play</h4>
            <p className="text-sm text-gray-500">Animated tactical patterns with coach voting</p>
          </div>
        </Link>

        <Link to="/team" className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 hover:border-purple-400 hover:shadow-sm transition-all">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center"><Users size={24} className="text-purple-500" /></div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">Team Setup</h4>
            <p className="text-sm text-gray-500">Formation scenarios & player positions</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
