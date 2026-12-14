import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDrillStore } from '../stores/drillStore';
import { useSessionStore } from '../stores/sessionStore';
import {
  DRILL_CATEGORY_LABELS,
  type Drill,
} from '../types';
import {
  type SessionBlock,
  type SessionBlockDrill,
  type SessionPlan,
  createSingleBlock,
  createParallelBlock,
  createBlockDrill,
  generateSessionTLDR,
} from '../types/session';
import { SessionTimeline } from '../components/sessions/SessionTimeline';
import {
  ArrowLeft, Save, Plus, Trash2, Copy, Search,
  ArrowRightLeft, UserPlus,
} from 'lucide-react';

export function EditSessionPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const { drills, fetchDrills } = useDrillStore();
  const { sessions, fetchSessions, updateSession } = useSessionStore();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [dayType, setDayType] = useState<'monday' | 'thursday'>('monday');
  const [date, setDate] = useState('');
  const [blocks, setBlocks] = useState<SessionBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [tldr, setTldr] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [pickingForDrillId, setPickingForDrillId] = useState<string | null>(null);
  const [drillSearch, setDrillSearch] = useState('');


  useEffect(() => { fetchDrills(); fetchSessions(); }, [fetchDrills, fetchSessions]);

  // Load session data
  useEffect(() => {
    if (loaded) return;
    const session = sessions.find((s) => s.id === id);
    if (!session) return;
    setTitle(session.title);
    setTheme(session.theme);
    setDayType((session.day_type as 'monday' | 'thursday') || 'monday');
    setDate(session.date || '');
    setTldr(session.tldr || '');
    // Parse blocks from notes
    try {
      if (session.notes && session.notes.startsWith('[')) {
        setBlocks(JSON.parse(session.notes));
      }
    } catch {}
    setLoaded(true);
  }, [sessions, id, loaded]);

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId);

  const updateBlock = (blockId: string, updates: Partial<SessionBlock>) => {
    setBlocks((prev) => prev.map((b) => b.id === blockId ? { ...b, ...updates } : b));
  };

  const updateBlockDrill = (blockId: string, drillId: string, updates: Partial<SessionBlockDrill>) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== blockId) return b;
      if (b.type === 'single' && b.drill?.id === drillId) return { ...b, drill: { ...b.drill, ...updates } };
      if (b.type === 'parallel' && b.parallel_drills) return { ...b, parallel_drills: b.parallel_drills.map((d) => d.id === drillId ? { ...d, ...updates } : d) };
      return b;
    }));
  };

  const removeBlock = (blockId: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== blockId).map((b, i) => ({ ...b, order: i })));
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const addSingleBlock = () => { const b = createSingleBlock(blocks.length); setBlocks((p) => [...p, b]); setSelectedBlockId(b.id); };
  const addParallelBlock = () => { const b = createParallelBlock(blocks.length, 2); setBlocks((p) => [...p, b]); setSelectedBlockId(b.id); };

  const addDrillToParallelBlock = (blockId: string) => {
    setBlocks((prev) => prev.map((b) => b.id === blockId && b.type === 'parallel' ? { ...b, parallel_drills: [...(b.parallel_drills || []), createBlockDrill()] } : b));
  };

  const removeDrillFromParallelBlock = (blockId: string, drillId: string) => {
    setBlocks((prev) => prev.map((b) => b.id === blockId && b.type === 'parallel' ? { ...b, parallel_drills: (b.parallel_drills || []).filter((d) => d.id !== drillId) } : b));
  };

  const addPlaceholder = (blockId: string) => {
    setBlocks((prev) => prev.map((b) => b.id === blockId && b.type === 'parallel' ? { ...b, parallel_drills: [...(b.parallel_drills || []), createBlockDrill(true)] } : b));
  };

  const linkDrill = (drill: Drill) => {
    if (!pickingForDrillId) return;
    for (const block of blocks) {
      if (block.type === 'single' && block.drill?.id === pickingForDrillId) {
        updateBlockDrill(block.id, pickingForDrillId, { drill_id: drill.id, drill, title: drill.title, is_placeholder: false, coach_volunteer_needed: false });
        break;
      }
      if (block.type === 'parallel') {
        if (block.parallel_drills?.find((d) => d.id === pickingForDrillId)) {
          updateBlockDrill(block.id, pickingForDrillId, { drill_id: drill.id, drill, title: drill.title, is_placeholder: false, coach_volunteer_needed: false });
          break;
        }
      }
    }
    setPickingForDrillId(null); setDrillSearch('');
  };

  const handleGenerateTLDR = () => {
    const plan: SessionPlan = { id: id || '', title: title || theme, theme, date, day_type: dayType, blocks, created_by: user?.id || '', created_by_name: user?.name || '', status: 'draft', created_at: '', updated_at: '' };
    setTldr(generateSessionTLDR(plan));
  };

  const handleSave = async () => {
    if (!user || !id) return;
    setSaving(true);
    let finalTldr = tldr;
    if (!finalTldr) {
      const plan: SessionPlan = { id, title: title || theme, theme, date, day_type: dayType, blocks, created_by: user.id, created_by_name: user.name, status: 'published', created_at: '', updated_at: '' };
      finalTldr = generateSessionTLDR(plan);
      setTldr(finalTldr);
    }
    const totalMin = blocks.reduce((s, b) => s + b.duration_minutes, 0);
    await updateSession(id, { title, theme, date, day_type: dayType, total_duration_minutes: totalMin, tldr: finalTldr, notes: JSON.stringify(blocks) });
    setSaving(false);
    navigate('/sessions');
  };

  const filteredDrills = drillSearch ? drills.filter((d) => d.title.toLowerCase().includes(drillSearch.toLowerCase())) : drills;

  const DrillSlotEditor = ({ blockId, slot }: { blockId: string; slot: SessionBlockDrill }) => (
    <div className={`rounded-lg p-3 ${slot.is_placeholder ? 'bg-amber-50 border border-amber-200 border-dashed' : 'bg-gray-50 border border-gray-200'}`}>
      <div className="flex items-center justify-between mb-2">
        <input type="text" value={slot.title} onChange={(e) => updateBlockDrill(blockId, slot.id, { title: e.target.value })}
          placeholder={slot.is_placeholder ? '⏳ Placeholder' : 'Drill name'} className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm mr-2" />
        <button type="button" onClick={() => setPickingForDrillId(slot.id)} className="text-xs text-olm-blue hover:underline shrink-0">📚 Pick drill</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-gray-500">Coach Lead</label>
          <input type="text" value={slot.coach_lead} onChange={(e) => updateBlockDrill(blockId, slot.id, { coach_lead: e.target.value })}
            placeholder="Name" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
        </div>
        <div>
          <label className="text-xs text-gray-500">Group</label>
          <input type="text" value={slot.target_group_name || ''} onChange={(e) => updateBlockDrill(blockId, slot.id, { target_group_name: e.target.value })}
            placeholder="e.g., Defenders" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
        </div>
      </div>
      <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer mt-2">
        <input type="checkbox" checked={slot.coach_volunteer_needed} onChange={(e) => updateBlockDrill(blockId, slot.id, { coach_volunteer_needed: e.target.checked, is_placeholder: e.target.checked })} />
        🙋 Needs coach volunteer
      </label>
    </div>
  );

  if (!loaded) {
    return <div className="text-center py-12"><div className="w-6 h-6 border-3 border-olm-blue border-t-transparent rounded-full spinner mx-auto" /><p className="mt-2 text-gray-500 text-sm">Loading session...</p></div>;
  }

  return (
    <div>
      <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4"><ArrowLeft size={18} /> Back</button>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Edit Session</h2>

      {/* Metadata */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="text-xs font-medium text-gray-500">Day</label>
            <select value={dayType} onChange={(e) => setDayType(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5">
              <option value="monday">Monday</option><option value="thursday">Thursday</option>
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" /></div>
        </div>
        <div><label className="text-xs font-medium text-gray-500">Theme</label>
          <input type="text" value={theme} onChange={(e) => setTheme(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" /></div>
        <div><label className="text-xs font-medium text-gray-500">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" /></div>
      </div>

      {/* Timeline */}
      {blocks.length > 0 && (
        <div className="mb-4">
          <SessionTimeline blocks={blocks} onSelectBlock={setSelectedBlockId} selectedBlockId={selectedBlockId} />
        </div>
      )}

      {/* Add blocks */}
      <div className="flex gap-2 mb-4">
        <button type="button" onClick={addSingleBlock} className="flex-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-olm-blue hover:text-olm-blue">
          <Plus size={16} /> Single Drill
        </button>
        <button type="button" onClick={addParallelBlock} className="flex-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-purple-300 rounded-xl text-sm text-purple-500 hover:border-purple-500">
          <ArrowRightLeft size={16} /> Parallel Drills
        </button>
      </div>

      {/* Block editor */}
      {selectedBlock && (
        <div className="bg-white rounded-xl border-2 border-olm-blue p-4 mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">{selectedBlock.type === 'single' ? '📋 Single Block' : '⇄ Parallel Block'}</h3>
            <button type="button" onClick={() => removeBlock(selectedBlock.id)} className="text-xs text-red-500 hover:underline flex items-center gap-1"><Trash2 size={12} /> Remove</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-gray-500">Label</label>
              <input type="text" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} placeholder="e.g., Warm Up" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" /></div>
            <div><label className="text-xs text-gray-500">Duration (min)</label>
              <input type="number" value={selectedBlock.duration_minutes} onChange={(e) => updateBlock(selectedBlock.id, { duration_minutes: Number(e.target.value) })} min={5} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" /></div>
          </div>
          {selectedBlock.type === 'parallel' && (
            <div className="grid grid-cols-3 gap-3 border-t border-gray-100 pt-3">
              <div><label className="text-xs text-gray-500">Split</label>
                <select value={selectedBlock.split_method || 'random'} onChange={(e) => updateBlock(selectedBlock.id, { split_method: e.target.value as any })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5">
                  <option value="random">Random</option><option value="by-position">By Position</option><option value="custom">Custom</option>
                </select></div>
              <div><label className="text-xs text-gray-500">Rotate?</label>
                <select value={selectedBlock.rotation ? 'yes' : 'no'} onChange={(e) => updateBlock(selectedBlock.id, { rotation: e.target.value === 'yes' })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5">
                  <option value="yes">Yes</option><option value="no">No</option>
                </select></div>
              {selectedBlock.rotation && (
                <div><label className="text-xs text-gray-500">Per rotation</label>
                  <input type="number" value={selectedBlock.rotation_duration_minutes || 15} onChange={(e) => updateBlock(selectedBlock.id, { rotation_duration_minutes: Number(e.target.value) })} min={5} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" /></div>
              )}
            </div>
          )}
          <div className="space-y-2 border-t border-gray-100 pt-3">
            {selectedBlock.type === 'single' && selectedBlock.drill && <DrillSlotEditor blockId={selectedBlock.id} slot={selectedBlock.drill} />}
            {selectedBlock.type === 'parallel' && selectedBlock.parallel_drills?.map((d) => (
              <div key={d.id} className="relative">
                <DrillSlotEditor blockId={selectedBlock.id} slot={d} />
                {(selectedBlock.parallel_drills?.length || 0) > 1 && (
                  <button type="button" onClick={() => removeDrillFromParallelBlock(selectedBlock.id, d.id)} className="absolute top-2 right-2 text-red-400 hover:text-red-600"><Trash2 size={12} /></button>
                )}
              </div>
            ))}
            {selectedBlock.type === 'parallel' && (
              <div className="flex gap-2">
                <button type="button" onClick={() => addDrillToParallelBlock(selectedBlock.id)} className="flex-1 text-xs text-olm-blue flex items-center justify-center gap-1 py-2 bg-blue-50 rounded-lg"><Plus size={12} /> Add Drill</button>
                <button type="button" onClick={() => addPlaceholder(selectedBlock.id)} className="flex-1 text-xs text-amber-600 flex items-center justify-center gap-1 py-2 bg-amber-50 rounded-lg"><UserPlus size={12} /> Placeholder</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TLDR */}
      {blocks.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm">📱 WhatsApp TLDR</h3>
            <div className="flex gap-2">
              <button type="button" onClick={handleGenerateTLDR} className="text-xs text-olm-blue font-semibold hover:underline">Regenerate</button>
              {tldr && <button type="button" onClick={() => navigator.clipboard.writeText(tldr)} className="text-xs text-gray-500 flex items-center gap-1"><Copy size={12} /> Copy</button>}
            </div>
          </div>
          {tldr ? <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg font-sans">{tldr}</pre>
            : <p className="text-xs text-gray-400">Click Regenerate</p>}
        </div>
      )}

      {/* Save */}
      <button type="button" onClick={handleSave} disabled={saving} className="w-full bg-olm-blue text-white py-3 rounded-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 mb-8">
        <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
      </button>

      {/* Drill picker */}
      {pickingForDrillId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[70vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-2"><h3 className="font-semibold text-sm">Pick Drill</h3><button type="button" onClick={() => { setPickingForDrillId(null); setDrillSearch(''); }} className="text-gray-400 text-xl">×</button></div>
              <div className="relative"><Search size={14} className="absolute left-3 top-2.5 text-gray-400" /><input type="text" value={drillSearch} onChange={(e) => setDrillSearch(e.target.value)} placeholder="Search..." autoFocus className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm" /></div>
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {filteredDrills.map((d) => (
                <button type="button" key={d.id} onClick={() => linkDrill(d)} className="w-full text-left p-2.5 hover:bg-blue-50 rounded-lg mb-1">
                  <span className="text-sm font-medium">{d.title}</span>
                  <span className="text-xs text-gray-400 ml-2">{d.duration_minutes}min • {DRILL_CATEGORY_LABELS[d.category]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
