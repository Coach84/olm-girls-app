import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { useSessionStore } from '../stores/sessionStore';
import { aiRegistry } from '../services/ai/provider';
import { GeminiProvider } from '../services/ai/gemini';
import { MockAIProvider } from '../services/ai/mock';
import {
  DEFAULT_MONDAY_CONDITIONS,
  DEFAULT_THURSDAY_CONDITIONS,
  DRILL_CATEGORY_LABELS,
  type Drill,
  type SessionPrompt,
  type TrainingConditions,
} from '../types';
import {
  ArrowLeft,
  Sparkles,
  Plus,
  Trash2,

  Clock,

  Loader2,
  Save,
  Copy,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import { PitchView } from '../components/pitch/PitchView';

type SplitMode = 'all' | 'random' | 'by-position' | 'custom';

interface SessionDrillEntry {
  id: string;
  drill: Drill;
  duration_override?: number;
  coach_lead_name: string;
  notes: string;
  // Parallel group: drills with same group_id run at the same time
  group_id: string;
  // How to split girls between parallel drills
  split_mode?: SplitMode;
}

export function CreateSessionPage() {
  const { user } = useAuthStore();
  const { drills, fetchDrills } = useDrillStore();
  const { createDrill } = useDrillStore();
  const { createSession } = useSessionStore();
  const navigate = useNavigate();

  // Session metadata
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [dayType, setDayType] = useState<'monday' | 'thursday'>('monday');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');

  // Session drills
  const [sessionDrills, setSessionDrills] = useState<SessionDrillEntry[]>([]);
  const [tldr, setTldr] = useState('');

  // AI generation
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Drill picker
  const [showDrillPicker, setShowDrillPicker] = useState(false);
  const [drillSearch, setDrillSearch] = useState('');
  const [expandedDrill, setExpandedDrill] = useState<string | null>(null);

  // Saving
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const conditions: TrainingConditions =
    dayType === 'monday' ? DEFAULT_MONDAY_CONDITIONS : DEFAULT_THURSDAY_CONDITIONS;

  useEffect(() => {
    fetchDrills();
  }, [fetchDrills]);

  const totalDuration = sessionDrills.reduce(
    (sum, d) => sum + (d.duration_override || d.drill.duration_minutes),
    0
  );

  // AI Generate full session
  const handleAIGenerate = async () => {
    if (!theme.trim()) {
      setAiError('Enter a theme first');
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const apiKey = localStorage.getItem('gemini_api_key');
      try {
        aiRegistry.getActive();
      } catch {
        if (apiKey) {
          aiRegistry.register(new GeminiProvider(apiKey));
          aiRegistry.setActive('gemini');
        } else {
          aiRegistry.register(new MockAIProvider());
          aiRegistry.setActive('mock');
        }
      }

      const prompt: SessionPrompt = {
        theme: theme.trim(),
        day_type: dayType,
        total_duration_minutes: conditions.duration_minutes,
        num_players: conditions.expected_players,
        num_coaches: conditions.num_coaches,
        pitch_width_m: conditions.pitch_width_m,
        pitch_height_m: conditions.pitch_height_m,
      };

      const result = await aiRegistry.getActive().generateSession(prompt);

      // Convert generated drills into session entries
      const entries: SessionDrillEntry[] = result.drills.map((gd) => ({
        id: crypto.randomUUID(),
        drill: {
          id: crypto.randomUUID(),
          ...gd,
          created_by: user?.id || '',
          created_by_name: user?.name || '',
          ai_generated: true,
          pitch_width_m: conditions.pitch_width_m,
          pitch_height_m: conditions.pitch_height_m,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        coach_lead_name: '',
        notes: '',
        group_id: crypto.randomUUID(),
      }));

      setSessionDrills(entries);
      setTitle(result.title);
      setTldr(result.tldr);
    } catch (err) {
      setAiError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  // Add existing drill from library
  const handleAddDrill = (drill: Drill) => {
    setSessionDrills((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        drill,
        coach_lead_name: '',
        notes: '',
        group_id: crypto.randomUUID(),
      },
    ]);
    setShowDrillPicker(false);
    setDrillSearch('');
  };

  // Remove drill
  const handleRemoveDrill = (index: number) => {
    setSessionDrills((prev) => prev.filter((_, i) => i !== index));
  };

  // Move drill up/down
  const handleMoveDrill = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sessionDrills.length) return;
    const items = [...sessionDrills];
    const [moved] = items.splice(index, 1);
    items.splice(newIndex, 0, moved);
    setSessionDrills(items);
  };

  // Update drill entry
  const updateDrillEntry = (index: number, updates: Partial<SessionDrillEntry>) => {
    setSessionDrills((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...updates } : d))
    );
  };

  // Generate TLDR
  const generateTLDR = () => {
    const isMonday = dayType === 'monday';
    const lines = sessionDrills.map(
      (d, i) =>
        `${i + 1}️⃣ ${d.drill.title} (${d.duration_override || d.drill.duration_minutes} min)${d.coach_lead_name ? ` — ${d.coach_lead_name}` : ''}`
    );
    const text = `⚽ *OLM Girls ${isMonday ? 'Monday' : 'Thursday'} Training — ${date}*
🎯 Theme: ${theme || title}

${lines.join('\n')}

⏱ Total: ${totalDuration} min
💪 Let's go! 🏴󠁧󠁢󠁳󠁣󠁴󠁿`;
    setTldr(text);
  };

  // Copy TLDR
  const handleCopyTLDR = () => {
    navigator.clipboard.writeText(tldr);
  };

  // Save session
  const handleSave = async () => {
    if (!user || sessionDrills.length === 0) return;
    setSaving(true);
    setSaveError(null);

    try {
      // First save any AI-generated drills to the library
      const savedDrills: SessionDrillEntry[] = [];
      for (const entry of sessionDrills) {
        if (entry.drill.ai_generated && !drills.find((d) => d.id === entry.drill.id)) {
          const saved = await createDrill({
            ...entry.drill,
            created_by: user.id,
            created_by_name: user.name,
          });
          savedDrills.push({ ...entry, drill: saved });
        } else {
          savedDrills.push(entry);
        }
      }

      await createSession(
        {
          title: title || `${theme} — ${dayType === 'monday' ? 'Monday' : 'Thursday'} ${date}`,
          theme,
          date,
          day_type: dayType,
          total_duration_minutes: totalDuration,
          tldr,
          notes: '',
          created_by: user.id,
          created_by_name: user.name,
          status,
        },
        savedDrills.map((d) => ({
          drill_id: d.drill.id,
          drill: d.drill,
          duration_override: d.duration_override,
          coach_lead_name: d.coach_lead_name,
          notes: d.notes,
        }))
      );

      navigate('/sessions');
    } catch (err) {
      setSaveError((err as Error).message);
      setSaving(false);
    }
  };

  const filteredDrills = drills.filter(
    (d) =>
      !drillSearch ||
      d.title.toLowerCase().includes(drillSearch.toLowerCase()) ||
      d.tags.some((t) => t.toLowerCase().includes(drillSearch.toLowerCase()))
  );

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Training Session</h2>

      {/* Session metadata */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Training Day</label>
            <select
              value={dayType}
              onChange={(e) => setDayType(e.target.value as 'monday' | 'thursday')}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
            >
              <option value="monday">Monday ({conditions.expected_players} players, {conditions.duration_minutes} min)</option>
              <option value="thursday">Thursday ({conditions.expected_players} players, {conditions.duration_minutes} min)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Theme *</label>
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="e.g., Passing out from the back, Quick transitions, 1v1 confidence"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Session Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Auto-generated from theme if left blank"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
          />
        </div>

        {/* AI Generate button */}
        <button
          onClick={handleAIGenerate}
          disabled={aiLoading || !theme.trim()}
          className="w-full bg-gradient-to-r from-purple-500 to-blue-500 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-shadow disabled:opacity-50"
        >
          {aiLoading ? (
            <><Loader2 size={18} className="spinner" /> Generating full session...</>
          ) : (
            <><Sparkles size={18} /> Generate Full Session with AI</>
          )}
        </button>
        {aiError && (
          <p className="text-red-500 text-sm">{aiError}</p>
        )}
      </div>

      {/* Session drills */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            Session Drills
            <span className="text-sm font-normal text-gray-500">
              ({sessionDrills.length} drills • {totalDuration} min total)
            </span>
          </h3>
          <button
            onClick={() => setShowDrillPicker(true)}
            className="flex items-center gap-1 text-sm text-olm-blue font-semibold hover:underline"
          >
            <Plus size={16} /> Add from library
          </button>
        </div>

        {sessionDrills.length === 0 ? (
          <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
            <p className="text-gray-500">No drills yet.</p>
            <p className="text-gray-400 text-sm mt-1">
              Use AI to generate a full session, or add drills from the library.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessionDrills.map((entry, index) => (
              <div
                key={entry.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden"
              >
                {/* Drill header */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50"
                  onClick={() =>
                    setExpandedDrill(expandedDrill === entry.id ? null : entry.id)
                  }
                >
                  <div className="text-gray-400 flex flex-col gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveDrill(index, 'up'); }}
                      disabled={index === 0}
                      className="hover:text-gray-600 disabled:opacity-30"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveDrill(index, 'down'); }}
                      disabled={index === sessionDrills.length - 1}
                      className="hover:text-gray-600 disabled:opacity-30"
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>

                  <span className="text-lg font-bold text-gray-300 w-6">{index + 1}</span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-gray-900 truncate">{entry.drill.title}</h4>
                      {entry.drill.ai_generated && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full shrink-0">✨ AI</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock size={10} />
                        {entry.duration_override || entry.drill.duration_minutes} min
                      </span>
                      <span>{DRILL_CATEGORY_LABELS[entry.drill.category]}</span>
                      {entry.coach_lead_name && (
                        <span className="text-olm-blue">👤 {entry.coach_lead_name}</span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={(e) => { e.stopPropagation(); handleRemoveDrill(index); }}
                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* Expanded drill detail */}
                {expandedDrill === entry.id && (
                  <div className="border-t border-gray-100 p-4 bg-gray-50 space-y-4">
                    <p className="text-sm text-gray-600">{entry.drill.description}</p>

                    {entry.drill.pitch_elements.length > 0 && (
                      <PitchView elements={entry.drill.pitch_elements} />
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                          Duration (min)
                        </label>
                        <input
                          type="number"
                          value={entry.duration_override || entry.drill.duration_minutes}
                          onChange={(e) =>
                            updateDrillEntry(index, {
                              duration_override: Number(e.target.value),
                            })
                          }
                          min={1}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                          Coach Lead
                        </label>
                        <input
                          type="text"
                          value={entry.coach_lead_name}
                          onChange={(e) =>
                            updateDrillEntry(index, { coach_lead_name: e.target.value })
                          }
                          placeholder="e.g., Mark, Gerry"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    {/* Parallel & Split controls */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                          Run With (Parallel Group)
                        </label>
                        <select
                          value={entry.group_id}
                          onChange={(e) => updateDrillEntry(index, { group_id: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          <option value={entry.group_id}>Solo (sequential)</option>
                          {sessionDrills
                            .filter((d, i2) => i2 !== index && d.group_id !== entry.group_id)
                            .map((d) => (
                              <option key={d.id} value={d.group_id}>
                                Parallel with: {d.drill.title.substring(0, 25)}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                          Girl Split
                        </label>
                        <select
                          value={entry.split_mode || 'all'}
                          onChange={(e) => updateDrillEntry(index, { split_mode: e.target.value as SplitMode })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          <option value="all">All girls together</option>
                          <option value="random">Random split</option>
                          <option value="by-position">By position group</option>
                          <option value="custom">Custom groups</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Notes</label>
                      <textarea
                        value={entry.notes}
                        onChange={(e) => updateDrillEntry(index, { notes: e.target.value })}
                        placeholder="Any notes for this drill in the session..."
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
                      />
                    </div>

                    {entry.drill.coaching_points.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold text-gray-500 mb-1">Coaching Points</h5>
                        <ul className="text-xs text-gray-600 space-y-1">
                          {entry.drill.coaching_points.map((p, i) => (
                            <li key={i}>• {p}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {entry.drill.progressions.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold text-gray-500 mb-1">Progressions</h5>
                        <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
                          {entry.drill.progressions.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TLDR Section */}
      {sessionDrills.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900">📱 WhatsApp TLDR</h3>
            <div className="flex gap-2">
              <button
                onClick={generateTLDR}
                className="text-sm text-olm-blue font-semibold hover:underline"
              >
                Generate
              </button>
              {tldr && (
                <button
                  onClick={handleCopyTLDR}
                  className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
                >
                  <Copy size={14} /> Copy
                </button>
              )}
            </div>
          </div>
          {tldr ? (
            <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg font-sans">
              {tldr}
            </pre>
          ) : (
            <p className="text-sm text-gray-400">
              Click "Generate" to create a WhatsApp-friendly summary.
            </p>
          )}
        </div>
      )}

      {/* Save buttons */}
      {sessionDrills.length > 0 && (
        <div className="space-y-3">
          {saveError && (
            <p className="text-red-500 text-sm">{saveError}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => { setStatus('draft'); handleSave(); }}
              disabled={saving}
              className="bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              {saving && status === 'draft' ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              onClick={() => { setStatus('published'); handleSave(); }}
              disabled={saving}
              className="bg-olm-green text-white py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save size={18} />
              {saving && status === 'published' ? 'Publishing...' : 'Publish Session'}
            </button>
          </div>
        </div>
      )}

      {/* Drill picker modal */}
      {showDrillPicker && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Add Drill from Library</h3>
                <button
                  onClick={() => { setShowDrillPicker(false); setDrillSearch(''); }}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ×
                </button>
              </div>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={drillSearch}
                  onChange={(e) => setDrillSearch(e.target.value)}
                  placeholder="Search drills..."
                  autoFocus
                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {filteredDrills.length === 0 ? (
                <p className="text-center text-gray-400 py-8">
                  {drills.length === 0 ? 'No drills in library yet. Create some first!' : 'No drills match your search.'}
                </p>
              ) : (
                filteredDrills.map((drill) => (
                  <button
                    key={drill.id}
                    onClick={() => handleAddDrill(drill)}
                    className="w-full text-left p-3 hover:bg-blue-50 rounded-lg transition-colors mb-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 text-sm">{drill.title}</span>
                      {drill.ai_generated && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">✨</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                      <span>{drill.duration_minutes} min</span>
                      <span>{DRILL_CATEGORY_LABELS[drill.category]}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
