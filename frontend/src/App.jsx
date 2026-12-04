import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import MapPage from '@/pages/Map';
import Login from '@/pages/Login';
import ResetPassword from '@/pages/ResetPassword';
import AuthCallback from '@/pages/AuthCallback';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';
import ConfirmPassword from '@/pages/ConfirmPassword';
import ConfirmEmail from '@/pages/ConfirmEmail';
import Messages from '@/pages/Messages';

function App() {
  return (
    <ThemeProvider>
      <Layout>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/magic-link" element={<AuthCallback />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/confirm-password" element={<ConfirmPassword />} />
            <Route path="/settings/confirm-email" element={<ConfirmEmail />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </Layout>
    </ThemeProvider>
  );
}

export default App;
