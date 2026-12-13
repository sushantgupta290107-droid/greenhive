import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { authService } from './services';
import { disconnectSocket } from './services/socketClient';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import ServerWakeBanner from './components/ServerWakeBanner';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const RecyclingPage = lazy(() => import('./pages/RecyclingPage'));
const MapPage = lazy(() => import('./pages/MapPage'));
const ShareMarketplacePage = lazy(() => import('./pages/ShareMarketplacePage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const LearnPage = lazy(() => import('./pages/LearnPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

function PageLoader() {
  return (
    <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted, #666)' }} role="status">
      Loading page…
    </div>
  );
}

function NotFoundPage({ onGoHome }) {
  return (
    <main id="main-content" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
      <h1>404 — Page Not Found</h1>
      <p style={{ margin: '1rem 0 1.5rem', color: 'var(--text-muted, #666)' }}>
        The page you requested does not exist in Green Hive.
      </p>
      <button type="button" className="btn btn-primary" onClick={onGoHome}>
        Back to Home
      </button>
    </main>
  );
}

function AppContent() {
  const { page, subRoute, navigate } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'home':      return <HomePage />;
      case 'recycling': return <RecyclingPage />;
      case 'map':       return <MapPage />;
      case 'share':     return <ShareMarketplacePage />;
      case 'messages':  return <MessagesPage />;
      case 'learn':     return <LearnPage />;
      case 'profile':   return <ProfilePage initialTab={subRoute} />;
      case 'food':      return <ShareMarketplacePage />;
      default:          return <NotFoundPage onGoHome={() => navigate('home')} />;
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
        <Suspense fallback={<PageLoader />}>
          {renderPage()}
        </Suspense>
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
        <Suspense fallback={<PageLoader />}>
          <LoginPage onLogin={() => setIsAuthenticated(true)} />
        </Suspense>
      ) : (
        <AppProvider>
          <AppContent />
        </AppProvider>
      )}
    </>
  );
}
