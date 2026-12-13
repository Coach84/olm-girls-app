import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { DRILL_CATEGORY_LABELS, type DrillCategory } from '../types';
import { Save, Plus, X } from 'lucide-react';
import { PitchEditor } from '../components/pitch/PitchEditor';
import type { PitchElement } from '../types';

export function CreateDrillPage() {
  const { user } = useAuthStore();
  const { createDrill } = useDrillStore();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DrillCategory>('passing');
  const [duration, setDuration] = useState(15);
  const [minPlayers, setMinPlayers] = useState(4);
  const [maxPlayers, setMaxPlayers] = useState(12);
  const [setup, setSetup] = useState('');
  const [coachingPoints, setCoachingPoints] = useState<string[]>(['']);
  const [progressions, setProgressions] = useState<string[]>(['']);
  const [equipment] = useState<string[]>(['cones', 'footballs']);
  const [tags, setTags] = useState('');
  const [pitchElements, setPitchElements] = useState<PitchElement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;

    setSaving(true);
    setError(null);

    try {
      await createDrill({
        title: title.trim(),
        description: description.trim(),
        category,
        duration_minutes: duration,
        min_players: minPlayers,
        max_players: maxPlayers,
        setup: setup.trim(),
        coaching_points: coachingPoints.filter((p) => p.trim()),
        progressions: progressions.filter((p) => p.trim()),
        equipment: equipment.filter((e) => e.trim()),
        pitch_elements: pitchElements,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        created_by: user.id,
        created_by_name: user.name,
        ai_generated: false,
      });
      navigate('/drills');
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const addListItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setList([...list, '']);
  };

  const updateListItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    value: string
  ) => {
    const updated = [...list];
    updated[index] = value;
    setList(updated);
  };

  const removeListItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    index: number
  ) => {
    setList(list.filter((_, i) => i !== index));
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Drill</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="e.g., 4v1 Rondo Warm-Up"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={4}
            placeholder="Describe the drill - what are the players doing?"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DrillCategory)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none"
            >
              {Object.entries(DRILL_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              min={5}
              max={60}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Players</label>
            <input type="number" value={minPlayers} onChange={(e) => setMinPlayers(Number(e.target.value))} min={1} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Players</label>
            <input type="number" value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} min={1} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Setup Instructions</label>
          <textarea
            value={setup}
            onChange={(e) => setSetup(e.target.value)}
            rows={3}
            placeholder="How to set up the drill - cones, areas, positions"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none resize-none"
          />
        </div>

        {/* Coaching Points */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Coaching Points</label>
          {coachingPoints.map((point, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                type="text"
                value={point}
                onChange={(e) => updateListItem(coachingPoints, setCoachingPoints, i, e.target.value)}
                placeholder={`Coaching point ${i + 1}`}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none text-sm"
              />
              {coachingPoints.length > 1 && (
                <button type="button" onClick={() => removeListItem(coachingPoints, setCoachingPoints, i)} className="p-2 text-red-400 hover:text-red-600">
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => addListItem(coachingPoints, setCoachingPoints)} className="text-sm text-olm-blue flex items-center gap-1 hover:underline">
            <Plus size={14} /> Add coaching point
          </button>
        </div>

        {/* Progressions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Progressions</label>
          {progressions.map((prog, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                type="text"
                value={prog}
                onChange={(e) => updateListItem(progressions, setProgressions, i, e.target.value)}
                placeholder={`Progression ${i + 1}`}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none text-sm"
              />
              {progressions.length > 1 && (
                <button type="button" onClick={() => removeListItem(progressions, setProgressions, i)} className="p-2 text-red-400 hover:text-red-600">
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => addListItem(progressions, setProgressions)} className="text-sm text-olm-blue flex items-center gap-1 hover:underline">
            <Plus size={14} /> Add progression
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g., warm-up, rondo, quick passes"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue outline-none"
          />
        </div>

        {/* Pitch Editor */}
        <div className="border-t border-gray-200 pt-6">
          <h3 className="font-semibold text-gray-900 mb-2">⚽ Setup Diagram</h3>
          <p className="text-sm text-gray-500 mb-3">
            Place players, cones, arrows and labels to show how to set up the drill.
          </p>
          <PitchEditor elements={pitchElements} onChange={setPitchElements} />
        </div>

        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="w-full bg-olm-blue text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Drill'}
        </button>
      </form>
    </div>
  );
}
