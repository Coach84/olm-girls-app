import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import type { UserRole } from '../types';

export function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('player');
  const [consentChecked, setConsentChecked] = useState(false);
  const { signUp, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) return;
    await signUp(email, password, name, role);
    // After signup, they need approval
    navigate('/login');
  };

  const roleDescriptions: Record<UserRole, string> = {
    coach: '🏋️ Create drills, sessions, patterns. Full admin access.',
    player: '⚽ View drills & sessions, give feedback, log training.',
    parent: '👨‍👩‍👧 View training plans, give feedback on behalf of your child.',
  };

  return (
    <div className="min-h-screen bg-olm-navy flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <span className="text-5xl">⚽</span>
          <h1 className="text-2xl font-bold text-olm-navy mt-3">Join OLM Girls</h1>
          <p className="text-gray-500 mt-1">Create your account</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
            <button onClick={clearError} className="float-right font-bold">&times;</button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue focus:border-olm-blue outline-none"
              placeholder="e.g., Mark"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue focus:border-olm-blue outline-none"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue focus:border-olm-blue outline-none"
              placeholder="Min 6 characters"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">I am a...</label>
            <div className="space-y-2">
              {(['coach', 'player', 'parent'] as UserRole[]).map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    role === r
                      ? 'border-olm-blue bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    checked={role === r}
                    onChange={() => setRole(r)}
                    className="text-olm-blue"
                  />
                  <div>
                    <span className="font-medium capitalize">{r}</span>
                    <p className="text-xs text-gray-500">{roleDescriptions[r]}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* GDPR / Parental consent */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-sm text-olm-navy mb-2">
              📋 Data Protection Notice
            </h3>
            <p className="text-xs text-gray-600 mb-3">
              This app stores your name and email to manage team training. Your data is
              stored securely and never shared outside the team. You can request to have
              your data deleted at any time by contacting a coach.
            </p>
            {role === 'player' && (
              <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded mb-3">
                ⚠️ <strong>Players under 13:</strong> A parent or guardian must create this
                account on your behalf and give consent below.
              </p>
            )}
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1"
                required
              />
              <span className="text-xs text-gray-700">
                {role === 'player'
                  ? 'I confirm that I (or my parent/guardian) consent to OLM Girls storing my name and email for team management purposes.'
                  : 'I consent to OLM Girls storing my name and email for team management purposes.'}
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !consentChecked}
            className="w-full bg-olm-blue text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Register'}
          </button>

          <p className="text-center text-xs text-gray-400">
            Your account needs to be approved by a coach before you can sign in.
          </p>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-olm-blue font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
