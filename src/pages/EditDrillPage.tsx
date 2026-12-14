import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDrillStore } from '../stores/drillStore';
import { DRILL_CATEGORY_LABELS, type DrillCategory, type PitchElement, type Drill } from '../types';
import { PitchEditor } from '../components/pitch/PitchEditor';
import { ArrowLeft, Save, Plus, X } from 'lucide-react';

export function EditDrillPage() {
  const { id } = useParams<{ id: string }>();
  const { drills, fetchDrills, updateDrill } = useDrillStore();
  const navigate = useNavigate();

  const [drill, setDrill] = useState<Drill | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DrillCategory>('passing');
  const [duration, setDuration] = useState(15);
  const [minPlayers, setMinPlayers] = useState(4);
  const [maxPlayers, setMaxPlayers] = useState(12);
  const [setup, setSetup] = useState('');
  const [coachingPoints, setCoachingPoints] = useState<string[]>(['']);
  const [progressions, setProgressions] = useState<string[]>(['']);
  const [tags, setTags] = useState('');
  const [pitchElements, setPitchElements] = useState<PitchElement[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (drills.length === 0) fetchDrills();
  }, [drills.length, fetchDrills]);

  useEffect(() => {
    const found = drills.find((d) => d.id === id);
    if (found) {
      setDrill(found);
      setTitle(found.title);
      setDescription(found.description);
      setCategory(found.category);
      setDuration(found.duration_minutes);
      setMinPlayers(found.min_players);
      setMaxPlayers(found.max_players);
      setSetup(found.setup);
      setCoachingPoints(found.coaching_points.length > 0 ? found.coaching_points : ['']);
      setProgressions(found.progressions.length > 0 ? found.progressions : ['']);
      setTags(found.tags.join(', '));
      setPitchElements(found.pitch_elements || []);
    }
  }, [drills, id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !title.trim()) return;

    setSaving(true);
    setError(null);

    try {
      await updateDrill(id, {
        title: title.trim(),
        description: description.trim(),
        category,
        duration_minutes: duration,
        min_players: minPlayers,
        max_players: maxPlayers,
        setup: setup.trim(),
        coaching_points: coachingPoints.filter((p) => p.trim()),
        progressions: progressions.filter((p) => p.trim()),
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        pitch_elements: pitchElements,
      });
      navigate(`/drills/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const addListItem = (list: string[], setList: (l: string[]) => void) => {
    setList([...list, '']);
  };

  const updateListItem = (list: string[], setList: (l: string[]) => void, index: number, value: string) => {
    const updated = [...list];
    updated[index] = value;
    setList(updated);
  };

  const removeListItem = (list: string[], setList: (l: string[]) => void, index: number) => {
    setList(list.filter((_, i) => i !== index));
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
      <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">Edit Drill</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Text fields */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none resize-none" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as DrillCategory)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm">
                {Object.entries(DRILL_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
              <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} min={1} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Players</label>
              <div className="flex gap-1">
                <input type="number" value={minPlayers} onChange={(e) => setMinPlayers(Number(e.target.value))} min={1} className="w-full px-2 py-2.5 border border-gray-300 rounded-lg text-sm" placeholder="Min" />
                <input type="number" value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} min={1} className="w-full px-2 py-2.5 border border-gray-300 rounded-lg text-sm" placeholder="Max" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Setup Instructions</label>
            <textarea value={setup} onChange={(e) => setSetup(e.target.value)} rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none" />
          </div>

          {/* Coaching Points */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Coaching Points</label>
            {coachingPoints.map((p, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input type="text" value={p} onChange={(e) => updateListItem(coachingPoints, setCoachingPoints, i, e.target.value)} placeholder={`Point ${i + 1}`} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                {coachingPoints.length > 1 && (
                  <button type="button" onClick={() => removeListItem(coachingPoints, setCoachingPoints, i)} className="p-2 text-red-400 hover:text-red-600"><X size={16} /></button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => addListItem(coachingPoints, setCoachingPoints)} className="text-sm text-olm-blue flex items-center gap-1 hover:underline"><Plus size={14} /> Add point</button>
          </div>

          {/* Progressions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Progressions</label>
            {progressions.map((p, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input type="text" value={p} onChange={(e) => updateListItem(progressions, setProgressions, i, e.target.value)} placeholder={`Progression ${i + 1}`} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                {progressions.length > 1 && (
                  <button type="button" onClick={() => removeListItem(progressions, setProgressions, i)} className="p-2 text-red-400 hover:text-red-600"><X size={16} /></button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => addListItem(progressions, setProgressions)} className="text-sm text-olm-blue flex items-center gap-1 hover:underline"><Plus size={14} /> Add progression</button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
            <input type="text" value={tags} onChange={(e) => setTags(e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm" />
          </div>
        </div>

        {/* Pitch Editor */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-3">⚽ Setup Diagram</h3>
          <p className="text-sm text-gray-500 mb-3">
            Place players, cones, arrows and labels to show how to set up the drill.
            Select the tool, then click on the pitch. Use Select mode to drag elements.
          </p>
          <PitchEditor elements={pitchElements} onChange={setPitchElements} />
        </div>

        <button
         type="submit"
          disabled={saving || !title.trim()}
          className="w-full bg-olm-blue text-white py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
