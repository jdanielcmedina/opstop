import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import MapPage from '@/pages/Map';
import Login from '@/pages/Login';
import AuthCallback from '@/pages/AuthCallback';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';
import Messages from '@/pages/Messages';
import Subscription from '@/pages/Subscription';
import Support from '@/pages/Support';
import Admin from '@/pages/Admin';
import { PREMIUM_ENABLED } from '@/config/features';

/** If PWA opens `/` with ?handoff= or ?token=, route into AuthCallback. */
function HomeOrHandoff() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (params.get('handoff') || params.get('token')) {
    return <Navigate to={`/auth/magic-link${location.search}`} replace />;
  }
  return <Home />;
}

function App() {
  return (
    <ThemeProvider>
      <Layout>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<HomeOrHandoff />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/magic-link" element={<AuthCallback />} />
            <Route path="/auth/complete" element={<AuthCallback />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/messages" element={<Messages />} />
            <Route
              path="/subscription"
              element={PREMIUM_ENABLED ? <Subscription /> : <Navigate to="/" replace />}
            />
            <Route path="/support" element={<Support />} />
            <Route path="/contacto" element={<Navigate to="/support" replace />} />
            <Route path="/contactos" element={<Navigate to="/support" replace />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/moderation" element={<Navigate to="/admin" replace />} />
            <Route
              path="/premium"
              element={<Navigate to={PREMIUM_ENABLED ? '/subscription' : '/'} replace />}
            />
            {/* Legacy password routes → login */}
            <Route path="/reset-password" element={<Navigate to="/login" replace />} />
            <Route path="/settings/confirm-password" element={<Navigate to="/settings" replace />} />
            <Route path="/settings/confirm-email" element={<Navigate to="/settings" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </Layout>
    </ThemeProvider>
  );
}

export default App;
