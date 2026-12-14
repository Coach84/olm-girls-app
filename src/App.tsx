import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { DrillsPage } from './pages/DrillsPage';
import { DrillDetailPage } from './pages/DrillDetailPage';
import { CreateDrillPage } from './pages/CreateDrillPage';
import { EditDrillPage } from './pages/EditDrillPage';
import { SessionsPage } from './pages/SessionsPage';
import { CreateSessionPage } from './pages/CreateSessionPage';
import { EditSessionPage } from './pages/EditSessionPage';
import { GenerateDrillPage } from './pages/GenerateDrillPage';
import { TeamPage } from './pages/TeamPage';
import { PatternsPage } from './pages/PatternsPage';
import { CreatePatternPage } from './pages/CreatePatternPage';
import { OutsideTrainingPage } from './pages/OutsideTrainingPage';
import { GameDayPage } from './pages/GameDayPage';
import { AdminPage } from './pages/AdminPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-olm-blue border-t-transparent rounded-full spinner mx-auto" />
          <p className="mt-3 text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { checkSession } = useAuthStore();
  useEffect(() => { checkSession(); }, [checkSession]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={
          <ProtectedRoute>
            <AppLayout>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/drills" element={<DrillsPage />} />
                <Route path="/drills/new" element={<CreateDrillPage />} />
                <Route path="/drills/generate" element={<GenerateDrillPage />} />
                <Route path="/drills/:id" element={<DrillDetailPage />} />
                <Route path="/drills/:id/edit" element={<EditDrillPage />} />
                <Route path="/sessions" element={<SessionsPage />} />
                <Route path="/sessions/new" element={<CreateSessionPage />} />
                <Route path="/sessions/:id/edit" element={<EditSessionPage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/patterns" element={<PatternsPage />} />
                <Route path="/patterns/new" element={<CreatePatternPage />} />
                <Route path="/patterns/:id/edit" element={<CreatePatternPage />} />
                <Route path="/training" element={<OutsideTrainingPage />} />
                <Route path="/games" element={<GameDayPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </AppLayout>
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}
