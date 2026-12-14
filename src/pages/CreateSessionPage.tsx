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
  type Drill,
  type TrainingConditions,
} from '../types';
import {
  type SessionBlock,
  type SessionBlockDrill,
  createSingleBlock,
  createParallelBlock,
  createBlockDrill,
  generateSessionTLDR,
  type SessionPlan,
} from '../types/session';
import { SessionTimeline } from '../components/sessions/SessionTimeline';
import { DRILL_CATEGORY_LABELS } from '../types';
import {
  ArrowLeft,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  Save,
  Copy,
  Search,
  RotateCcw,
  ArrowRightLeft,
  UserPlus,
} from 'lucide-react';

export function CreateSessionPage() {
  const { user } = useAuthStore();
  const { drills, fetchDrills, createDrill } = useDrillStore();
  const { createSession } = useSessionStore();
  const navigate = useNavigate();

  // Session metadata
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [dayType, setDayType] = useState<'monday' | 'thursday'>('monday');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Blocks
  const [blocks, setBlocks] = useState<SessionBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [tldr, setTldr] = useState('');

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Drill picker
  const [pickingForDrillId, setPickingForDrillId] = useState<string | null>(null);
  const [drillSearch, setDrillSearch] = useState('');

  // Save
  const [saving, setSaving] = useState(false);

  const conditions: TrainingConditions = dayType === 'monday' ? DEFAULT_MONDAY_CONDITIONS : DEFAULT_THURSDAY_CONDITIONS;

  useEffect(() => { fetchDrills(); }, [fetchDrills]);

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId);

  const updateBlock = (blockId: string, updates: Partial<SessionBlock>) => {
    setBlocks((prev) => prev.map((b) => b.id === blockId ? { ...b, ...updates } : b));
  };

  const updateBlockDrill = (blockId: string, drillId: string, updates: Partial<SessionBlockDrill>) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== blockId) return b;
      if (b.type === 'single' && b.drill?.id === drillId) {
        return { ...b, drill: { ...b.drill, ...updates } };
      }
      if (b.type === 'parallel' && b.parallel_drills) {
        return { ...b, parallel_drills: b.parallel_drills.map((d) => d.id === drillId ? { ...d, ...updates } : d) };
      }
      return b;
    }));
  };

  const removeBlock = (blockId: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== blockId).map((b, i) => ({ ...b, order: i })));
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const addSingleBlock = () => {
    const b = createSingleBlock(blocks.length);
    setBlocks((prev) => [...prev, b]);
    setSelectedBlockId(b.id);
  };

  const addParallelBlock = () => {
    const b = createParallelBlock(blocks.length, 2);
    setBlocks((prev) => [...prev, b]);
    setSelectedBlockId(b.id);
  };

  const addDrillToParallelBlock = (blockId: string) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== blockId || b.type !== 'parallel') return b;
      return { ...b, parallel_drills: [...(b.parallel_drills || []), createBlockDrill()] };
    }));
  };

  const removeDrillFromParallelBlock = (blockId: string, drillId: string) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== blockId || b.type !== 'parallel') return b;
      return { ...b, parallel_drills: (b.parallel_drills || []).filter((d) => d.id !== drillId) };
    }));
  };

  const addPlaceholder = (blockId: string) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== blockId || b.type !== 'parallel') return b;
      return { ...b, parallel_drills: [...(b.parallel_drills || []), createBlockDrill(true)] };
    }));
  };

  // Link a library drill to a block drill
  const linkDrill = (drill: Drill) => {
    if (!pickingForDrillId) return;
    // Find which block contains this drill slot
    for (const block of blocks) {
      if (block.type === 'single' && block.drill?.id === pickingForDrillId) {
        updateBlockDrill(block.id, pickingForDrillId, {
          drill_id: drill.id, drill, title: drill.title, is_placeholder: false, coach_volunteer_needed: false,
        });
        break;
      }
      if (block.type === 'parallel') {
        const found = block.parallel_drills?.find((d) => d.id === pickingForDrillId);
        if (found) {
          updateBlockDrill(block.id, pickingForDrillId, {
            drill_id: drill.id, drill, title: drill.title, is_placeholder: false, coach_volunteer_needed: false,
          });
          break;
        }
      }
    }
    setPickingForDrillId(null);
    setDrillSearch('');
  };

  // AI Generate
  const handleAIGenerate = async () => {
    if (!theme.trim()) { setAiError('Enter a theme'); return; }
    setAiLoading(true); setAiError(null);
    try {
      const apiKey = localStorage.getItem('gemini_api_key');
      try { aiRegistry.getActive(); } catch {
        if (apiKey) { aiRegistry.register(new GeminiProvider(apiKey)); aiRegistry.setActive('gemini'); }
        else { aiRegistry.register(new MockAIProvider()); aiRegistry.setActive('mock'); }
      }
      const result = await aiRegistry.getActive().generateSession({
        theme: theme.trim(), day_type: dayType, total_duration_minutes: conditions.duration_minutes,
        num_players: conditions.expected_players, num_coaches: conditions.num_coaches,
        pitch_width_m: conditions.pitch_width_m, pitch_height_m: conditions.pitch_height_m,
      });

      // Convert to blocks
      const newBlocks: SessionBlock[] = result.drills.map((gd, i) => {
        const drill: Drill = {
          id: crypto.randomUUID(), ...gd, created_by: user?.id || '', created_by_name: user?.name || '',
          ai_generated: true, pitch_width_m: conditions.pitch_width_m, pitch_height_m: conditions.pitch_height_m,
          created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        };
        return {
          ...createSingleBlock(i),
          duration_minutes: gd.duration_minutes,
          title: i === 0 ? 'Warm Up' : i === result.drills.length - 1 ? 'Game' : undefined,
          drill: { id: crypto.randomUUID(), drill_id: drill.id, drill, title: gd.title, is_placeholder: false, coach_lead: '', coach_volunteer_needed: false, notes: '' },
        };
      });

      setBlocks(newBlocks);
      setTitle(result.title);
      setTldr(result.tldr);
    } catch (err) { setAiError((err as Error).message); }
    finally { setAiLoading(false); }
  };

  // Generate TLDR
  const handleGenerateTLDR = () => {
    const plan: SessionPlan = {
      id: '', title: title || theme, theme, date, day_type: dayType, blocks,
      created_by: user?.id || '', created_by_name: user?.name || '',
      status: 'draft', created_at: '', updated_at: '',
    };
    setTldr(generateSessionTLDR(plan));
  };

  // Save
  const handleSave = async (status: 'draft' | 'published') => {
    if (!user || blocks.length === 0) return;
    setSaving(true);
    // Auto-generate TLDR if empty
    let finalTldr = tldr;
    if (!finalTldr) {
      const plan: SessionPlan = {
        id: '', title: title || theme, theme, date, day_type: dayType, blocks,
        created_by: user.id, created_by_name: user.name, status, created_at: '', updated_at: '',
      };
      finalTldr = generateSessionTLDR(plan);
      setTldr(finalTldr);
    }
    try {
      const totalMin = blocks.reduce((s, b) => s + b.duration_minutes, 0);
      // Save any AI drills to library first
      const sessionDrills: { drill_id: string; drill?: Drill; duration_override?: number; coach_lead_name?: string; notes?: string }[] = [];
      for (const block of blocks) {
        const drillSlots = block.type === 'single' ? [block.drill].filter(Boolean) : (block.parallel_drills || []);
        for (const slot of drillSlots) {
          if (!slot) continue;
          if (slot.drill && !drills.find((d) => d.id === slot.drill_id)) {
            const saved = await createDrill({ ...slot.drill, created_by: user.id, created_by_name: user.name });
            sessionDrills.push({ drill_id: saved.id, drill: saved, duration_override: block.duration_minutes, coach_lead_name: slot.coach_lead, notes: slot.notes });
          } else if (slot.drill_id) {
            sessionDrills.push({ drill_id: slot.drill_id, duration_override: block.duration_minutes, coach_lead_name: slot.coach_lead, notes: slot.notes });
          }
        }
      }
      await createSession(
        { title: title || `${theme} — ${date}`, theme, date, day_type: dayType, total_duration_minutes: totalMin, tldr: finalTldr, notes: JSON.stringify(blocks), created_by: user.id, created_by_name: user.name, status },
        sessionDrills,
      );
      navigate('/sessions');
    } catch (err) { console.error(err); setSaving(false); }
  };

  const filteredDrills = drillSearch ? drills.filter((d) => d.title.toLowerCase().includes(drillSearch.toLowerCase()) || d.tags.some((t) => t.toLowerCase().includes(drillSearch.toLowerCase()))) : drills;

  // Drill slot editor
  const DrillSlotEditor = ({ blockId, slot }: { blockId: string; slot: SessionBlockDrill }) => (
    <div className={`rounded-lg p-3 ${slot.is_placeholder ? 'bg-amber-50 border border-amber-200 border-dashed' : 'bg-gray-50 border border-gray-200'}`}>
      <div className="flex items-center justify-between mb-2">
        <input type="text" value={slot.title} onChange={(e) => updateBlockDrill(blockId, slot.id, { title: e.target.value })}
          placeholder={slot.is_placeholder ? '⏳ Placeholder — needs a drill' : 'Drill name'} className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm mr-2" />
        <button type="button" onClick={() => setPickingForDrillId(slot.id)} className="text-xs text-olm-blue hover:underline shrink-0">📚 Pick from library</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-gray-500">Coach Lead</label>
          <input type="text" value={slot.coach_lead} onChange={(e) => updateBlockDrill(blockId, slot.id, { coach_lead: e.target.value })}
            placeholder="Name or leave empty" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
        </div>
        <div>
          <label className="text-xs text-gray-500">Group</label>
          <input type="text" value={slot.target_group_name || ''} onChange={(e) => updateBlockDrill(blockId, slot.id, { target_group_name: e.target.value })}
            placeholder="e.g., Defenders" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
        </div>
      </div>
      <div className="flex items-center gap-3 mt-2">
        <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
          <input type="checkbox" checked={slot.coach_volunteer_needed} onChange={(e) => updateBlockDrill(blockId, slot.id, { coach_volunteer_needed: e.target.checked, is_placeholder: e.target.checked })} />
          🙋 Needs coach volunteer
        </label>
      </div>
      {slot.drill && slot.drill.pitch_elements?.length > 0 && (
        <p className="text-xs text-gray-400 mt-1">📐 Has pitch diagram</p>
      )}
    </div>
  );

  return (
    <div>
      <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Training Session</h2>

      {/* Metadata */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Day</label>
            <select value={dayType} onChange={(e) => setDayType(e.target.value as 'monday' | 'thursday')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5">
              <option value="monday">Monday ({conditions.expected_players} players)</option>
              <option value="thursday">Thursday ({conditions.expected_players} players)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500">Theme</label>
          <input type="text" value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="e.g., Passing out from the back" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Auto from theme if blank" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-0.5" />
        </div>
        <button type="button" onClick={handleAIGenerate} disabled={aiLoading || !theme.trim()}
          className="w-full bg-gradient-to-r from-purple-500 to-blue-500 text-white py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50">
          {aiLoading ? <><Loader2 size={16} className="spinner" /> Generating...</> : <><Sparkles size={16} /> Generate Full Session with AI</>}
        </button>
        {aiError && <p className="text-xs text-red-500">{aiError}</p>}
      </div>

      {/* Timeline view */}
      {blocks.length > 0 && (
        <div className="mb-4">
          <SessionTimeline blocks={blocks} onSelectBlock={setSelectedBlockId} selectedBlockId={selectedBlockId} />
        </div>
      )}

      {/* Add block buttons */}
      <div className="flex gap-2 mb-4">
        <button type="button" onClick={addSingleBlock} className="flex-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-olm-blue hover:text-olm-blue">
          <Plus size={16} /> Single Drill
        </button>
        <button type="button" onClick={addParallelBlock} className="flex-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-purple-300 rounded-xl text-sm text-purple-500 hover:border-purple-500">
          <ArrowRightLeft size={16} /> Parallel Drills
        </button>
      </div>

      {/* Selected block editor */}
      {selectedBlock && (
        <div className="bg-white rounded-xl border-2 border-olm-blue p-4 mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">
              {selectedBlock.type === 'single' ? '📋 Single Drill Block' : '⇄ Parallel Drill Block'}
            </h3>
            <button type="button" onClick={() => removeBlock(selectedBlock.id)} className="text-xs text-red-500 hover:underline flex items-center gap-1">
              <Trash2 size={12} /> Remove Block
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500">Block Label</label>
              <input type="text" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })}
                placeholder="e.g., Warm Up, Main Drills, Game" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Duration (min)</label>
              <input type="number" value={selectedBlock.duration_minutes} onChange={(e) => updateBlock(selectedBlock.id, { duration_minutes: Number(e.target.value) })}
                min={5} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
            </div>
          </div>

          {/* Parallel-specific options */}
          {selectedBlock.type === 'parallel' && (
            <div className="space-y-3 border-t border-gray-100 pt-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500">Split Method</label>
                  <select value={selectedBlock.split_method || 'random'} onChange={(e) => updateBlock(selectedBlock.id, { split_method: e.target.value as any })}
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5">
                    <option value="random">Random</option>
                    <option value="by-position">By Position</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 flex items-center gap-1"><RotateCcw size={10} /> Rotate?</label>
                  <select value={selectedBlock.rotation ? 'yes' : 'no'} onChange={(e) => updateBlock(selectedBlock.id, { rotation: e.target.value === 'yes' })}
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5">
                    <option value="yes">Yes — groups rotate</option>
                    <option value="no">No — stay on one drill</option>
                  </select>
                </div>
                {selectedBlock.rotation && (
                  <div>
                    <label className="text-xs text-gray-500">Per rotation (min)</label>
                    <input type="number" value={selectedBlock.rotation_duration_minutes || 15} onChange={(e) => updateBlock(selectedBlock.id, { rotation_duration_minutes: Number(e.target.value) })}
                      min={5} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
                  </div>
                )}
              </div>
              {selectedBlock.split_method !== 'random' && (
                <div>
                  <label className="text-xs text-gray-500">Split Description</label>
                  <input type="text" value={selectedBlock.split_description || ''} onChange={(e) => updateBlock(selectedBlock.id, { split_description: e.target.value })}
                    placeholder="e.g., Defenders do A+B, Mids do B+C, Forwards do A+C" className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm mt-0.5" />
                </div>
              )}
            </div>
          )}

          {/* Drill slots */}
          <div className="space-y-2 border-t border-gray-100 pt-3">
            {selectedBlock.type === 'single' && selectedBlock.drill && (
              <DrillSlotEditor blockId={selectedBlock.id} slot={selectedBlock.drill} />
            )}
            {selectedBlock.type === 'parallel' && selectedBlock.parallel_drills?.map((d) => (
              <div key={d.id} className="relative">
                <DrillSlotEditor blockId={selectedBlock.id} slot={d} />
                {(selectedBlock.parallel_drills?.length || 0) > 1 && (
                  <button type="button" onClick={() => removeDrillFromParallelBlock(selectedBlock.id, d.id)}
                    className="absolute top-2 right-2 text-red-400 hover:text-red-600"><Trash2 size={12} /></button>
                )}
              </div>
            ))}
            {selectedBlock.type === 'parallel' && (
              <div className="flex gap-2">
                <button type="button" onClick={() => addDrillToParallelBlock(selectedBlock.id)}
                  className="flex-1 text-xs text-olm-blue hover:underline flex items-center justify-center gap-1 py-2 bg-blue-50 rounded-lg">
                  <Plus size={12} /> Add Drill
                </button>
                <button type="button" onClick={() => addPlaceholder(selectedBlock.id)}
                  className="flex-1 text-xs text-amber-600 hover:underline flex items-center justify-center gap-1 py-2 bg-amber-50 rounded-lg">
                  <UserPlus size={12} /> Add Placeholder (needs coach)
                </button>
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
              <button type="button" onClick={handleGenerateTLDR} className="text-xs text-olm-blue font-semibold hover:underline">Generate</button>
              {tldr && <button type="button" onClick={() => navigator.clipboard.writeText(tldr)} className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"><Copy size={12} /> Copy</button>}
            </div>
          </div>
          {tldr ? <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg font-sans">{tldr}</pre>
            : <p className="text-xs text-gray-400">Click Generate to create WhatsApp summary</p>}
        </div>
      )}

      {/* Save */}
      {blocks.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-8">
          <button type="button" onClick={() => handleSave('draft')} disabled={saving} className="bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button type="button" onClick={() => handleSave('published')} disabled={saving} className="bg-olm-green text-white py-3 rounded-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
            <Save size={16} /> Publish
          </button>
        </div>
      )}

      {/* Drill picker modal */}
      {pickingForDrillId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[70vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-sm">Pick Drill from Library</h3>
                <button type="button" onClick={() => { setPickingForDrillId(null); setDrillSearch(''); }} className="text-gray-400 text-xl">×</button>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input type="text" value={drillSearch} onChange={(e) => setDrillSearch(e.target.value)} placeholder="Search..." autoFocus className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {filteredDrills.length === 0 ? <p className="text-center text-gray-400 py-4 text-sm">No drills found</p>
                : filteredDrills.map((d) => (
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
