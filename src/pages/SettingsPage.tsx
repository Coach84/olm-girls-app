import { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { Key, Shield, Database, ExternalLink } from 'lucide-react';

export function SettingsPage() {
  const { user } = useAuthStore();
  const isCoach = user?.role === 'coach';

  const [geminiKey, setGeminiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const key = localStorage.getItem('gemini_api_key') || '';
    setGeminiKey(key);
  }, []);

  const handleSaveKey = () => {
    localStorage.setItem('gemini_api_key', geminiKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Settings</h2>

      {/* AI Configuration */}
      {isCoach && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
            <Key size={18} className="text-purple-500" />
            AI Configuration
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            To use AI drill generation, you need a Google Gemini API key. It's free:
          </p>
          <ol className="text-sm text-gray-600 space-y-2 mb-4 list-decimal list-inside">
            <li>
              Go to{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-olm-blue hover:underline inline-flex items-center gap-1"
              >
                aistudio.google.com/apikey <ExternalLink size={12} />
              </a>
            </li>
            <li>Sign in with your Google account</li>
            <li>Click "Create API Key"</li>
            <li>Copy the key and paste it below</li>
          </ol>

          <div className="flex gap-2">
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste your Gemini API key here"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm"
            />
            <button
              onClick={handleSaveKey}
              className="bg-purple-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-600 transition-colors text-sm"
            >
              {saved ? '✓ Saved' : 'Save'}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Your API key is stored locally on your device only. It is not sent to our servers.
          </p>
        </div>
      )}

      {/* Privacy & Data */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Shield size={18} className="text-green-500" />
          Privacy & Data Protection
        </h3>
        <div className="text-sm text-gray-600 space-y-3">
          <p>
            <strong>What we store:</strong> Your name, email, and any drills/feedback you create.
          </p>
          <p>
            <strong>Where it's stored:</strong> Supabase (hosted in the EU) with encryption
            at rest and in transit.
          </p>
          <p>
            <strong>Who can see it:</strong> Coaches can see all content. Players and parents
            can see published drills and sessions.
          </p>
          <p>
            <strong>Your rights:</strong> You can request to have all your data exported or
            deleted at any time. Contact a coach to arrange this.
          </p>
          <p>
            <strong>Children's data:</strong> This app complies with the ICO Children's Code.
            Player accounts for under-13s must be created by a parent or guardian.
          </p>
        </div>
      </div>

      {/* Account info */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Database size={18} className="text-blue-500" />
          Your Account
        </h3>
        <div className="text-sm text-gray-600 space-y-2">
          <p><strong>Name:</strong> {user?.name}</p>
          <p><strong>Role:</strong> {user?.role}</p>
          <p><strong>Member since:</strong> {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}</p>
        </div>
      </div>
    </div>
  );
}
