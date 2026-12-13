import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { FeedbackWidget } from '../components/common/FeedbackWidget';
import { PitchView } from '../components/pitch/PitchView';
import { Plus, Calendar, Flame, Trash2, Edit, ChevronDown, ChevronUp, X, Check, Search } from 'lucide-react';

interface WarmUpEntry {
  drill_id: string;
  drill_title: string;
  coach_lead: string;
  duration_override?: number;
}

interface GameEvent {
  id: string;
  date: string;
  opponent: string;
  venue: string;
  warm_ups: WarmUpEntry[];
  result?: string;
  notes?: string;
  created_by_name: string;
  created_at: string;
}

export function GameDayPage() {
  const { user } = useAuthStore();
  const { drills } = useDrillStore();
  const isCoach = user?.role === 'coach';

  const [games, setGames] = useState<GameEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGameId, setEditingGameId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [opponent, setOpponent] = useState('');
  const [venue, setVenue] = useState('');
  const [warmUps, setWarmUps] = useState<WarmUpEntry[]>([]);
  const [expandedGame, setExpandedGame] = useState<string | null>(null);

  // Drill picker
  const [showDrillPicker, setShowDrillPicker] = useState(false);
  const [drillSearch, setDrillSearch] = useState('');

  // Result
  const [editingResult, setEditingResult] = useState<string | null>(null);
  const [resultText, setResultText] = useState('');
  const [resultNotes, setResultNotes] = useState('');

  const warmUpDrills = drills.filter((d) => d.category === 'warm-up' || d.tags.some((t) => t.toLowerCase().includes('warm')));
  const allDrills = drillSearch
    ? drills.filter((d) => d.title.toLowerCase().includes(drillSearch.toLowerCase()))
    : drills;

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0]); setOpponent(''); setVenue(''); setWarmUps([]); setShowForm(false); setEditingGameId(null);
  };

  const handleAddWarmUp = (drillId: string, drillTitle: string) => {
    setWarmUps((prev) => [...prev, { drill_id: drillId, drill_title: drillTitle, coach_lead: '' }]);
    setShowDrillPicker(false); setDrillSearch('');
  };

  const handleSave = () => {
    if (!opponent.trim() || !user) return;
    if (editingGameId) {
      setGames((prev) => prev.map((g) => g.id === editingGameId ? { ...g, date, opponent: opponent.trim(), venue: venue.trim(), warm_ups: warmUps } : g));
    } else {
      setGames((prev) => [{ id: crypto.randomUUID(), date, opponent: opponent.trim(), venue: venue.trim(), warm_ups: warmUps, created_by_name: user.name, created_at: new Date().toISOString() }, ...prev]);
    }
    resetForm();
  };

  const handleEdit = (game: GameEvent) => {
    setEditingGameId(game.id); setDate(game.date); setOpponent(game.opponent); setVenue(game.venue); setWarmUps(game.warm_ups); setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this match?')) setGames((prev) => prev.filter((g) => g.id !== id));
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
          <p className="text-gray-500 text-sm">Warm-ups, results & feedback</p>
        </div>
        {isCoach && <button onClick={() => { resetForm(); setShowForm(true); }} className="flex items-center gap-1 bg-olm-blue text-white px-3 py-1.5 rounded-lg text-sm font-semibold"><Plus size={16} /> Add Match</button>}
      </div>

      {/* Create/Edit form */}
      {showForm && isCoach && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">{editingGameId ? 'Edit Match' : 'New Match'}</h3>
            <button onClick={resetForm} className="text-gray-400"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs font-medium text-gray-500">Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
            <div><label className="text-xs font-medium text-gray-500">Opponent</label><input type="text" value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="Team name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
            <div><label className="text-xs font-medium text-gray-500">Venue</label><input type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Home/Away" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
          </div>

          {/* Warm-up drills with coach assignment */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">Warm-up Drills</label>
              <button onClick={() => setShowDrillPicker(true)} className="text-xs text-olm-blue font-semibold hover:underline flex items-center gap-1"><Plus size={12} /> Add drill</button>
            </div>
            {warmUps.length === 0 ? (
              <p className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3 text-center">No warm-up drills added</p>
            ) : (
              <div className="space-y-2">
                {warmUps.map((wu, i) => (
                  <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
                    <span className="text-xs font-bold text-gray-300">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium truncate block">{wu.drill_title}</span>
                      <input
                        type="text"
                        value={wu.coach_lead}
                        onChange={(e) => setWarmUps((prev) => prev.map((w, j) => j === i ? { ...w, coach_lead: e.target.value } : w))}
                        placeholder="Coach lead (e.g., Mark)"
                        className="w-full px-2 py-1 border border-gray-200 rounded text-xs mt-1"
                      />
                    </div>
                    <button onClick={() => setWarmUps((prev) => prev.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500 shrink-0"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleSave} disabled={!opponent.trim()} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            {editingGameId ? 'Save Changes' : 'Create Match'}
          </button>
        </div>
      )}

      {/* Drill picker modal */}
      {showDrillPicker && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[70vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-sm">Select Warm-up Drill</h3>
                <button onClick={() => { setShowDrillPicker(false); setDrillSearch(''); }} className="text-gray-400">×</button>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input type="text" value={drillSearch} onChange={(e) => setDrillSearch(e.target.value)} placeholder="Search drills..." autoFocus className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {/* Show warm-up tagged drills first */}
              {warmUpDrills.length > 0 && !drillSearch && (
                <div className="mb-2">
                  <p className="text-xs text-gray-500 px-2 mb-1">Warm-up drills</p>
                  {warmUpDrills.map((d) => (
                    <button key={d.id} onClick={() => handleAddWarmUp(d.id, d.title)} className="w-full text-left p-2.5 hover:bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium">{d.title}</span>
                      <span className="text-xs text-gray-400 ml-2">{d.duration_minutes}min</span>
                    </button>
                  ))}
                  <div className="border-t border-gray-100 my-2" />
                  <p className="text-xs text-gray-500 px-2 mb-1">All drills</p>
                </div>
              )}
              {allDrills.map((d) => (
                <button key={d.id} onClick={() => handleAddWarmUp(d.id, d.title)} className="w-full text-left p-2.5 hover:bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium">{d.title}</span>
                  <span className="text-xs text-gray-400 ml-2">{d.duration_minutes}min</span>
                </button>
              ))}
              {allDrills.length === 0 && <p className="text-center text-gray-400 py-4 text-sm">No drills found</p>}
            </div>
          </div>
        </div>
      )}

      {/* Games list */}
      {games.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Calendar size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500">No matches yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {games.map((game) => {
            const isExp = expandedGame === game.id;
            return (
              <div key={game.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandedGame(isExp ? null : game.id)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-sm">vs {game.opponent}</h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span><Calendar size={10} className="inline mr-1" />{new Date(game.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                        {game.venue && <span>📍 {game.venue}</span>}
                        <span>🏋️ {game.warm_ups.length} warm-ups</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {game.result && <span className="text-sm font-bold text-olm-blue">{game.result}</span>}
                      {isCoach && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); handleEdit(game); }} className="p-1.5 text-gray-400 hover:text-olm-blue"><Edit size={14} /></button>
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(game.id); }} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                        </>
                      )}
                      {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                    </div>
                  </div>
                </div>

                {isExp && (
                  <div className="border-t border-gray-100 p-4 space-y-4">
                    {/* Warm-ups with coach leads */}
                    {game.warm_ups.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1 mb-2"><Flame size={14} /> Warm-up Plan</h4>
                        <div className="space-y-2">
                          {game.warm_ups.map((wu, i) => {
                            const drill = drills.find((d) => d.id === wu.drill_id);
                            return (
                              <div key={i} className="bg-gray-50 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium text-sm">{wu.drill_title}</span>
                                  {wu.coach_lead && <span className="text-xs text-olm-blue">👤 {wu.coach_lead}</span>}
                                </div>
                                {drill?.pitch_elements && drill.pitch_elements.length > 0 && (
                                  <PitchView elements={drill.pitch_elements} height={160} />
                                )}
                                {drill?.coaching_points && drill.coaching_points.length > 0 && (
                                  <ul className="mt-2 text-xs text-gray-500 space-y-0.5">
                                    {drill.coaching_points.slice(0, 3).map((p, j) => <li key={j}>• {p}</li>)}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Result */}
                    {isCoach && !game.result && editingResult !== game.id && (
                      <button onClick={() => setEditingResult(game.id)} className="text-sm text-olm-blue hover:underline">+ Add result</button>
                    )}
                    {editingResult === game.id && (
                      <div className="space-y-2">
                        <input type="text" value={resultText} onChange={(e) => setResultText(e.target.value)} placeholder="e.g., 3-1 Win" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                        <textarea value={resultNotes} onChange={(e) => setResultNotes(e.target.value)} placeholder="Match notes..." rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none" />
                        <div className="flex gap-2">
                          <button onClick={() => handleSaveResult(game.id)} className="bg-olm-green text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1"><Check size={14} /> Save</button>
                          <button onClick={() => setEditingResult(null)} className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm">Cancel</button>
                        </div>
                      </div>
                    )}
                    {game.result && <div><span className="text-sm font-bold">Result: {game.result}</span>{game.notes && <p className="text-sm text-gray-500 mt-1">{game.notes}</p>}</div>}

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
