import { useState } from 'react';
import { useFeedbackStore } from '../../stores/feedbackStore';
import { useAuthStore } from '../../stores/authStore';
import type { Feedback } from '../../types';
import { MessageSquare, Star, Send, Trash2 } from 'lucide-react';

interface FeedbackWidgetProps {
  targetType: Feedback['target_type'];
  targetId?: string;
  title?: string;
}

export function FeedbackWidget({ targetType, targetId, title }: FeedbackWidgetProps) {
  const { user } = useAuthStore();
  const { submitFeedback, getFeedbackFor, deleteFeedback } = useFeedbackStore();
  const isCoach = user?.role === 'coach';

  const [content, setContent] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const feedback = getFeedbackFor(targetType, targetId);
  const displayFeedback = showAll ? feedback : feedback.slice(0, 3);

  const handleSubmit = async () => {
    if (!content.trim() || !user) return;
    setSubmitting(true);
    setError(null);

    const result = await submitFeedback({
      target_type: targetType,
      target_id: targetId,
      user_id: user.id,
      user_name: user.name,
      user_role: user.role,
      content: content.trim(),
      rating: rating > 0 ? rating : undefined,
    });

    if (result.success) {
      setContent('');
      setRating(0);
    } else {
      setError(result.error || 'Failed to submit');
    }
    setSubmitting(false);
  };

  const roleEmoji: Record<string, string> = { coach: '🏋️', player: '⚽', parent: '👨‍👩‍👧' };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
          <MessageSquare size={14} />
          {title || 'Feedback'} ({feedback.length})
        </h4>
      </div>

      {/* Submit form */}
      {user && (
        <div className="p-3 border-b border-gray-100">
          {/* Star rating */}
          <div className="flex items-center gap-1 mb-2">
            <span className="text-xs text-gray-500 mr-1">Rating:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => setRating(s === rating ? 0 : s)} className="p-0.5">
                <Star size={16} className={s <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
              </button>
            ))}
            {rating > 0 && <span className="text-xs text-gray-400 ml-1">{rating}/5</span>}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                user.role === 'coach' ? 'Add coach feedback...'
                : user.role === 'player' ? 'What did you think?'
                : 'Feedback on behalf of your child...'
              }
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || !content.trim()}
              className="bg-olm-blue text-white px-3 py-2 rounded-lg disabled:opacity-50"
            >
              <Send size={14} />
            </button>
          </div>
          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        </div>
      )}

      {/* Feedback list */}
      {feedback.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {displayFeedback.map((f) => (
            <div key={f.id} className="px-4 py-2.5">
              <div className="flex items-center justify-between mb-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">{roleEmoji[f.user_role] || '👤'}</span>
                  <span className="text-xs font-semibold text-gray-700">{f.user_name}</span>
                  <span className="text-xs text-gray-400 capitalize">({f.user_role})</span>
                  {f.rating && (
                    <span className="text-xs text-amber-500">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">
                    {new Date(f.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isCoach && (
                    <button onClick={() => deleteFeedback(f.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={12} /></button>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-600">{f.content}</p>
            </div>
          ))}
          {feedback.length > 3 && (
            <button onClick={() => setShowAll(!showAll)} className="w-full py-2 text-xs text-olm-blue hover:underline text-center">
              {showAll ? 'Show less' : `Show all ${feedback.length} comments`}
            </button>
          )}
        </div>
      ) : (
        <div className="px-4 py-4 text-center text-xs text-gray-400">No feedback yet</div>
      )}
    </div>
  );
}
