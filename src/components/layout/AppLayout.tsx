import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import {
  Home,
  Dumbbell,
  Target,
  Users,
  LogOut,
  Menu,
  X,
  ClipboardList,
  Sparkles,
  TrendingUp,
  Trophy,
  Shield,
  Settings,
} from 'lucide-react';

interface AppLayoutProps { children: React.ReactNode; }

export function AppLayout({ children }: AppLayoutProps) {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const isCoach = user?.role === 'coach';

  const handleSignOut = async () => { await signOut(); navigate('/login'); };

  const mainNav = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/drills', icon: Dumbbell, label: 'Drills' },
    { to: '/patterns', icon: Target, label: 'Patterns' },
    { to: '/team', icon: Users, label: 'Team' },
    { to: '#menu', icon: Menu, label: 'More', isMenu: true },
  ];

  const menuItems = [
    { to: '/sessions', icon: ClipboardList, label: 'Sessions' },
    { to: '/drills/generate', icon: Sparkles, label: 'AI Generate' },
    { to: '/training', icon: TrendingUp, label: 'Outside Training' },
    { to: '/games', icon: Trophy, label: 'Game Day' },
    ...(isCoach ? [{ to: '/admin', icon: Shield, label: 'Admin' }] : []),
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Top header */}
      <header className="bg-olm-navy text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚽</span>
          <div>
            <h1 className="text-lg font-bold leading-tight">OLM Girls</h1>
            <p className="text-xs text-blue-200 opacity-80">U14s Training Hub</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-blue-200">
            {user?.name}
            <span className="ml-1 text-xs bg-blue-500/30 px-2 py-0.5 rounded-full">{user?.role}</span>
          </span>
          <button onClick={handleSignOut} className="p-2 hover:bg-white/10 rounded-lg" title="Sign out"><LogOut size={18} /></button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-4 py-6">{children}</main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="flex justify-around items-center max-w-lg mx-auto">
          {mainNav.map(({ to, icon: Icon, label, isMenu }) => (
            isMenu ? (
              <button
                key="menu"
                onClick={() => setShowMenu(true)}
                className="flex flex-col items-center py-2 px-3 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                <Menu size={20} />
                <span className="mt-1">More</span>
              </button>
            ) : (
              <NavLink key={to} to={to} end={to === '/'}
                className={({ isActive }) => `flex flex-col items-center py-2 px-3 text-xs transition-colors ${isActive ? 'text-olm-blue font-semibold' : 'text-gray-400 hover:text-gray-600'}`}>
                <Icon size={20} />
                <span className="mt-1">{label}</span>
              </NavLink>
            )
          ))}
        </div>
      </nav>

      {/* More menu overlay */}
      {showMenu && (
        <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setShowMenu(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">More</h3>
              <button onClick={() => setShowMenu(false)} className="text-gray-400"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {menuItems.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} onClick={() => setShowMenu(false)}
                  className={({ isActive }) => `flex flex-col items-center gap-1.5 p-3 rounded-xl transition-colors ${isActive ? 'bg-blue-50 text-olm-blue' : 'hover:bg-gray-50 text-gray-600'}`}>
                  <Icon size={22} />
                  <span className="text-xs font-medium">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
