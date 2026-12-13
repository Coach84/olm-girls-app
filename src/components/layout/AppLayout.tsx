import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import {
  Home,
  Dumbbell,
  ClipboardList,
  Target,
  Users,
  LogOut,
  Menu,
  X,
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

  // 6 main tabs shown in bottom bar
  const mainNav = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/sessions', icon: ClipboardList, label: 'Sessions' },
    { to: '/drills', icon: Dumbbell, label: 'Drills' },
    { to: '/patterns', icon: Target, label: 'Tactics' },
    { to: '/team', icon: Users, label: 'Team' },
    { to: '#menu', icon: Menu, label: 'More', isMenu: true },
  ];

  const menuItems = [
    { to: '/drills/generate', icon: Sparkles, label: 'AI Generate' },
    { to: '/games', icon: Trophy, label: 'Game Day' },
    { to: '/training', icon: TrendingUp, label: 'Training Challenges' },
    ...(isCoach ? [{ to: '/admin', icon: Shield, label: 'Admin' }] : []),
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Top header */}
      <header className="bg-olm-navy text-white px-4 py-2.5 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-2">
          <span className="text-xl">⚽</span>
          <div>
            <h1 className="text-base font-bold leading-tight">OLM Girls</h1>
            <p className="text-xs text-blue-200 opacity-80">U14s</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-blue-200">
            {user?.name}
            <span className="ml-1 text-xs bg-blue-500/30 px-1.5 py-0.5 rounded-full">{user?.role}</span>
          </span>
          <button onClick={handleSignOut} className="p-1.5 hover:bg-white/10 rounded-lg" title="Sign out"><LogOut size={16} /></button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4">{children}</main>

      {/* Bottom navigation — 6 tabs */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="flex justify-around items-center max-w-lg mx-auto">
          {mainNav.map(({ to, icon: Icon, label, isMenu }) => (
            isMenu ? (
              <button key="menu" onClick={() => setShowMenu(true)}
                className="flex flex-col items-center py-1.5 px-1 text-[10px] text-gray-400 hover:text-gray-600">
                <Icon size={18} /><span className="mt-0.5">{label}</span>
              </button>
            ) : (
              <NavLink key={to} to={to} end={to === '/'}
                className={({ isActive }) => `flex flex-col items-center py-1.5 px-1 text-[10px] transition-colors ${isActive ? 'text-olm-blue font-semibold' : 'text-gray-400'}`}>
                <Icon size={18} /><span className="mt-0.5">{label}</span>
              </NavLink>
            )
          ))}
        </div>
      </nav>

      {/* More menu */}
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
                  <Icon size={22} /><span className="text-xs font-medium">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
