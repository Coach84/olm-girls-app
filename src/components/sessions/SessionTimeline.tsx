import type { SessionBlock } from '../../types/session';
import { Clock, Users, RotateCcw, AlertTriangle } from 'lucide-react';

interface SessionTimelineProps {
  blocks: SessionBlock[];
  onSelectBlock?: (blockId: string) => void;
  selectedBlockId?: string | null;
}

export function SessionTimeline({ blocks, onSelectBlock, selectedBlockId }: SessionTimelineProps) {
  let cumulativeTime = 0;

  return (
    <div className="space-y-1">
      {/* Timeline header */}
      <div className="flex items-center gap-2 text-xs text-gray-400 mb-2 px-1">
        <Clock size={12} />
        <span>Session Timeline</span>
        <span className="flex-1 border-t border-gray-200" />
        <span>{blocks.reduce((s, b) => s + b.duration_minutes, 0)} min total</span>
      </div>

      {blocks.map((block) => {
        const startTime = cumulativeTime;
        cumulativeTime += block.duration_minutes;
        const isSelected = selectedBlockId === block.id;
        const hasVolunteerNeeded = block.type === 'single'
          ? block.drill?.coach_volunteer_needed
          : block.parallel_drills?.some((d) => d.coach_volunteer_needed);

        return (
          <div
            key={block.id}
            onClick={() => onSelectBlock?.(block.id)}
            className={`rounded-xl border-2 transition-all cursor-pointer ${
              isSelected ? 'border-olm-blue shadow-sm' : 'border-gray-200 hover:border-gray-300'
            } ${hasVolunteerNeeded ? 'bg-amber-50/50' : 'bg-white'}`}
          >
            {/* Time marker */}
            <div className="flex items-center gap-2 px-3 pt-2">
              <span className="text-xs font-mono text-gray-400 w-12">{startTime}′</span>
              <div className={`h-0.5 flex-1 ${block.type === 'parallel' ? 'bg-purple-300' : 'bg-olm-blue/30'}`} />
              <span className="text-xs text-gray-400">{block.duration_minutes} min</span>
            </div>

            {/* Block content */}
            <div className="px-3 py-2">
              {block.type === 'single' && block.drill && (
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {block.title && <span className="text-xs text-gray-400">{block.title}</span>}
                      <span className={`font-medium text-sm truncate ${block.drill.is_placeholder ? 'text-amber-600 italic' : 'text-gray-900'}`}>
                        {block.drill.title || 'Untitled drill'}
                      </span>
                    </div>
                    {block.drill.coach_lead && (
                      <span className="text-xs text-olm-blue">👤 {block.drill.coach_lead}</span>
                    )}
                    {block.drill.coach_volunteer_needed && (
                      <span className="text-xs text-amber-600 flex items-center gap-1 mt-0.5">
                        <AlertTriangle size={10} /> Needs a coach to volunteer
                      </span>
                    )}
                  </div>
                </div>
              )}

              {block.type === 'parallel' && block.parallel_drills && (
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
                      ⇄ Parallel
                    </span>
                    {block.rotation && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <RotateCcw size={10} /> Rotate every {block.rotation_duration_minutes}′
                      </span>
                    )}
                    {block.split_method && (
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Users size={10} />
                        {block.split_method === 'random' ? 'Random groups' :
                         block.split_method === 'by-position' ? 'By position' : 'Custom'}
                      </span>
                    )}
                  </div>

                  <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${block.parallel_drills.length}, 1fr)` }}>
                    {block.parallel_drills.map((drill, j) => (
                      <div
                        key={drill.id}
                        className={`rounded-lg p-2 text-xs ${
                          drill.is_placeholder
                            ? 'bg-amber-100 border border-amber-300 border-dashed'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="font-medium text-gray-800 truncate">
                          {String.fromCharCode(65 + j)}) {drill.title || 'Untitled'}
                        </div>
                        {drill.target_group_name && (
                          <div className="text-gray-500 mt-0.5">👥 {drill.target_group_name}</div>
                        )}
                        {drill.coach_lead ? (
                          <div className="text-olm-blue mt-0.5">👤 {drill.coach_lead}</div>
                        ) : drill.coach_volunteer_needed ? (
                          <div className="text-amber-600 mt-0.5 flex items-center gap-1">
                            <AlertTriangle size={9} /> Needs coach
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* End time marker */}
            <div className="flex items-center gap-2 px-3 pb-1.5">
              <span className="text-xs font-mono text-gray-400 w-12">{cumulativeTime}′</span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
