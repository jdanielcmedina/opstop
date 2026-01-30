import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import { Loader2 } from 'lucide-react';
import Home from './pages/Home';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import AuthCallback from './pages/AuthCallback';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import ConfirmPassword from './pages/ConfirmPassword';
import ConfirmEmail from './pages/ConfirmEmail';
import Messages from './pages/Messages';
import Moderation from './pages/Moderation';
import PostView from './pages/PostView';

// Loading component for route transitions
const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <Loader2 className="h-8 w-8 text-primary animate-spin" />
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <Layout>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/settings/confirm-password" element={<ConfirmPassword />} />
              <Route path="/settings/confirm-email" element={<ConfirmEmail />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/moderation" element={<Moderation />} />
              <Route path="/post/:postId" element={<PostView />} />
            </Routes>
          </Suspense>
        </Router>
      </Layout>
    </ThemeProvider>
  );
}

export default App;
