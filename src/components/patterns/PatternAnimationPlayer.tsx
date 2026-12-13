import { useState, useEffect, useRef, useCallback } from 'react';
import type { PatternFrame } from '../../types';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';

interface PatternAnimationPlayerProps {
  frames: PatternFrame[];
  title?: string;
}

export function PatternAnimationPlayer({ frames, title }: PatternAnimationPlayerProps) {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const frame = frames[currentFrame];
  if (!frame || frames.length === 0) return null;

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleNext = useCallback(() => {
    stopTimer();
    const dur = frames[currentFrame]?.duration_ms || 2000;
    timerRef.current = setTimeout(() => {
      setCurrentFrame((prev) => {
        const next = prev + 1;
        if (next >= frames.length) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, dur);
  }, [currentFrame, frames, stopTimer]);

  useEffect(() => {
    if (playing) {
      scheduleNext();
    } else {
      stopTimer();
    }
    return stopTimer;
  }, [playing, currentFrame, scheduleNext, stopTimer]);

  const handlePlay = () => {
    if (currentFrame >= frames.length - 1) setCurrentFrame(0);
    setPlaying(true);
  };
  const handlePause = () => setPlaying(false);
  const handlePrev = () => { setPlaying(false); setCurrentFrame(Math.max(0, currentFrame - 1)); };
  const handleNext = () => { setPlaying(false); setCurrentFrame(Math.min(frames.length - 1, currentFrame + 1)); };
  const handleRestart = () => { setCurrentFrame(0); setPlaying(true); };

  const pitchSVG = (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      style={{ background: '#2d8a4e', borderRadius: fullscreen ? 0 : '8px', width: '100%', height: '100%' }}
    >
      {/* Pitch markings */}
      <rect x="2" y="2" width="96" height="96" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.3" rx="0.5" />
      <line x1="2" y1="50" x2="98" y2="50" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <circle cx="50" cy="50" r="8" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="22" y="2" width="56" height="14" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="22" y="84" width="56" height="14" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="35" y="2" width="30" height="6" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.2" />
      <rect x="35" y="92" width="30" height="6" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.2" />
      <rect x="38" y="0.5" width="24" height="2" fill="none" stroke="white" strokeWidth="0.4" opacity="0.5" />
      <rect x="38" y="97.5" width="24" height="2" fill="none" stroke="white" strokeWidth="0.4" opacity="0.5" />

      {/* Render elements — key includes frame index to force re-render */}
      {frame.pitch_elements.map((el) => {
        const frameKey = `${currentFrame}-${el.id}`;
        switch (el.type) {
          case 'player': {
            const color = el.team === 'B' ? '#ef4444' : el.team === 'neutral' ? '#f59e0b' : '#3b82f6';
            return (
              <g key={frameKey}>
                <circle cx={el.x} cy={el.y} r="2.5" fill={color} stroke="white" strokeWidth="0.3" />
                {el.label && (
                  <text x={el.x} y={el.y + 0.6} textAnchor="middle" fill="white" fontSize="1.6" fontWeight="bold">
                    {el.label}
                  </text>
                )}
              </g>
            );
          }
          case 'cone':
            return (
              <polygon
                key={frameKey}
                points={`${el.x},${el.y - 1.2} ${el.x - 1},${el.y + 0.8} ${el.x + 1},${el.y + 0.8}`}
                fill={el.color || '#ff6600'}
                stroke="white"
                strokeWidth="0.2"
              />
            );
          case 'ball':
            return <circle key={frameKey} cx={el.x} cy={el.y} r="1" fill="white" stroke="#333" strokeWidth="0.2" />;
          case 'arrow':
            if (el.endX !== undefined && el.endY !== undefined) {
              const dx = el.endX - el.x;
              const dy = el.endY - el.y;
              const angle = Math.atan2(dy, dx);
              const headLen = 1.5;
              return (
                <g key={frameKey} opacity="0.7">
                  <line x1={el.x} y1={el.y} x2={el.endX} y2={el.endY} stroke={el.color || 'white'} strokeWidth="0.4" strokeDasharray={el.dashed ? '1,1' : undefined} />
                  <polygon
                    points={`${el.endX},${el.endY} ${el.endX - headLen * Math.cos(angle - 0.4)},${el.endY - headLen * Math.sin(angle - 0.4)} ${el.endX - headLen * Math.cos(angle + 0.4)},${el.endY - headLen * Math.sin(angle + 0.4)}`}
                    fill={el.color || 'white'}
                  />
                </g>
              );
            }
            return null;
          case 'label':
            return (
              <text key={frameKey} x={el.x} y={el.y} textAnchor="middle" fill="white" fontSize="2" fontWeight="bold" opacity="0.8">
                {el.label}
              </text>
            );
          default:
            return null;
        }
      })}

      {/* Frame description overlay */}
      <rect x="5" y="90" width="90" height="8" rx="1" fill="rgba(0,0,0,0.5)" />
      <text x="50" y="95" textAnchor="middle" fill="white" fontSize="2.2" fontWeight="bold">
        {frame.description || `Frame ${currentFrame + 1}`}
      </text>
    </svg>
  );

  // Controls bar
  const controls = (
    <div className="flex items-center justify-center gap-3 py-2">
      <button onClick={handleRestart} className="p-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100">
        <RotateCcw size={16} />
      </button>
      <button onClick={handlePrev} disabled={currentFrame === 0} className="p-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 disabled:opacity-30">
        <SkipBack size={16} />
      </button>
      {playing ? (
        <button onClick={handlePause} className="p-2.5 bg-olm-blue text-white rounded-full hover:bg-blue-600">
          <Pause size={18} />
        </button>
      ) : (
        <button onClick={handlePlay} className="p-2.5 bg-olm-blue text-white rounded-full hover:bg-blue-600">
          <Play size={18} />
        </button>
      )}
      <button onClick={handleNext} disabled={currentFrame >= frames.length - 1} className="p-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 disabled:opacity-30">
        <SkipForward size={16} />
      </button>
      <button onClick={() => setFullscreen(!fullscreen)} className="p-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100">
        {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    </div>
  );

  // Frame progress dots
  const progressDots = (
    <div className="flex justify-center gap-1.5 py-1">
      {frames.map((_, i) => (
        <button
          key={i}
          onClick={() => { setPlaying(false); setCurrentFrame(i); }}
          className={`w-2 h-2 rounded-full transition-colors ${
            i === currentFrame ? 'bg-olm-blue' : i < currentFrame ? 'bg-blue-200' : 'bg-gray-300'
          }`}
        />
      ))}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 bg-gray-900 shrink-0">
          <span className="text-white text-sm font-semibold">{title || 'Pattern Animation'}</span>
          <span className="text-xs text-gray-400">Frame {currentFrame + 1} of {frames.length}</span>
        </div>
        <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
          {pitchSVG}
        </div>
        <div className="bg-gray-900 shrink-0">
          <div className="flex items-center justify-center gap-3 py-2">
            <button onClick={handleRestart} className="p-1.5 text-gray-400 hover:text-white"><RotateCcw size={18} /></button>
            <button onClick={handlePrev} disabled={currentFrame === 0} className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30"><SkipBack size={18} /></button>
            {playing ? (
              <button onClick={handlePause} className="p-3 bg-olm-blue text-white rounded-full"><Pause size={22} /></button>
            ) : (
              <button onClick={handlePlay} className="p-3 bg-olm-blue text-white rounded-full"><Play size={22} /></button>
            )}
            <button onClick={handleNext} disabled={currentFrame >= frames.length - 1} className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30"><SkipForward size={18} /></button>
            <button onClick={() => setFullscreen(false)} className="p-1.5 text-gray-400 hover:text-white"><Minimize2 size={18} /></button>
          </div>
          <div className="flex justify-center gap-2 pb-3">
            {frames.map((_, i) => (
              <button key={i} onClick={() => { setPlaying(false); setCurrentFrame(i); }}
                className={`w-2.5 h-2.5 rounded-full ${i === currentFrame ? 'bg-olm-blue' : i < currentFrame ? 'bg-blue-400' : 'bg-gray-600'}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 rounded-lg overflow-hidden">
      {pitchSVG}
      {progressDots}
      {controls}
    </div>
  );
}
