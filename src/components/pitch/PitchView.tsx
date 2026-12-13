import type { PitchElement } from '../../types';

interface PitchViewProps {
  elements: PitchElement[];
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Simple SVG-based 2D pitch visualization
 * Renders pitch markings + elements (players, cones, arrows, etc.)
 * Later this will be upgraded to React-Konva for interactivity
 */
export function PitchView({
  elements,
  width = 400,
  height = 280,
  className = '',
}: PitchViewProps) {
  const padding = 10;
  const pitchW = width - padding * 2;
  const pitchH = height - padding * 2;

  // Convert percentage coordinates to SVG coordinates
  const toX = (pct: number) => padding + (pct / 100) * pitchW;
  const toY = (pct: number) => padding + (pct / 100) * pitchH;

  const teamColors: Record<string, string> = {
    A: '#3b82f6', // blue
    B: '#ef4444', // red
    neutral: '#f59e0b', // amber
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full max-w-lg mx-auto ${className}`}
      style={{ background: '#2d8a4e', borderRadius: '8px' }}
    >
      {/* Pitch outline */}
      <rect
        x={padding}
        y={padding}
        width={pitchW}
        height={pitchH}
        fill="none"
        stroke="white"
        strokeWidth="2"
      />

      {/* Centre line */}
      <line
        x1={padding}
        y1={padding + pitchH / 2}
        x2={padding + pitchW}
        y2={padding + pitchH / 2}
        stroke="white"
        strokeWidth="1.5"
        opacity="0.7"
      />

      {/* Centre circle */}
      <circle
        cx={padding + pitchW / 2}
        cy={padding + pitchH / 2}
        r={pitchW * 0.1}
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        opacity="0.7"
      />

      {/* Centre spot */}
      <circle
        cx={padding + pitchW / 2}
        cy={padding + pitchH / 2}
        r={2}
        fill="white"
        opacity="0.7"
      />

      {/* Top penalty area */}
      <rect
        x={padding + pitchW * 0.25}
        y={padding}
        width={pitchW * 0.5}
        height={pitchH * 0.15}
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        opacity="0.7"
      />

      {/* Bottom penalty area */}
      <rect
        x={padding + pitchW * 0.25}
        y={padding + pitchH * 0.85}
        width={pitchW * 0.5}
        height={pitchH * 0.15}
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        opacity="0.7"
      />

      {/* Top goal */}
      <rect
        x={padding + pitchW * 0.35}
        y={padding - 6}
        width={pitchW * 0.3}
        height={8}
        fill="none"
        stroke="white"
        strokeWidth="2"
        opacity="0.5"
      />

      {/* Bottom goal */}
      <rect
        x={padding + pitchW * 0.35}
        y={padding + pitchH - 2}
        width={pitchW * 0.3}
        height={8}
        fill="none"
        stroke="white"
        strokeWidth="2"
        opacity="0.5"
      />

      {/* Render elements */}
      {elements.map((el) => {
        switch (el.type) {
          case 'player':
            return (
              <g key={el.id}>
                <circle
                  cx={toX(el.x)}
                  cy={toY(el.y)}
                  r={10}
                  fill={teamColors[el.team || 'A']}
                  stroke="white"
                  strokeWidth="2"
                />
                {el.label && (
                  <text
                    x={toX(el.x)}
                    y={toY(el.y) + 4}
                    textAnchor="middle"
                    fill="white"
                    fontSize="8"
                    fontWeight="bold"
                  >
                    {el.label}
                  </text>
                )}
              </g>
            );

          case 'cone':
            return (
              <polygon
                key={el.id}
                points={`${toX(el.x)},${toY(el.y) - 6} ${toX(el.x) - 5},${toY(el.y) + 4} ${toX(el.x) + 5},${toY(el.y) + 4}`}
                fill={el.color || '#ff6600'}
                stroke="white"
                strokeWidth="1"
              />
            );

          case 'ball':
            return (
              <circle
                key={el.id}
                cx={toX(el.x)}
                cy={toY(el.y)}
                r={5}
                fill="white"
                stroke="#333"
                strokeWidth="1"
              />
            );

          case 'arrow':
            if (el.endX !== undefined && el.endY !== undefined) {
              const dx = toX(el.endX) - toX(el.x);
              const dy = toY(el.endY) - toY(el.y);
              const angle = Math.atan2(dy, dx);
              const arrowSize = 6;

              return (
                <g key={el.id}>
                  <line
                    x1={toX(el.x)}
                    y1={toY(el.y)}
                    x2={toX(el.endX)}
                    y2={toY(el.endY)}
                    stroke={el.color || 'white'}
                    strokeWidth="2"
                    strokeDasharray={el.dashed ? '4,4' : undefined}
                    opacity="0.8"
                  />
                  {/* Arrowhead */}
                  <polygon
                    points={`0,0 ${-arrowSize},${-arrowSize / 2} ${-arrowSize},${arrowSize / 2}`}
                    fill={el.color || 'white'}
                    opacity="0.8"
                    transform={`translate(${toX(el.endX)},${toY(el.endY)}) rotate(${(angle * 180) / Math.PI})`}
                  />
                </g>
              );
            }
            return null;

          case 'zone':
            return (
              <rect
                key={el.id}
                x={toX(el.x)}
                y={toY(el.y)}
                width={(el.width || 20) / 100 * pitchW}
                height={(el.height || 20) / 100 * pitchH}
                fill={el.color || 'rgba(255,255,255,0.1)'}
                stroke="white"
                strokeWidth="1"
                strokeDasharray="4,4"
                opacity="0.3"
              />
            );

          case 'label':
            return (
              <text
                key={el.id}
                x={toX(el.x)}
                y={toY(el.y)}
                textAnchor="middle"
                fill="white"
                fontSize="10"
                fontWeight="bold"
                opacity="0.8"
              >
                {el.label}
              </text>
            );

          default:
            return null;
        }
      })}
    </svg>
  );
}
