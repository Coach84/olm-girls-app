import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDrillStore } from '../stores/drillStore';
import { useAuthStore } from '../stores/authStore';
import { DRILL_CATEGORY_LABELS, type Drill } from '../types';
import { PitchView } from '../components/pitch/PitchView';
import { ArrowLeft, Clock, Users, Edit, Trash2, Sparkles, Copy, CopyPlus } from 'lucide-react';
import { ApprovalPanel } from '../components/common/LifecycleWidgets';
import { FeedbackWidget } from '../components/common/FeedbackWidget';

export function DrillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { drills, fetchDrills, deleteDrill, duplicateDrill } = useDrillStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [drill, setDrill] = useState<Drill | null>(null);

  useEffect(() => {
    if (drills.length === 0) fetchDrills();
  }, [drills.length, fetchDrills]);

  useEffect(() => {
    const found = drills.find((d) => d.id === id);
    if (found) setDrill(found);
  }, [drills, id]);

  const isCoach = user?.role === 'coach';

  const handleDelete = async () => {
    if (!id || !confirm('Are you sure you want to delete this drill?')) return;
    await deleteDrill(id);
    navigate('/drills');
  };

  const handleDuplicate = async () => {
    if (!drill || !user) return;
    try {
      const copy = await duplicateDrill(drill.id, user.id, user.name);
      navigate(`/drills/${copy.id}/edit`);
    } catch (err) {
      console.error('Failed to duplicate:', err);
    }
  };

  const handleCopyTLDR = () => {
    if (!drill) return;
    const tldr = `⚽ *${drill.title}*\n⏱ ${drill.duration_minutes} min | 👥 ${drill.min_players}-${drill.max_players} players\n\n${drill.description}\n\n🎯 Coaching Points:\n${drill.coaching_points.map((p) => `• ${p}`).join('\n')}`;
    navigator.clipboard.writeText(tldr);
  };

  if (!drill) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-olm-blue border-t-transparent rounded-full spinner mx-auto" />
        <p className="mt-3 text-gray-500">Loading drill...</p>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-2xl font-bold text-gray-900">{drill.title}</h2>
              {drill.ai_generated && (
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full flex items-center gap-1">
                  <Sparkles size={12} />
                  AI Generated
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
              <span className="flex items-center gap-1">
                <Clock size={14} />
                {drill.duration_minutes} min
              </span>
              <span className="flex items-center gap-1">
                <Users size={14} />
                {drill.min_players}-{drill.max_players} players
              </span>
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs">
                {DRILL_CATEGORY_LABELS[drill.category]}
              </span>
            </div>
          </div>
          {isCoach && (
            <div className="flex gap-2">
              <Link
                to={`/drills/${drill.id}/edit`}
                className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                title="Edit drill"
              >
                <Edit size={18} className="text-olm-blue" />
              </Link>
              <button
                onClick={handleDuplicate}
                className="p-2 hover:bg-green-50 rounded-lg transition-colors"
                title="Duplicate drill"
              >
                <CopyPlus size={18} className="text-green-600" />
              </button>
              <button
                onClick={handleCopyTLDR}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Copy WhatsApp summary"
              >
                <Copy size={18} className="text-gray-500" />
              </button>
              <button
                onClick={handleDelete}
                className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete drill"
              >
                <Trash2 size={18} className="text-red-500" />
              </button>
            </div>
          )}
        </div>

        <p className="text-gray-600 leading-relaxed">{drill.description}</p>

        {drill.pitch_elements.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-700 mb-2">Setup Diagram</h3>
            <PitchView elements={drill.pitch_elements} />
          </div>
        )}

        <div>
          <h3 className="font-semibold text-gray-700 mb-2">📋 Setup</h3>
          <p className="text-sm text-gray-600 whitespace-pre-wrap">{drill.setup}</p>
        </div>

        <div>
          <h3 className="font-semibold text-gray-700 mb-2">🎯 Coaching Points</h3>
          <ul className="space-y-2">
            {drill.coaching_points.map((point, i) => (
              <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-olm-blue font-bold mt-0.5">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-gray-700 mb-2">📈 Progressions</h3>
          <ol className="space-y-2 list-decimal list-inside">
            {drill.progressions.map((prog, i) => (
              <li key={i} className="text-sm text-gray-600">{prog}</li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="font-semibold text-gray-700 mb-2">⚙️ Equipment</h3>
          <div className="flex gap-2 flex-wrap">
            {drill.equipment.map((eq) => (
              <span key={eq} className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">{eq}</span>
            ))}
          </div>
        </div>

        {drill.tags.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-700 mb-2">🏷 Tags</h3>
            <div className="flex gap-2 flex-wrap">
              {drill.tags.map((tag) => (
                <span key={tag} className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-full">{tag}</span>
              ))}
            </div>
          </div>
        )}

        {/* Approval & Lifecycle */}
        {isCoach && (
          <ApprovalPanel
            contentType="drill"
            contentId={drill.id}
            contentTitle={drill.title}
          />
        )}

        {/* Feedback */}
        <FeedbackWidget targetType="drill" targetId={drill.id} title="Drill Feedback" />

        <div className="text-xs text-gray-400 pt-4 border-t border-gray-100">
          Created by {drill.created_by_name || 'Unknown'} • {new Date(drill.created_at).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}
