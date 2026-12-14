import { useState, useEffect } from 'react';
import { useChallengeStore } from '../stores/challengeStore';
import { useAuthStore } from '../stores/authStore';
import { Trophy, Plus, Flame, Calendar, X, Check, Trash2 } from 'lucide-react';

export function OutsideTrainingPage() {
  const { challenges, logs, fetchChallenges, createChallenge, deleteChallenge, logTraining, deleteLog, getLeaderboard, getActiveChallenge } = useChallengeStore();

  useEffect(() => { fetchChallenges(); }, [fetchChallenges]);
  const { user } = useAuthStore();
  const isCoach = user?.role === 'coach';

  const [tab, setTab] = useState<'leaderboard' | 'log' | 'challenges'>('leaderboard');
  const [showLogForm, setShowLogForm] = useState(false);
  const [showChallengeForm, setShowChallengeForm] = useState(false);

  // Log form
  const [logActivity, setLogActivity] = useState('');
  const [logDuration, setLogDuration] = useState(15);
  const [logNotes, setLogNotes] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);

  // Challenge form
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cStart, setCStart] = useState(new Date().toISOString().split('T')[0]);
  const [cEnd, setCEnd] = useState('');

  const currentMonth = new Date().toISOString().slice(0, 7);
  const leaderboard = getLeaderboard(currentMonth);
  const activeChallenge = getActiveChallenge();
  const myLogs = user ? logs.filter((l) => l.player_id === user.id) : [];

  const handleLogTraining = () => {
    if (!user || !logActivity.trim()) return;
    logTraining({
      player_id: user.id,
      player_name: user.name,
      challenge_id: activeChallenge?.id,
      activity: logActivity.trim(),
      duration_minutes: logDuration,
      notes: logNotes.trim() || undefined,
      date: logDate,
    });
    setLogActivity(''); setLogDuration(15); setLogNotes(''); setShowLogForm(false);
  };

  const handleCreateChallenge = () => {
    if (!user || !cTitle.trim() || !cEnd) return;
    createChallenge({ title: cTitle.trim(), description: cDesc.trim(), target_group: 'all', start_date: cStart, end_date: cEnd, created_by: user.id, created_by_name: user.name });
    setCTitle(''); setCDesc(''); setCEnd(''); setShowChallengeForm(false);
  };

  const monthName = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Training Challenges</h2>
          <p className="text-gray-500 text-sm">Practice at home, compete with teammates</p>
        </div>
      </div>

      {/* Why it matters */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
        <h3 className="font-semibold text-blue-800 text-sm mb-1">⚽ Why train beyond sessions?</h3>
        <p className="text-xs text-blue-700 leading-relaxed">
          In a typical week you get around 2 hours with the ball at training and games. The girls who improve fastest are the ones who get extra touches outside of that. 
          Even 15 minutes a day of ball mastery, passing against a wall, or practising skills in the garden adds up to <strong>hours more time with the ball every month</strong>. 
          That extra time is where real confidence and ability comes from — it's the difference between being comfortable on the ball and being brilliant on it. 
          Log what you do, challenge your teammates, and watch how quickly you improve! 🏴󠁧󠁢󠁳󠁣󠁴󠁿
        </p>
      </div>

      {/* Active challenge banner */}
      {activeChallenge && (
        <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Flame size={18} />
            <span className="font-bold">Active Challenge</span>
          </div>
          <h3 className="text-lg font-bold">{activeChallenge.title}</h3>
          <p className="text-sm opacity-90 mt-1">{activeChallenge.description}</p>
          <p className="text-xs opacity-75 mt-2">
            Ends: {new Date(activeChallenge.end_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
        {([
          { key: 'leaderboard' as const, label: '🏆 Leaderboard' },
          { key: 'log' as const, label: '📝 My Training' },
          { key: 'challenges' as const, label: '🏅 Challenges' },
        ]).map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors ${tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Leaderboard */}
      {tab === 'leaderboard' && (
        <div>
          <h3 className="text-sm font-semibold text-gray-500 mb-3">{monthName} Leaderboard</h3>
          {leaderboard.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200">
              <Trophy size={40} className="text-gray-300 mx-auto" />
              <p className="mt-2 text-gray-500 text-sm">No training logged this month</p>
              <p className="text-xs text-gray-400 mt-1">Be the first to log a session!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry, i) => (
                <div key={entry.player_id} className={`flex items-center gap-3 bg-white rounded-xl border p-3 ${i < 3 ? 'border-amber-200' : 'border-gray-200'}`}>
                  <span className={`text-lg font-bold w-8 text-center ${i === 0 ? 'text-amber-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-400'}`}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`}
                  </span>
                  <div className="flex-1">
                    <span className="font-semibold text-sm text-gray-900">{entry.player_name}</span>
                    <span className="text-xs text-gray-500 ml-2">{entry.total_sessions} sessions</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-olm-blue">{entry.total_minutes}</span>
                    <span className="text-xs text-gray-500"> min</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* My Training Log */}
      {tab === 'log' && (
        <div>
          <button onClick={() => setShowLogForm(true)} className="w-full mb-4 flex items-center justify-center gap-2 bg-olm-green text-white py-2.5 rounded-lg text-sm font-semibold">
            <Plus size={16} /> Log Training Session
          </button>

          {showLogForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Log Training</h3>
                <button onClick={() => setShowLogForm(false)} className="text-gray-400"><X size={16} /></button>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">What did you practice?</label>
                <select value={logActivity} onChange={(e) => setLogActivity(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                  <option value="">Select...</option>
                  <option value="Dribbling">Dribbling</option>
                  <option value="Passing">Passing</option>
                  <option value="Shooting">Shooting</option>
                  <option value="Ball Mastery">Ball Mastery</option>
                  <option value="First Touch">First Touch</option>
                  <option value="Fitness">Fitness</option>
                  <option value="Goalkeeping">Goalkeeping</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Duration (min)</label>
                  <input type="number" value={logDuration} onChange={(e) => setLogDuration(Number(e.target.value))} min={5} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                  <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
              </div>
              <input type="text" value={logNotes} onChange={(e) => setLogNotes(e.target.value)} placeholder="Notes (optional)" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <button onClick={handleLogTraining} disabled={!logActivity} className="w-full bg-olm-green text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                <Check size={16} /> Log It
              </button>
            </div>
          )}

          {myLogs.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200">
              <p className="text-gray-500 text-sm">No training logged yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {myLogs.slice(0, 20).map((log) => (
                <div key={log.id} className="bg-white rounded-lg border border-gray-200 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-gray-900">{log.activity}</span>
                      <span className="text-xs text-gray-400">{log.duration_minutes} min</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                      <Calendar size={10} /> {new Date(log.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      {log.notes && <span>• {log.notes}</span>}
                    </div>
                  </div>
                  <button onClick={() => deleteLog(log.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Challenges */}
      {tab === 'challenges' && (
        <div>
          {isCoach && (
            <button onClick={() => setShowChallengeForm(true)} className="w-full mb-4 flex items-center justify-center gap-2 bg-purple-500 text-white py-2.5 rounded-lg text-sm font-semibold">
              <Plus size={16} /> Create Challenge
            </button>
          )}

          {showChallengeForm && isCoach && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
              <div className="flex items-center justify-between"><h3 className="font-semibold text-sm">New Challenge</h3><button onClick={() => setShowChallengeForm(false)} className="text-gray-400"><X size={16} /></button></div>
              <input type="text" value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Challenge title" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <textarea value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Description & rules" rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none" />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium text-gray-500">Start</label><input type="date" value={cStart} onChange={(e) => setCStart(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
                <div><label className="text-xs font-medium text-gray-500">End</label><input type="date" value={cEnd} onChange={(e) => setCEnd(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1" /></div>
              </div>
              <button onClick={handleCreateChallenge} disabled={!cTitle.trim() || !cEnd} className="w-full bg-purple-500 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">Create Challenge</button>
            </div>
          )}

          {challenges.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200"><p className="text-gray-500 text-sm">No challenges yet</p></div>
          ) : (
            <div className="space-y-2">
              {challenges.map((c) => {
                const isActive = c.start_date <= new Date().toISOString() && c.end_date >= new Date().toISOString();
                return (
                  <div key={c.id} className={`bg-white rounded-xl border p-4 ${isActive ? 'border-purple-300' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-sm">{c.title}</h4>
                          {isActive && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Active</span>}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{c.description}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(c.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} — {new Date(c.end_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                          {' '}• by {c.created_by_name}
                        </p>
                      </div>
                      {isCoach && <button onClick={() => deleteChallenge(c.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
