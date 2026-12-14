import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export function DataMigration() {
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const addLog = (msg: string) => setLog((prev) => [...prev, msg]);

  const handleMigrate = async () => {
    setRunning(true);
    setLog(['Starting migration from localStorage to Supabase...']);

    // Read all localStorage stores
    const stores: Record<string, any> = {};
    ['olm-patterns', 'olm-team-v2', 'olm-team', 'olm-challenges', 'olm-approvals', 'olm-sessions', 'olm-feedback'].forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw) {
        try { stores[key] = JSON.parse(raw); } catch {}
      }
    });

    // Patterns
    const patterns = stores['olm-patterns']?.state?.patterns || [];
    if (patterns.length > 0) {
      addLog(`\nFound ${patterns.length} patterns...`);
      for (const p of patterns) {
        const row = {
          id: p.id, title: p.title, description: p.description || '', pattern_type: p.pattern_type,
          instructions: p.instructions || '', frames: p.frames || [], status: p.status || 'draft',
          vote_deadline: p.vote_deadline || null, created_by: p.created_by, created_by_name: p.created_by_name,
          created_at: p.created_at, updated_at: p.updated_at,
        };
        const { error } = await supabase.from('patterns').upsert(row).select();
        addLog(`  Pattern "${p.title}": ${error ? '❌ ' + error.message : '✅'}`);
      }
    } else {
      addLog('No patterns in localStorage');
    }

    // Votes
    const votes = stores['olm-patterns']?.state?.votes || [];
    if (votes.length > 0) {
      addLog(`\nFound ${votes.length} pattern votes...`);
      for (const v of votes) {
        const { error } = await supabase.from('pattern_votes').upsert(v).select();
        addLog(`  Vote: ${error ? '❌ ' + error.message : '✅'}`);
      }
    }

    // Team players
    const teamData = stores['olm-team-v2']?.state || stores['olm-team']?.state || {};
    const players = teamData.players || [];
    if (players.length > 0) {
      addLog(`\nFound ${players.length} players...`);
      for (const p of players) {
        const row = {
          id: p.id, name: p.name, position1: p.position1 || '', position2: p.position2 || '',
          position3: p.position3 || '', is_registered: p.is_registered || false,
          user_id: p.user_id || null, notes: p.notes || '',
        };
        const { error } = await supabase.from('team_players').upsert(row).select();
        addLog(`  Player "${p.name}": ${error ? '❌ ' + error.message : '✅'}`);
      }
    } else {
      addLog('No players in localStorage');
    }

    // Formation scenarios
    const scenarios = teamData.scenarios || [];
    if (scenarios.length > 0) {
      addLog(`\nFound ${scenarios.length} formation scenarios...`);
      for (const s of scenarios) {
        const row = {
          id: s.id, name: s.name, category: s.category, description: s.description || '',
          player_positions: s.player_positions || s.playerPositions || {},
          created_by: s.created_by, created_by_name: s.created_by_name, created_at: s.created_at,
        };
        const { error } = await supabase.from('formation_scenarios').upsert(row).select();
        addLog(`  Scenario "${s.name}": ${error ? '❌ ' + error.message : '✅'}`);
      }
    } else {
      addLog('No scenarios in localStorage');
    }

    // Approvals
    const approvals = stores['olm-approvals']?.state?.approvals || [];
    if (approvals.length > 0) {
      addLog(`\nFound ${approvals.length} approvals...`);
      for (const a of approvals) {
        const { error } = await supabase.from('approvals').upsert(a, { onConflict: 'content_type,content_id' }).select();
        addLog(`  Approval "${a.content_title}": ${error ? '❌ ' + error.message : '✅'}`);
      }
    } else {
      addLog('No approvals in localStorage');
    }

    // Challenges
    const challenges = stores['olm-challenges']?.state?.challenges || [];
    if (challenges.length > 0) {
      addLog(`\nFound ${challenges.length} challenges...`);
      for (const c of challenges) {
        const { error } = await supabase.from('challenges').upsert(c).select();
        addLog(`  Challenge "${c.title}": ${error ? '❌ ' + error.message : '✅'}`);
      }
    }

    // Training logs
    const trainingLogs = stores['olm-challenges']?.state?.logs || [];
    if (trainingLogs.length > 0) {
      addLog(`\nFound ${trainingLogs.length} training logs...`);
      for (const l of trainingLogs) {
        const { error } = await supabase.from('training_logs').upsert(l).select();
        addLog(`  Log: ${error ? '❌ ' + error.message : '✅'}`);
      }
    }

    addLog('\n✅ Migration complete! Refresh the app to see shared data.');
    setRunning(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      <h3 className="font-semibold text-sm">🔄 Migrate Local Data to Supabase</h3>
      <p className="text-xs text-gray-500">
        This moves any patterns, team setup, scenarios, and challenges from your browser's local storage into the shared database so everyone can see them.
      </p>
      <button
        onClick={handleMigrate}
        disabled={running}
        className="w-full bg-purple-500 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
      >
        {running ? '⏳ Migrating...' : '🔄 Migrate My Local Data to Shared Database'}
      </button>
      {log.length > 0 && (
        <pre className="bg-gray-50 rounded-lg p-3 text-xs max-h-64 overflow-auto">
          {log.join('\n')}
        </pre>
      )}
    </div>
  );
}
