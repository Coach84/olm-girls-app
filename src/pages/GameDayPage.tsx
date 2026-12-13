import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { FeedbackWidget } from '../components/common/FeedbackWidget';
import { PitchView } from '../components/pitch/PitchView';
import { Plus, Calendar, Flame } from 'lucide-react';

interface GameEvent {
  id: string;
  date: string;
  opponent: string;
  venue: string;
  warm_up_drill_ids: string[];
  result?: string;
  notes?: string;
  created_at: string;
}

export function GameDayPage() {
  const { user } = useAuthStore();
  const { drills } = useDrillStore();
  const isCoach = user?.role === 'coach';

  const [games, setGames] = useState<GameEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [opponent, setOpponent] = useState('');
  const [venue, setVenue] = useState('');
  const [selectedDrillIds, setSelectedDrillIds] = useState<string[]>([]);
  const [expandedGame, setExpandedGame] = useState<string | null>(null);

  // Result entry
  const [editingResult, setEditingResult] = useState<string | null>(null);
  const [resultText, setResultText] = useState('');
  const [resultNotes, setResultNotes] = useState('');

  const warmUpDrills = drills.filter((d) => d.category === 'warm-up' || d.tags.includes('warm-up'));

  const handleCreate = () => {
    if (!opponent.trim()) return;
    setGames((prev) => [{
      id: crypto.randomUUID(),
      date, opponent: opponent.trim(), venue: venue.trim(),
      warm_up_drill_ids: selectedDrillIds,
      created_at: new Date().toISOString(),
    }, ...prev]);
    setOpponent(''); setVenue(''); setSelectedDrillIds([]); setShowForm(false);
  };

  const handleSaveResult = (gameId: string) => {
    setGames((prev) => prev.map((g) => g.id === gameId ? { ...g, result: resultText, notes: resultNotes } : g));
    setEditingResult(null); setResultText(''); setResultNotes('');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Game Day</h2>
          <p className="text-gray-500 text-sm">Warm-ups, results & match feedback</p>
        </div>
        {isCoach && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1 bg-olm-blue text-white px-3 py-1.5 rounded-lg text-sm font-semibold">
            <Plus size={16} /> Add Match
          </button>
        )}
      </div>

      {showForm && isCoach && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-sm">New Match</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-medium text-gray-500">Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
            <div><label className="text-xs font-medium text-gray-500">Venue</label><input type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Home / Away" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
          </div>
          <div><label className="text-xs font-medium text-gray-500">Opponent</label><input type="text" value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="Team name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>

          {warmUpDrills.length > 0 && (
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Warm-up Drills</label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {warmUpDrills.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                    <input type="checkbox" checked={selectedDrillIds.includes(d.id)} onChange={(e) => {
                      setSelectedDrillIds((prev) => e.target.checked ? [...prev, d.id] : prev.filter((id) => id !== d.id));
                    }} />
                    <span className="text-sm">{d.title}</span>
                    <span className="text-xs text-gray-400">{d.duration_minutes}min</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <button onClick={handleCreate} disabled={!opponent.trim()} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">Create Match</button>
        </div>
      )}

      {games.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Calendar size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500">No matches yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {games.map((game) => {
            const isExpanded = expandedGame === game.id;
            const gameDrills = game.warm_up_drill_ids.map((id) => drills.find((d) => d.id === id)).filter(Boolean);
            return (
              <div key={game.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandedGame(isExpanded ? null : game.id)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-sm">vs {game.opponent}</h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span><Calendar size={10} className="inline mr-1" />{new Date(game.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                        {game.venue && <span>📍 {game.venue}</span>}
                      </div>
                    </div>
                    {game.result ? (
                      <span className="text-sm font-bold text-olm-blue">{game.result}</span>
                    ) : (
                      <span className="text-xs text-gray-400">No result</span>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 p-4 space-y-4">
                    {/* Warm-up drills */}
                    {gameDrills.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1 mb-2"><Flame size={14} /> Warm-up</h4>
                        {gameDrills.map((d) => d && (
                          <div key={d.id} className="bg-gray-50 rounded-lg p-3 mb-2">
                            <span className="font-medium text-sm">{d.title}</span>
                            <span className="text-xs text-gray-500 ml-2">{d.duration_minutes}min</span>
                            {d.pitch_elements.length > 0 && <PitchView elements={d.pitch_elements} height={160} />}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Result entry */}
                    {isCoach && !game.result && (
                      <div>
                        {editingResult === game.id ? (
                          <div className="space-y-2">
                            <input type="text" value={resultText} onChange={(e) => setResultText(e.target.value)} placeholder="e.g., 3-1 Win" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                            <textarea value={resultNotes} onChange={(e) => setResultNotes(e.target.value)} placeholder="Match notes..." rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none" />
                            <button onClick={() => handleSaveResult(game.id)} className="bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold">Save Result</button>
                          </div>
                        ) : (
                          <button onClick={() => setEditingResult(game.id)} className="text-sm text-olm-blue hover:underline">+ Add result</button>
                        )}
                      </div>
                    )}

                    {game.notes && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-1">📝 Notes</h4>
                        <p className="text-sm text-gray-600">{game.notes}</p>
                      </div>
                    )}

                    {/* Post-match feedback */}
                    <FeedbackWidget targetType="session" targetId={`game-${game.id}`} title="Match Feedback" />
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
