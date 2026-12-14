import { useState, useRef, useEffect } from 'react';
import { useTeamStore, type ScenarioCategory, SUGGESTED_SCENARIOS } from '../stores/teamStore';
import { useAuthStore } from '../stores/authStore';
import { ContentLifecycleRow } from '../components/common/ContentLifecycleRow';
import {
  POSITION_LABELS,
  POSITION_SHORT,
  FORMATION_433,
  FORMATION_DEFENSIVE,
  FORMATION_ATTACKING,
  type Position,
} from '../types';
import { Plus, X, Check, Users, Shield, Target, Maximize2, Minimize2, Edit, Trash2, BarChart3 } from 'lucide-react';

export function TeamPage() {
  const { players, addPlayer, updatePlayer, removePlayer, scenarios, addScenario, deleteScenario, updateScenarioPlayerPosition, fetchTeam } = useTeamStore();
  useEffect(() => { fetchTeam(); }, [fetchTeam]);
  const { user } = useAuthStore();
  const isCoach = user?.role === 'coach';
  const isPlayer = user?.role === 'player';

  const [categoryTab, setCategoryTab] = useState<'offensive' | 'defensive' | 'depth' | 'roster'>('offensive');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [dragging, setDragging] = useState<Position | null>(null);
  const pitchRef = useRef<SVGSVGElement>(null);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

  const [showAddScenario, setShowAddScenario] = useState(false);
  const [newScenarioName, setNewScenarioName] = useState('');
  const [newScenarioDesc, setNewScenarioDesc] = useState('');

  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [playerPos1, setPlayerPos1] = useState<Position | ''>('');
  const [playerPos2, setPlayerPos2] = useState<Position | ''>('');
  const [playerPos3, setPlayerPos3] = useState<Position | ''>('');
  const [playerNotes, setPlayerNotes] = useState('');

  const categoryScenarios = scenarios.filter((s) => s.category === categoryTab);
  const selectedScenario = scenarios.find((s) => s.id === selectedScenarioId);
  const defaultCoords = categoryTab === 'defensive' ? FORMATION_DEFENSIVE : FORMATION_ATTACKING;

  // Find the current player's profile (for player-specific view)
  const myPlayerProfile = isPlayer ? players.find((p) => p.user_id === user?.id || p.name === user?.name) : null;

  const getPositionCoords = (pos: Position) => selectedScenario?.player_positions[pos] || defaultCoords[pos];

  const getPlayersForPosition = (pos: Position) =>
    players.filter((p) => p.position1 === pos || p.position2 === pos || p.position3 === pos);

  const getDepth = (pos: Position) => ({
    first: players.filter((p) => p.position1 === pos),
    second: players.filter((p) => p.position2 === pos),
    third: players.filter((p) => p.position3 === pos),
    total: players.filter((p) => p.position1 === pos || p.position2 === pos || p.position3 === pos),
  });

  const getPriority = (player: { position1: string; position2: string; position3: string }, pos: Position) =>
    player.position1 === pos ? '1st' : player.position2 === pos ? '2nd' : '3rd';

  const isMyPosition = (pos: Position) => {
    if (!myPlayerProfile) return false;
    return myPlayerProfile.position1 === pos || myPlayerProfile.position2 === pos || myPlayerProfile.position3 === pos;
  };

  const availableSuggestions = SUGGESTED_SCENARIOS.filter(
    (s) => s.category === categoryTab && !scenarios.find((sc) => sc.name === s.name && sc.category === s.category)
  );

  const handleAddScenario = async (name: string, desc: string) => {
    if (!user || categoryTab === 'roster' || categoryTab === 'depth') return;
    const s = await addScenario({ name, category: categoryTab as ScenarioCategory, description: desc, created_by: user.id, created_by_name: user.name });
    setSelectedScenarioId(s.id);
    setShowAddScenario(false); setNewScenarioName(''); setNewScenarioDesc('');
  };

  const handlePointerDown = (pos: Position) => { if (isCoach && selectedScenario) setDragging(pos); };
  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !selectedScenario || !pitchRef.current) return;
    const svg = pitchRef.current; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const svgPt = pt.matrixTransform(svg.getScreenCTM()?.inverse());
    updateScenarioPlayerPosition(selectedScenario.id, dragging, Math.max(2, Math.min(98, svgPt.x)), Math.max(2, Math.min(98, svgPt.y)));
  };
  const handlePointerUp = () => setDragging(null);

  const resetPlayerForm = () => { setPlayerName(''); setPlayerPos1(''); setPlayerPos2(''); setPlayerPos3(''); setPlayerNotes(''); setShowAddPlayer(false); setEditingPlayerId(null); };
  const handleSavePlayer = () => {
    if (!playerName.trim()) return;
    if (editingPlayerId) updatePlayer(editingPlayerId, { name: playerName.trim(), position1: playerPos1, position2: playerPos2, position3: playerPos3, notes: playerNotes.trim() });
    else addPlayer({ name: playerName.trim(), position1: playerPos1, position2: playerPos2, position3: playerPos3, is_registered: false, notes: playerNotes.trim() });
    resetPlayerForm();
  };
  const startEditPlayer = (p: typeof players[0]) => {
    setEditingPlayerId(p.id); setPlayerName(p.name); setPlayerPos1(p.position1); setPlayerPos2(p.position2); setPlayerPos3(p.position3); setPlayerNotes(p.notes); setShowAddPlayer(true);
  };

  // Position circle color based on depth
  const getPosColor = (pos: Position) => {
    if (isPlayer && myPlayerProfile) {
      return isMyPosition(pos) ? '#fbbf24' : 'rgba(255,255,255,0.3)';
    }
    return pos === 'GK' ? '#f59e0b' : ['LB','LCB','RCB','RB'].includes(pos) ? '#3b82f6' : ['LCM','CM','RCM'].includes(pos) ? '#10b981' : '#ef4444';
  };

  const pitchMarkings = (
    <>
      <rect x="2" y="2" width="96" height="96" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.3" rx="0.5" />
      <line x1="2" y1="50" x2="98" y2="50" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <circle cx="50" cy="50" r="8" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="22" y="2" width="56" height="14" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="22" y="84" width="56" height="14" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.25" />
      <rect x="35" y="2" width="30" height="6" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.2" />
      <rect x="35" y="92" width="30" height="6" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.2" />
      <rect x="38" y="0.5" width="24" height="2" fill="none" stroke="white" strokeWidth="0.4" opacity="0.5" />
      <rect x="38" y="97.5" width="24" height="2" fill="none" stroke="white" strokeWidth="0.4" opacity="0.5" />
      <text x="50" y="99.5" textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize="2">Our Goal</text>
      <text x="50" y="1.8" textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize="2">Their Goal</text>
      {selectedScenario && <text x="50" y="49" textAnchor="middle" fill="rgba(255,255,255,0.12)" fontSize="3.5" fontWeight="bold">{selectedScenario.name}</text>}
    </>
  );

  const positionCircles = FORMATION_433.map((pos) => {
    const c = getPositionCoords(pos);
    const isDrag = dragging === pos;
    const isSel = selectedPosition === pos;
    const depth = getDepth(pos);
    const myPos = isMyPosition(pos);
    const color = getPosColor(pos);

    return (
      <g key={pos} onPointerDown={() => handlePointerDown(pos)} onClick={() => { if (!dragging) setSelectedPosition(isSel ? null : pos); }} style={{ cursor: selectedScenario && isCoach ? 'grab' : 'pointer' }}>
        {(isDrag || isSel || myPos) && <circle cx={c.x} cy={c.y} r="3.5" fill="none" stroke={myPos ? '#fbbf24' : '#fbbf24'} strokeWidth="0.4" strokeDasharray={myPos ? undefined : '1,0.8'} />}
        <circle cx={c.x} cy={c.y} r="2.5" fill={color} stroke={isDrag ? '#fbbf24' : 'white'} strokeWidth={isDrag ? '0.5' : '0.3'} />
        <text x={c.x} y={c.y + 0.6} textAnchor="middle" fill="white" fontSize="1.8" fontWeight="bold">{POSITION_SHORT[pos]}</text>
        {/* Player count below */}
        <text x={c.x} y={c.y + 4} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="1.3">
          {depth.total.length > 0 ? `${depth.total.length}` : ''}
        </text>
      </g>
    );
  });

  // Fullscreen
  if (fullscreen && selectedScenario) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 bg-gray-900 shrink-0">
          <span className="text-white text-sm font-semibold">{categoryTab === 'offensive' ? '⚽' : '🛡️'} {selectedScenario.name}</span>
          <button onClick={() => setFullscreen(false)} className="text-white p-1"><Minimize2 size={20} /></button>
        </div>
        <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
          <svg ref={pitchRef} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ background: '#2d8a4e', borderRadius: '8px', touchAction: 'none', maxWidth: '100%', maxHeight: '100%' }} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
            {pitchMarkings}{positionCircles}
          </svg>
        </div>
        {selectedPosition && (
          <div className="bg-gray-900 px-3 py-2 border-t border-gray-700 shrink-0">
            <div className="text-sm text-white font-semibold">{POSITION_LABELS[selectedPosition]}</div>
            <div className="flex gap-2 flex-wrap mt-1">
              {getPlayersForPosition(selectedPosition).map((p) => (
                <span key={p.id} className={`text-xs px-2 py-1 rounded ${p.position1 === selectedPosition ? 'bg-green-800 text-green-200' : p.position2 === selectedPosition ? 'bg-amber-800 text-amber-200' : 'bg-gray-700 text-gray-300'}`}>{p.name} ({getPriority(p, selectedPosition)})</span>
              ))}
              {getPlayersForPosition(selectedPosition).length === 0 && <span className="text-xs text-gray-500">No players</span>}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Team Setup</h2>
          <p className="text-gray-500 text-sm">4-3-3 • {players.length} players</p>
        </div>
      </div>

      {/* Player's own position banner */}
      {isPlayer && myPlayerProfile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
          <h3 className="font-semibold text-amber-800 text-sm">Your Positions</h3>
          <div className="flex gap-2 mt-2">
            {myPlayerProfile.position1 && <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-lg font-medium">1st: {POSITION_LABELS[myPlayerProfile.position1]}</span>}
            {myPlayerProfile.position2 && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-lg font-medium">2nd: {POSITION_LABELS[myPlayerProfile.position2]}</span>}
            {myPlayerProfile.position3 && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-lg font-medium">3rd: {POSITION_LABELS[myPlayerProfile.position3]}</span>}
          </div>
          <p className="text-xs text-amber-600 mt-2">Your positions are highlighted in gold on the pitch below ⬇️</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
        {([
          { key: 'offensive' as const, label: 'Attacking', icon: <Target size={13} />, color: 'bg-green-500' },
          { key: 'defensive' as const, label: 'Defensive', icon: <Shield size={13} />, color: 'bg-red-500' },
          { key: 'depth' as const, label: 'Squad Depth', icon: <BarChart3 size={13} />, color: 'bg-purple-500' },
          { key: 'roster' as const, label: 'Players', icon: <Users size={13} />, color: 'bg-olm-blue' },
        ]).map(({ key, label, icon, color }) => (
          <button key={key} onClick={() => { setCategoryTab(key); setSelectedScenarioId(null); setSelectedPosition(null); }}
            className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-md text-xs font-semibold transition-colors ${categoryTab === key ? `${color} text-white shadow-sm` : 'text-gray-600'}`}>
            {icon} {label}
          </button>
        ))}
      </div>

      {/* Squad Depth tab */}
      {categoryTab === 'depth' && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-3 py-2 font-semibold text-gray-700">Position</th>
                  <th className="text-center px-2 py-2 font-semibold text-green-700">1st</th>
                  <th className="text-center px-2 py-2 font-semibold text-amber-700">2nd</th>
                  <th className="text-center px-2 py-2 font-semibold text-gray-500">3rd</th>
                  <th className="text-center px-2 py-2 font-semibold text-gray-700">Total</th>
                </tr>
              </thead>
              <tbody>
                {FORMATION_433.map((pos) => {
                  const d = getDepth(pos);
                  const hasGap = d.first.length === 0;
                  return (
                    <tr key={pos} className={`border-b border-gray-100 ${hasGap ? 'bg-red-50' : ''}`}
                      onClick={() => setSelectedPosition(selectedPosition === pos ? null : pos)}>
                      <td className="px-3 py-2.5 font-medium cursor-pointer hover:text-olm-blue">
                        {POSITION_LABELS[pos]}
                        {hasGap && <span className="ml-1 text-red-500 text-xs">⚠️</span>}
                      </td>
                      <td className="text-center px-2 py-2.5">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${d.first.length > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-500'}`}>{d.first.length}</span>
                      </td>
                      <td className="text-center px-2 py-2.5">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${d.second.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-400'}`}>{d.second.length}</span>
                      </td>
                      <td className="text-center px-2 py-2.5">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold bg-gray-100 text-gray-500">{d.third.length}</span>
                      </td>
                      <td className="text-center px-2 py-2.5">
                        <span className="font-bold text-gray-700">{d.total.length}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <span className="text-2xl font-bold text-gray-900">{players.length}</span>
              <p className="text-xs text-gray-500">Total Players</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <span className="text-2xl font-bold text-green-600">{FORMATION_433.filter((p) => getDepth(p).first.length > 0).length}/11</span>
              <p className="text-xs text-gray-500">Positions Filled</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <span className="text-2xl font-bold text-red-500">{FORMATION_433.filter((p) => getDepth(p).first.length === 0).length}</span>
              <p className="text-xs text-gray-500">Gaps</p>
            </div>
          </div>

          {/* Position detail when tapped */}
          {selectedPosition && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900">{POSITION_LABELS[selectedPosition]}</h3>
                <button onClick={() => setSelectedPosition(null)} className="text-gray-400"><X size={16} /></button>
              </div>
              {(['first', 'second', 'third'] as const).map((priority) => {
                const d = getDepth(selectedPosition);
                const list = d[priority];
                if (list.length === 0) return null;
                const label = priority === 'first' ? '1st Choice' : priority === 'second' ? '2nd Choice' : '3rd Choice';
                const color = priority === 'first' ? 'bg-green-100 text-green-700' : priority === 'second' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600';
                return (
                  <div key={priority} className="mb-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{label}</span>
                    <div className="mt-1 space-y-1">
                      {list.map((p) => <div key={p.id} className="text-sm text-gray-700 pl-2">• {p.name}</div>)}
                    </div>
                  </div>
                );
              })}
              {getDepth(selectedPosition).total.length === 0 && <p className="text-sm text-gray-400">No players for this position</p>}
            </div>
          )}
        </div>
      )}

      {/* Attacking / Defensive scenarios */}
      {(categoryTab === 'offensive' || categoryTab === 'defensive') && (
        <div className="space-y-2 mb-4">
          {categoryScenarios.length === 0 && (
            <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-6 text-center">
              <p className="text-gray-500 text-sm">No {categoryTab} scenarios yet</p>
              <p className="text-gray-400 text-xs mt-1">Add a scenario to set up positions</p>
            </div>
          )}
          {categoryScenarios.map((scenario) => {
            const isSel = selectedScenarioId === scenario.id;
            return (
              <div key={scenario.id} className={`bg-white rounded-xl border-2 transition-colors ${isSel ? 'border-olm-blue' : 'border-gray-200'}`}>
                <div className="p-3 cursor-pointer" onClick={() => setSelectedScenarioId(isSel ? null : scenario.id)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-sm text-gray-900">{scenario.name}</h4>
                      <p className="text-xs text-gray-500">{scenario.description}</p>
                      <p className="text-xs text-gray-400 mt-0.5">by {scenario.created_by_name} • {new Date(scenario.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isSel && <button onClick={(e) => { e.stopPropagation(); setFullscreen(true); }} className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200"><Maximize2 size={14} /></button>}
                      {isCoach && <button onClick={(e) => { e.stopPropagation(); if (confirm('Delete?')) { deleteScenario(scenario.id); setSelectedScenarioId(null); }}} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>}
                    </div>
                  </div>
                  <ContentLifecycleRow contentType="scenario" contentId={scenario.id} contentTitle={scenario.name} voteMode="majority" />
                </div>
                {isSel && (
                  <div className="border-t border-gray-100 p-3">
                    {(!selectedScenario?.player_positions || Object.keys(selectedScenario.player_positions).length === 0) && isCoach && (
                      <p className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg mb-2">💡 Go fullscreen to drag positions for this scenario</p>
                    )}
                    <svg ref={pitchRef} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" className="w-full" style={{ background: '#2d8a4e', borderRadius: '8px', touchAction: 'none' }} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
                      {pitchMarkings}{positionCircles}
                    </svg>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add scenario */}
          {isCoach && !showAddScenario && (
            <button onClick={() => setShowAddScenario(true)} className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-olm-blue hover:text-olm-blue">
              <Plus size={16} /> Add {categoryTab === 'offensive' ? 'Attacking' : 'Defensive'} Scenario
            </button>
          )}
          {showAddScenario && isCoach && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center justify-between"><h3 className="font-semibold text-sm">New Scenario</h3><button onClick={() => setShowAddScenario(false)} className="text-gray-400"><X size={16} /></button></div>
              {availableSuggestions.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-1.5">Quick add:</p>
                  <div className="flex flex-wrap gap-1.5">{availableSuggestions.map((s) => (<button key={s.name} onClick={() => handleAddScenario(s.name, s.description)} className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full hover:bg-blue-100">+ {s.name}</button>))}</div>
                </div>
              )}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs text-gray-500 mb-1.5">Or custom:</p>
                <input type="text" value={newScenarioName} onChange={(e) => setNewScenarioName(e.target.value)} placeholder="Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2" />
                <input type="text" value={newScenarioDesc} onChange={(e) => setNewScenarioDesc(e.target.value)} placeholder="Description" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2" />
                <button onClick={() => { if (newScenarioName.trim()) handleAddScenario(newScenarioName.trim(), newScenarioDesc.trim()); }} disabled={!newScenarioName.trim()} className="w-full bg-olm-blue text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">Add</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Position detail panel (for attacking/defensive tabs) */}
      {selectedPosition && (categoryTab === 'offensive' || categoryTab === 'defensive') && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900">{POSITION_LABELS[selectedPosition]}</h3>
            <button onClick={() => setSelectedPosition(null)} className="text-gray-400"><X size={16} /></button>
          </div>
          {getPlayersForPosition(selectedPosition).length === 0
            ? <p className="text-sm text-gray-400">No players assigned</p>
            : <div className="space-y-1.5">{getPlayersForPosition(selectedPosition).sort((a,b) => {
                const pa = a.position1 === selectedPosition ? 1 : a.position2 === selectedPosition ? 2 : 3;
                const pb = b.position1 === selectedPosition ? 1 : b.position2 === selectedPosition ? 2 : 3;
                return pa - pb;
              }).map((p) => (
                <div key={p.id} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
                  <span className={`w-2 h-2 rounded-full ${p.position1 === selectedPosition ? 'bg-green-500' : 'bg-amber-500'}`} />
                  <span className="text-sm font-medium flex-1">{p.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.position1 === selectedPosition ? 'bg-green-100 text-green-700' : p.position2 === selectedPosition ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>{getPriority(p, selectedPosition)}</span>
                </div>
              ))}</div>}
        </div>
      )}

      {/* Roster */}
      {categoryTab === 'roster' && (
        <div>
          {isCoach && <button onClick={() => { resetPlayerForm(); setShowAddPlayer(true); }} className="w-full mb-4 flex items-center justify-center gap-2 bg-olm-blue text-white py-2.5 rounded-lg text-sm font-semibold"><Plus size={16} /> Add Player</button>}
          {showAddPlayer && isCoach && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4 space-y-3">
              <div className="flex items-center justify-between"><h3 className="font-semibold">{editingPlayerId ? 'Edit' : 'Add'} Player</h3><button onClick={resetPlayerForm} className="text-gray-400"><X size={18} /></button></div>
              <input type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Name" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm" />
              <div className="grid grid-cols-3 gap-2">
                {([['1st', playerPos1, setPlayerPos1, 'text-green-600'], ['2nd', playerPos2, setPlayerPos2, 'text-amber-600'], ['3rd', playerPos3, setPlayerPos3, 'text-gray-500']] as const).map(([l, v, s, c]) => (
                  <div key={l}><span className={`text-xs font-semibold ${c}`}>{l}</span><select value={v} onChange={(e) => s(e.target.value as Position)} className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm mt-1"><option value="">—</option>{FORMATION_433.map((p) => <option key={p} value={p}>{POSITION_LABELS[p]}</option>)}</select></div>
                ))}
              </div>
              <input type="text" value={playerNotes} onChange={(e) => setPlayerNotes(e.target.value)} placeholder="Notes" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <button onClick={handleSavePlayer} disabled={!playerName.trim()} className="w-full bg-olm-blue text-white py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"><Check size={16} /> {editingPlayerId ? 'Save' : 'Add'}</button>
            </div>
          )}
          {players.length === 0 ? <div className="text-center py-8 bg-white rounded-xl border border-gray-200"><Users size={40} className="text-gray-300 mx-auto" /><p className="mt-2 text-gray-500 text-sm">No players yet</p></div>
          : <div className="space-y-1.5">{players.map((p) => (
              <div key={p.id} className="bg-white rounded-lg border border-gray-200 p-3 flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-sm text-gray-900">{p.name}</span>
                  <div className="flex gap-1 mt-0.5 flex-wrap">
                    {p.position1 && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">1st: {POSITION_LABELS[p.position1]}</span>}
                    {p.position2 && <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">2nd: {POSITION_LABELS[p.position2]}</span>}
                    {p.position3 && <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">3rd: {POSITION_LABELS[p.position3]}</span>}
                    {!p.position1 && !p.position2 && !p.position3 && <span className="text-xs text-gray-400">No positions</span>}
                  </div>
                </div>
                {isCoach && <div className="flex gap-1 shrink-0"><button onClick={() => startEditPlayer(p)} className="p-1.5 text-gray-400 hover:text-olm-blue"><Edit size={14} /></button><button onClick={() => { if (confirm('Remove?')) removePlayer(p.id); }} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button></div>}
              </div>
            ))}</div>}
        </div>
      )}
    </div>
  );
}
