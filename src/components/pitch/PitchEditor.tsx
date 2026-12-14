import { useState, useRef, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Line, Arrow, Text, RegularPolygon, Group } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { PitchElement } from '../../types';
import {
  UserRound,
  Triangle,
  CircleDot,
  ArrowRight,
  Trash2,
  RotateCcw,
  Type,
  Square,
} from 'lucide-react';

interface PitchEditorProps {
  elements: PitchElement[];
  onChange: (elements: PitchElement[]) => void;
  width?: number;
  height?: number;
}

type ToolType = 'select' | 'player-a' | 'player-b' | 'cone' | 'ball' | 'arrow' | 'zone' | 'label';

const PITCH_GREEN = '#2d8a4e';
const LINE_WHITE = 'rgba(255,255,255,0.7)';

const TEAM_COLORS: Record<string, string> = {
  A: '#3b82f6',
  B: '#ef4444',
  neutral: '#f59e0b',
};

export function PitchEditor({ elements, onChange, width = 380, height = 520 }: PitchEditorProps) {
  const [selectedTool, setSelectedTool] = useState<ToolType>('select');
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [arrowStart, setArrowStart] = useState<{ x: number; y: number } | null>(null);
  const [labelText, setLabelText] = useState('');
  const stageRef = useRef<any>(null);

  const padding = 15;
  const pitchW = width - padding * 2;
  const pitchH = height - padding * 2;

  const toPercent = (px: number, axis: 'x' | 'y') => {
    const size = axis === 'x' ? pitchW : pitchH;
    return Math.max(0, Math.min(100, ((px - padding) / size) * 100));
  };

  const toPx = (pct: number, axis: 'x' | 'y') => {
    const size = axis === 'x' ? pitchW : pitchH;
    return padding + (pct / 100) * size;
  };

  const nextId = (prefix: string) => {
    const existing = elements.filter((e) => e.id.startsWith(prefix)).length;
    return `${prefix}${existing + 1}`;
  };

  const handleStageClick = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      const stage = e.target.getStage();
      if (!stage) return;
      const pos = stage.getPointerPosition();
      if (!pos) return;

      const xPct = toPercent(pos.x, 'x');
      const yPct = toPercent(pos.y, 'y');

      if (selectedTool === 'select') {
        // Deselect if clicking on empty space
        if (e.target === stage || e.target.name() === 'pitch-bg') {
          setSelectedElement(null);
        }
        return;
      }

      if (selectedTool === 'arrow') {
        if (!arrowStart) {
          setArrowStart({ x: xPct, y: yPct });
          return;
        } else {
          const newArrow: PitchElement = {
            id: nextId('a'),
            type: 'arrow',
            x: arrowStart.x,
            y: arrowStart.y,
            endX: xPct,
            endY: yPct,
          };
          onChange([...elements, newArrow]);
          setArrowStart(null);
          return;
        }
      }

      let newElement: PitchElement | null = null;

      switch (selectedTool) {
        case 'player-a':
          newElement = {
            id: nextId('p'),
            type: 'player',
            x: xPct,
            y: yPct,
            team: 'A',
            label: `${elements.filter((el) => el.type === 'player' && el.team === 'A').length + 1}`,
          };
          break;
        case 'player-b':
          newElement = {
            id: nextId('p'),
            type: 'player',
            x: xPct,
            y: yPct,
            team: 'B',
            label: `${elements.filter((el) => el.type === 'player' && el.team === 'B').length + 1}`,
          };
          break;
        case 'cone':
          newElement = {
            id: nextId('c'),
            type: 'cone',
            x: xPct,
            y: yPct,
            color: '#ff6600',
          };
          break;
        case 'ball':
          newElement = {
            id: nextId('b'),
            type: 'ball',
            x: xPct,
            y: yPct,
          };
          break;
        case 'zone':
          newElement = {
            id: nextId('z'),
            type: 'zone',
            x: xPct,
            y: yPct,
            width: 20,
            height: 15,
            color: 'rgba(255,255,255,0.15)',
          };
          break;
        case 'label':
          if (labelText.trim()) {
            newElement = {
              id: nextId('l'),
              type: 'label',
              x: xPct,
              y: yPct,
              label: labelText.trim(),
            };
            setLabelText('');
          }
          break;
      }

      if (newElement) {
        onChange([...elements, newElement]);
      }
    },
    [selectedTool, arrowStart, elements, onChange, labelText]
  );

  const handleDragEnd = (id: string, e: KonvaEventObject<DragEvent>) => {
    const xPct = toPercent(e.target.x(), 'x');
    const yPct = toPercent(e.target.y(), 'y');
    onChange(
      elements.map((el) => (el.id === id ? { ...el, x: xPct, y: yPct } : el))
    );
  };

  const handleDelete = () => {
    if (!selectedElement) return;
    onChange(elements.filter((el) => el.id !== selectedElement));
    setSelectedElement(null);
  };

  const handleClear = () => {
    if (confirm('Clear all elements from the pitch?')) {
      onChange([]);
      setSelectedElement(null);
    }
  };

  const updateElementLabel = (id: string, label: string) => {
    onChange(elements.map((el) => (el.id === id ? { ...el, label } : el)));
  };

  const tools: { type: ToolType; icon: React.ReactNode; label: string; color?: string }[] = [
    { type: 'select', icon: '👆', label: 'Select' },
    { type: 'player-a', icon: <UserRound size={16} />, label: 'Team A', color: '#3b82f6' },
    { type: 'player-b', icon: <UserRound size={16} />, label: 'Team B', color: '#ef4444' },
    { type: 'cone', icon: <Triangle size={16} />, label: 'Cone', color: '#ff6600' },
    { type: 'ball', icon: <CircleDot size={16} />, label: 'Ball' },
    { type: 'arrow', icon: <ArrowRight size={16} />, label: 'Arrow' },
    { type: 'zone', icon: <Square size={16} />, label: 'Zone' },
    { type: 'label', icon: <Type size={16} />, label: 'Label' },
  ];

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 mb-2">
        {tools.map((tool) => (
          <button
            type="button" key={tool.type}
            onClick={() => { setSelectedTool(tool.type); setArrowStart(null); }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedTool === tool.type
                ? 'bg-olm-blue text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            style={
              selectedTool === tool.type && tool.color
                ? { backgroundColor: tool.color }
                : undefined
            }
          >
            {tool.icon}
            {tool.label}
          </button>
        ))}
        <div className="flex-1" />
        {selectedElement && (
          <button
            type="button" onClick={handleDelete}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-red-100 text-red-600 hover:bg-red-200"
          >
            <Trash2 size={14} /> Delete
          </button>
        )}
        <button
          type="button" onClick={handleClear}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <RotateCcw size={14} /> Clear
        </button>
      </div>

      {/* Label input */}
      {selectedTool === 'label' && (
        <div className="mb-2">
          <input
            type="text"
            value={labelText}
            onChange={(e) => setLabelText(e.target.value)}
            placeholder="Type label text, then click on pitch"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-olm-blue outline-none"
          />
        </div>
      )}

      {/* Arrow instruction */}
      {selectedTool === 'arrow' && arrowStart && (
        <div className="mb-2 text-xs text-purple-600 bg-purple-50 px-3 py-2 rounded-lg">
          Click on the pitch to set the arrow end point
        </div>
      )}

      {/* Selected element label editor */}
      {selectedElement && elements.find((e) => e.id === selectedElement)?.type === 'player' && (
        <div className="mb-2 flex gap-2">
          <input
            type="text"
            value={elements.find((e) => e.id === selectedElement)?.label || ''}
            onChange={(e) => updateElementLabel(selectedElement, e.target.value)}
            placeholder="Player label (e.g., GK, CB)"
            className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
            maxLength={4}
          />
        </div>
      )}

      {/* Konva canvas */}
      <div className="border border-gray-300 rounded-lg overflow-hidden" style={{ width, height, touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}>
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          onClick={handleStageClick}
          onTap={handleStageClick as any}
        >
          <Layer>
            {/* Pitch background */}
            <Rect x={0} y={0} width={width} height={height} fill={PITCH_GREEN} name="pitch-bg" />

            {/* Pitch outline */}
            <Rect x={padding} y={padding} width={pitchW} height={pitchH} stroke={LINE_WHITE} strokeWidth={2} />

            {/* Centre line */}
            <Line points={[padding, padding + pitchH / 2, padding + pitchW, padding + pitchH / 2]} stroke={LINE_WHITE} strokeWidth={1.5} />

            {/* Centre circle */}
            <Circle x={padding + pitchW / 2} y={padding + pitchH / 2} radius={pitchW * 0.08} stroke={LINE_WHITE} strokeWidth={1.5} />

            {/* Centre spot */}
            <Circle x={padding + pitchW / 2} y={padding + pitchH / 2} radius={2} fill="white" opacity={0.7} />

            {/* Top penalty area */}
            <Rect x={padding + pitchW * 0.2} y={padding} width={pitchW * 0.6} height={pitchH * 0.12} stroke={LINE_WHITE} strokeWidth={1.5} />

            {/* Bottom penalty area */}
            <Rect x={padding + pitchW * 0.2} y={padding + pitchH * 0.88} width={pitchW * 0.6} height={pitchH * 0.12} stroke={LINE_WHITE} strokeWidth={1.5} />

            {/* Top goal */}
            <Rect x={padding + pitchW * 0.35} y={padding - 6} width={pitchW * 0.3} height={8} stroke="white" strokeWidth={2} opacity={0.5} />

            {/* Bottom goal */}
            <Rect x={padding + pitchW * 0.35} y={padding + pitchH - 2} width={pitchW * 0.3} height={8} stroke="white" strokeWidth={2} opacity={0.5} />

            {/* Render elements */}
            {elements.map((el) => {
              const x = toPx(el.x, 'x');
              const y = toPx(el.y, 'y');
              const isSelected = selectedElement === el.id;

              switch (el.type) {
                case 'player':
                  return (
                    <Group
                      key={el.id}
                      x={x}
                      y={y}
                      draggable={selectedTool === 'select'}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                      onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                    >
                      {isSelected && (
                        <Circle radius={16} stroke="#fff" strokeWidth={2} dash={[3, 3]} />
                      )}
                      <Circle
                        radius={12}
                        fill={TEAM_COLORS[el.team || 'A']}
                        stroke="white"
                        strokeWidth={2}
                      />
                      <Text
                        text={el.label || ''}
                        fontSize={9}
                        fontStyle="bold"
                        fill="white"
                        align="center"
                        verticalAlign="middle"
                        width={24}
                        height={24}
                        offsetX={12}
                        offsetY={12}
                      />
                    </Group>
                  );

                case 'cone':
                  return (
                    <RegularPolygon
                      key={el.id}
                      x={x}
                      y={y}
                      sides={3}
                      radius={8}
                      fill={el.color || '#ff6600'}
                      stroke="white"
                      strokeWidth={1}
                      draggable={selectedTool === 'select'}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                      onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                    />
                  );

                case 'ball':
                  return (
                    <Circle
                      key={el.id}
                      x={x}
                      y={y}
                      radius={6}
                      fill="white"
                      stroke="#333"
                      strokeWidth={1}
                      draggable={selectedTool === 'select'}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                      onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                    />
                  );

                case 'arrow':
                  if (el.endX !== undefined && el.endY !== undefined) {
                    const ex = toPx(el.endX, 'x');
                    const ey = toPx(el.endY, 'y');
                    return (
                      <Arrow
                        key={el.id}
                        points={[x, y, ex, ey]}
                        stroke={el.color || 'white'}
                        strokeWidth={2}
                        fill={el.color || 'white'}
                        pointerLength={8}
                        pointerWidth={6}
                        dash={el.dashed ? [6, 4] : undefined}
                        opacity={0.8}
                        onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                      />
                    );
                  }
                  return null;

                case 'zone':
                  return (
                    <Rect
                      key={el.id}
                      x={x}
                      y={y}
                      width={(el.width || 20) / 100 * pitchW}
                      height={(el.height || 15) / 100 * pitchH}
                      fill={el.color || 'rgba(255,255,255,0.1)'}
                      stroke="white"
                      strokeWidth={1}
                      dash={[4, 4]}
                      opacity={0.4}
                      draggable={selectedTool === 'select'}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                      onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                    />
                  );

                case 'label':
                  return (
                    <Text
                      key={el.id}
                      x={x - 30}
                      y={y - 8}
                      text={el.label || ''}
                      fontSize={12}
                      fontStyle="bold"
                      fill="white"
                      align="center"
                      width={60}
                      opacity={0.9}
                      draggable={selectedTool === 'select'}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                      onClick={(e) => { e.cancelBubble = true; setSelectedElement(el.id); }}
                      onTap={() => { setSelectedElement(el.id); }}
                    />
                  );

                default:
                  return null;
              }
            })}
          </Layer>
        </Stage>
      </div>

      <p className="text-xs text-gray-400 mt-2">
        {selectedTool === 'select'
          ? 'Click to select, drag to move. Click empty space to deselect.'
          : `Click on the pitch to place a ${selectedTool.replace('-', ' ')}.`}
      </p>
    </div>
  );
}
