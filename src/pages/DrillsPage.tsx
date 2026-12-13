import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDrillStore } from '../stores/drillStore';
import { useAuthStore } from '../stores/authStore';
import { DRILL_CATEGORY_LABELS, type DrillCategory } from '../types';
import { Plus, Sparkles, Search, Clock, Users, Tag } from 'lucide-react';
import { ContentLifecycleRow } from '../components/common/ContentLifecycleRow';

export function DrillsPage() {
  const { drills, loading, fetchDrills } = useDrillStore();
  const { user } = useAuthStore();
  const isCoach = user?.role === 'coach';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DrillCategory | 'all'>('all');

  useEffect(() => {
    fetchDrills();
  }, [fetchDrills]);

  const filtered = drills.filter((d) => {
    const matchesSearch =
      !search ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.description.toLowerCase().includes(search.toLowerCase()) ||
      d.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || d.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Drill Library</h2>
          <p className="text-gray-500 text-sm">{drills.length} drills available</p>
        </div>
        {isCoach && (
          <div className="flex gap-2">
            <Link
              to="/drills/generate"
              className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-lg transition-shadow"
            >
              <Sparkles size={16} />
              AI
            </Link>
            <Link
              to="/drills/new"
              className="flex items-center gap-2 bg-olm-blue text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-lg transition-shadow"
            >
              <Plus size={16} />
              New
            </Link>
          </div>
        )}
      </div>

      {/* Search and filter */}
      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search drills..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-olm-blue focus:border-olm-blue outline-none"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              categoryFilter === 'all'
                ? 'bg-olm-blue text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          {Object.entries(DRILL_CATEGORY_LABELS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setCategoryFilter(key as DrillCategory)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                categoryFilter === key
                  ? 'bg-olm-blue text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Drill list */}
      {loading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-olm-blue border-t-transparent rounded-full spinner mx-auto" />
          <p className="mt-3 text-gray-500">Loading drills...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Sparkles size={48} className="text-gray-300 mx-auto" />
          <p className="mt-3 text-gray-500 font-medium">No drills yet</p>
          <p className="text-gray-400 text-sm mt-1">
            {isCoach
              ? 'Create your first drill or generate one with AI!'
              : 'Drills will appear here once coaches create them.'}
          </p>
          {isCoach && (
            <div className="flex gap-3 justify-center mt-4">
              <Link
                to="/drills/generate"
                className="bg-gradient-to-r from-purple-500 to-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold"
              >
                ✨ Generate with AI
              </Link>
              <Link
                to="/drills/new"
                className="bg-olm-blue text-white px-4 py-2 rounded-lg text-sm font-semibold"
              >
                + Create manually
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((drill) => (
            <Link
              key={drill.id}
              to={`/drills/${drill.id}`}
              className="block bg-white p-4 rounded-xl border border-gray-200 hover:border-olm-blue hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{drill.title}</h3>
                    {drill.ai_generated && (
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                        ✨ AI
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                    {drill.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {drill.duration_minutes} min
                    </span>
                    <span className="flex items-center gap-1">
                      <Users size={12} />
                      {drill.min_players}-{drill.max_players} players
                    </span>
                    <span className="flex items-center gap-1">
                      <Tag size={12} />
                      {DRILL_CATEGORY_LABELS[drill.category]}
                    </span>
                  </div>
                </div>
              </div>
              {drill.tags.length > 0 && (
                <div className="flex gap-1 mt-2 flex-wrap">
                  {drill.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <ContentLifecycleRow
                contentType="drill"
                contentId={drill.id}
                contentTitle={drill.title}
                editLink={`/drills/${drill.id}/edit`}
                voteMode="simple"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
