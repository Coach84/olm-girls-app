import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { aiRegistry } from '../services/ai/provider';
import { GeminiProvider } from '../services/ai/gemini';
import { MockAIProvider } from '../services/ai/mock';
import {
  DRILL_CATEGORY_LABELS,
  DEFAULT_MONDAY_CONDITIONS,
  DEFAULT_THURSDAY_CONDITIONS,
  type DrillCategory,
  type DrillPrompt,
  type GeneratedDrill,
} from '../types';
import { Sparkles, Loader2, Save, RotateCcw } from 'lucide-react';
import { PitchView } from '../components/pitch/PitchView';

export function GenerateDrillPage() {
  const { user } = useAuthStore();
  const { createDrill } = useDrillStore();
  const navigate = useNavigate();

  const [theme, setTheme] = useState('');
  const [category, setCategory] = useState<DrillCategory | ''>('');
  const [duration, setDuration] = useState(15);
  const [numPlayers, setNumPlayers] = useState(12);
  const [dayType, setDayType] = useState<'monday' | 'thursday'>('monday');
  const [specificFocus, setSpecificFocus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedDrill | null>(null);

  const conditions = dayType === 'monday' ? DEFAULT_MONDAY_CONDITIONS : DEFAULT_THURSDAY_CONDITIONS;

  const handleGenerate = async () => {
    if (!theme.trim()) {
      setError('Please enter a theme for the drill');
      return;
    }

    setLoading(true);
    setError(null);
    setGenerated(null);

    try {
      // Check if AI provider is configured
      const apiKey = localStorage.getItem('gemini_api_key');

      try {
        aiRegistry.getActive();
      } catch {
        if (apiKey) {
          const provider = new GeminiProvider(apiKey);
          aiRegistry.register(provider);
          aiRegistry.setActive('gemini');
        } else {
          // Use mock AI in demo mode or when no key is set
          const mockProvider = new MockAIProvider();
          aiRegistry.register(mockProvider);
          aiRegistry.setActive('mock');
        }
      }

      const prompt: DrillPrompt = {
        theme: theme.trim(),
        category: category || undefined,
        duration_minutes: duration,
        num_players: numPlayers,
        pitch_width_m: conditions.pitch_width_m,
        pitch_height_m: conditions.pitch_height_m,
        equipment: ['cones', 'flat markers', 'footballs', 'goals'],
        specific_focus: specificFocus || undefined,
        age_group: 'U14 girls',
        additional_context: `Training day: ${dayType}. Available coaches: ${conditions.num_coaches}. This is for OLM Girls, a grassroots U14 girls football team in Scotland.`,
      };

      const result = await aiRegistry.getActive().generateDrill(prompt);
      setGenerated(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!generated || !user) return;

    try {
      await createDrill({
        ...generated,
        created_by: user.id,
        created_by_name: user.name,
        ai_generated: true,
        pitch_width_m: conditions.pitch_width_m,
        pitch_height_m: conditions.pitch_height_m,
      });
      navigate('/drills');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles className="text-purple-500" />
          AI Drill Generator
        </h2>
        <p className="text-gray-500 mt-1">
          Describe what you want to work on and AI will create a drill for you
        </p>
      </div>

      {/* Input form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Theme / What do you want to work on? *
            </label>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="e.g., Passing out from the back, 1v1 dribbling, Finishing from wide areas"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DrillCategory)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              >
                <option value="">Auto-detect</option>
                {Object.entries(DRILL_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Training Day
              </label>
              <select
                value={dayType}
                onChange={(e) => setDayType(e.target.value as 'monday' | 'thursday')}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              >
                <option value="monday">Monday ({DEFAULT_MONDAY_CONDITIONS.expected_players} players, {DEFAULT_MONDAY_CONDITIONS.pitch_width_m}x{DEFAULT_MONDAY_CONDITIONS.pitch_height_m}m)</option>
                <option value="thursday">Thursday ({DEFAULT_THURSDAY_CONDITIONS.expected_players} players, {DEFAULT_THURSDAY_CONDITIONS.pitch_width_m}x{DEFAULT_THURSDAY_CONDITIONS.pitch_height_m}m)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                min={5}
                max={60}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Number of players
              </label>
              <input
                type="number"
                value={numPlayers}
                onChange={(e) => setNumPlayers(Number(e.target.value))}
                min={2}
                max={30}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Specific focus (optional)
            </label>
            <textarea
              value={specificFocus}
              onChange={(e) => setSpecificFocus(e.target.value)}
              placeholder="e.g., Work on first touch, encourage weak foot, build confidence in defenders"
              rows={2}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !theme.trim()}
            className="w-full bg-gradient-to-r from-purple-500 to-blue-500 text-white py-3 px-4 rounded-lg font-semibold hover:shadow-lg transition-shadow disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="spinner" />
                Generating drill...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Generate Drill
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Generated result */}
      {generated && (
        <div className="bg-white rounded-xl border border-purple-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles size={20} className="text-purple-500" />
              {generated.title}
            </h3>
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
              AI Generated
            </span>
          </div>

          <p className="text-gray-600">{generated.description}</p>

          {/* Pitch visualization */}
          {generated.pitch_elements.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">Setup Diagram</h4>
              <PitchView elements={generated.pitch_elements} />
            </div>
          )}

          <div>
            <h4 className="font-semibold text-gray-700 mb-2">📋 Setup</h4>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">{generated.setup}</p>
          </div>

          <div>
            <h4 className="font-semibold text-gray-700 mb-2">🎯 Coaching Points</h4>
            <ul className="space-y-1">
              {generated.coaching_points.map((point, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-olm-blue font-bold mt-0.5">•</span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-gray-700 mb-2">📈 Progressions</h4>
            <ol className="space-y-1 list-decimal list-inside">
              {generated.progressions.map((prog, i) => (
                <li key={i} className="text-sm text-gray-600">
                  {prog}
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h4 className="font-semibold text-gray-700 mb-2">⚙️ Equipment</h4>
            <div className="flex gap-2 flex-wrap">
              {generated.equipment.map((eq) => (
                <span key={eq} className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
                  {eq}
                </span>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={handleSave}
              className="flex-1 bg-olm-green text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
            >
              <Save size={18} />
              Save to Library
            </button>
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="flex items-center gap-2 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
            >
              <RotateCcw size={18} />
              Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
