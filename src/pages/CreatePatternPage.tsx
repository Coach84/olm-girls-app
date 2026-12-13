import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePatternStore } from '../stores/patternStore';
import { useAuthStore } from '../stores/authStore';
import type { PatternType, PatternFrame, PitchElement } from '../types';
import { PitchEditor } from '../components/pitch/PitchEditor';
import { PitchView } from '../components/pitch/PitchView';
import { ArrowLeft, Save, Plus, Play, ChevronLeft, ChevronRight } from 'lucide-react';

const TYPE_OPTIONS: { value: PatternType; label: string }[] = [
  { value: 'offensive', label: '⚽ Offensive' },
  { value: 'defensive', label: '🛡️ Defensive' },
  { value: 'transition', label: '🔄 Transition' },
  { value: 'set-piece', label: '🚩 Set Piece' },
];

export function CreatePatternPage() {
  const { id } = useParams<{ id: string }>();
  const { patterns, createPattern, updatePattern, updateFrames } = usePatternStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const existing = id ? patterns.find((p) => p.id === id) : null;

  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [patternType, setPatternType] = useState<PatternType>(existing?.pattern_type || 'offensive');
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [frames, setFrames] = useState<PatternFrame[]>(
    existing?.frames || [
      {
        id: crypto.randomUUID(),
        frame_index: 0,
        pitch_elements: [],
        description: 'Starting positions',
        duration_ms: 2000,
      },
    ]
  );
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingFrame, setAnimatingFrame] = useState(0);

  const activeFrame = frames[activeFrameIndex];

  const handleAddFrame = () => {
    // Clone elements from current frame as starting point
    const newFrame: PatternFrame = {
      id: crypto.randomUUID(),
      frame_index: frames.length,
      pitch_elements: activeFrame ? [...activeFrame.pitch_elements.map((e) => ({ ...e, id: e.id }))] : [],
      description: '',
      duration_ms: 2000,
    };
    setFrames([...frames, newFrame]);
    setActiveFrameIndex(frames.length);
  };

  const handleRemoveFrame = (index: number) => {
    if (frames.length <= 1) return;
    const updated = frames.filter((_, i) => i !== index).map((f, i) => ({ ...f, frame_index: i }));
    setFrames(updated);
    setActiveFrameIndex(Math.min(activeFrameIndex, updated.length - 1));
  };

  const handleUpdateFrameElements = (elements: PitchElement[]) => {
    setFrames(
      frames.map((f, i) => (i === activeFrameIndex ? { ...f, pitch_elements: elements } : f))
    );
  };

  const handleUpdateFrameDescription = (desc: string) => {
    setFrames(
      frames.map((f, i) => (i === activeFrameIndex ? { ...f, description: desc } : f))
    );
  };

  const handleAnimate = () => {
    if (frames.length < 2) return;
    setIsAnimating(true);
    setAnimatingFrame(0);

    let frameIdx = 0;
    const interval = setInterval(() => {
      frameIdx++;
      if (frameIdx >= frames.length) {
        clearInterval(interval);
        setIsAnimating(false);
        return;
      }
      setAnimatingFrame(frameIdx);
    }, frames[frameIdx]?.duration_ms || 2000);
  };

  const handleSave = () => {
    if (!user || !title.trim()) return;

    if (existing) {
      updatePattern(existing.id, {
        title: title.trim(),
        description: description.trim(),
        pattern_type: patternType,
        instructions: instructions.trim(),
      });
      updateFrames(existing.id, frames);
    } else {
      createPattern({
        title: title.trim(),
        description: description.trim(),
        pattern_type: patternType,
        instructions: instructions.trim(),
        frames,
        status: 'draft',
        created_by: user.id,
        created_by_name: user.name,
      });
    }
    navigate('/patterns');
  };

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        {existing ? 'Edit Pattern' : 'Create Pattern of Play'}
      </h2>

      <div className="space-y-6">
        {/* Metadata */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Playing Out from Back — Pattern 1"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={patternType}
                onChange={(e) => setPatternType(e.target.value as PatternType)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
              >
                {TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Brief description of what this pattern achieves..."
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Step-by-Step Instructions</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={5}
              placeholder={"1. Goalkeeper plays to centre back\n2. Centre back passes wide to left back\n3. Left back drives forward and passes to left wing\n4. Left wing cuts inside or crosses"}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none font-mono"
            />
          </div>
        </div>

        {/* Animation Frames */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">🎬 Animation Frames</h3>
            <div className="flex gap-2">
              {frames.length >= 2 && (
                <button
                  onClick={handleAnimate}
                  disabled={isAnimating}
                  className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1.5 rounded-lg font-semibold disabled:opacity-50"
                >
                  <Play size={14} /> {isAnimating ? 'Playing...' : 'Play Animation'}
                </button>
              )}
              <button
                onClick={handleAddFrame}
                className="flex items-center gap-1 text-sm bg-olm-blue text-white px-3 py-1.5 rounded-lg font-semibold"
              >
                <Plus size={14} /> Add Frame
              </button>
            </div>
          </div>

          <p className="text-sm text-gray-500 mb-3">
            Each frame shows a moment in the pattern. Add frames to create an animation showing player movement.
            Elements from the current frame are copied when you add a new one — just drag them to their new positions.
          </p>

          {/* Animation preview */}
          {isAnimating && (
            <div className="mb-4 bg-gray-50 rounded-lg p-3">
              <p className="text-xs font-semibold text-gray-500 mb-2 text-center">
                Frame {animatingFrame + 1} of {frames.length}: {frames[animatingFrame]?.description || ''}
              </p>
              <PitchView elements={frames[animatingFrame]?.pitch_elements || []} height={300} />
            </div>
          )}

          {/* Frame tabs */}
          {!isAnimating && (
            <>
              <div className="flex gap-1 mb-3 overflow-x-auto pb-1">
                {frames.map((frame, i) => (
                  <button
                    key={frame.id}
                    onClick={() => setActiveFrameIndex(i)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                      activeFrameIndex === i
                        ? 'bg-olm-blue text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Frame {i + 1}
                    {frames.length > 1 && activeFrameIndex === i && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRemoveFrame(i); }}
                        className="ml-1 hover:text-red-200"
                      >
                        ×
                      </button>
                    )}
                  </button>
                ))}
              </div>

              {/* Frame description */}
              <div className="mb-3">
                <input
                  type="text"
                  value={activeFrame?.description || ''}
                  onChange={(e) => handleUpdateFrameDescription(e.target.value)}
                  placeholder="Describe this frame (e.g., 'GK passes to CB')"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              {/* Frame navigation */}
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={() => setActiveFrameIndex(Math.max(0, activeFrameIndex - 1))}
                  disabled={activeFrameIndex === 0}
                  className="flex items-center gap-1 text-sm text-gray-500 disabled:opacity-30"
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <span className="text-xs text-gray-400">
                  Frame {activeFrameIndex + 1} of {frames.length}
                </span>
                <button
                  onClick={() => setActiveFrameIndex(Math.min(frames.length - 1, activeFrameIndex + 1))}
                  disabled={activeFrameIndex === frames.length - 1}
                  className="flex items-center gap-1 text-sm text-gray-500 disabled:opacity-30"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>

              {/* Pitch editor for active frame */}
              <PitchEditor
                elements={activeFrame?.pitch_elements || []}
                onChange={handleUpdateFrameElements}
              />
            </>
          )}
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!title.trim()}
          className="w-full bg-olm-blue text-white py-3 rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save size={18} />
          {existing ? 'Save Changes' : 'Create Pattern'}
        </button>
      </div>
    </div>
  );
}
