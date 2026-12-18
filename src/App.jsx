import React, { useState, useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AppProvider, useApp } from './context/AppContext';
import { authService } from './services';
import { disconnectSocket } from './services/socketClient';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import ServerWakeBanner from './components/ServerWakeBanner';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import RecyclingPage from './pages/RecyclingPage';
import ShareMarketplacePage from './pages/ShareMarketplacePage';
import LearnPage from './pages/LearnPage';
import ProfilePage from './pages/ProfilePage';
import MapPage from './pages/MapPage';
import MessagesPage from './pages/MessagesPage';

function AppContent() {
  const { page } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'home':      return <HomePage />;
      case 'recycling': return <RecyclingPage />;
      case 'map':       return <MapPage />;
      case 'share':     return <ShareMarketplacePage />;
      case 'messages':  return <MessagesPage />;
      case 'learn':     return <LearnPage />;
      case 'profile':   return <ProfilePage />;
      case 'food':      return <ShareMarketplacePage />;
      default:          return <HomePage />;
    }
  };

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onFocus={e => e.target.style.top = '0'}
        onBlur={e => e.target.style.top = '-100px'}
      >
        Skip to main content
      </a>

      <Navbar />

      <div className="page-content">
        {renderPage()}
      </div>

      <Footer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => authService.isAuthenticated());

  useEffect(() => {
    const onUnauthorized = () => {
      disconnectSocket();
      setIsAuthenticated(false);
    };
    window.addEventListener('gh-unauthorized', onUnauthorized);
    return () => window.removeEventListener('gh-unauthorized', onUnauthorized);
  }, []);

  return (
    <>
      <ServerWakeBanner />
      {!isAuthenticated ? (
        <LoginPage onLogin={() => setIsAuthenticated(true)} />
      ) : (
        <AppProvider>
          <AppContent />
        </AppProvider>
      )}
      <Analytics />
    </>
  );
}
