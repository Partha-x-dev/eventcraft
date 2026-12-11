import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { AuthPages } from './pages/AuthPages.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { EventManagePage } from './pages/EventManagePage.tsx';
import { EventWizardPage } from './pages/EventWizardPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PublicEventPage } from './pages/PublicEventPage.tsx';
import type { Organization } from './types.ts';

export default function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [token, setToken] = useState<string | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname || '/');
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function navigate(nextPath: string) {
    if (nextPath !== path) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
      window.scrollTo({ top: 0 });
    }
  }

  function handleAuthSuccess(newToken: string, loggedInOrg: Organization) {
    setToken(newToken);
    setOrg(loggedInOrg);
    navigate('/dashboard');
  }

  function handleLogout() {
    setToken(null);
    setOrg(null);
    navigate('/');
  }

  function renderRoute() {
    if (path === '/' || path === '') {
      return <HomePage org={org} onNavigate={navigate} />;
    }

    if (path === '/login') {
      return (
        <AuthPages
          mode="login"
          onAuthSuccess={handleAuthSuccess}
          onNavigate={navigate}
        />
      );
    }

    if (path === '/signup') {
      return (
        <AuthPages
          mode="signup"
          onAuthSuccess={handleAuthSuccess}
          onNavigate={navigate}
        />
      );
    }

    const publicMatch = /^\/event\/([^/]+)$/.exec(path);
    if (publicMatch) {
      return <PublicEventPage slug={decodeURIComponent(publicMatch[1])} onNavigate={navigate} />;
    }

    // Protected organization routes
    if (!token || !org) {
      return (
        <AuthPages
          mode="login"
          onAuthSuccess={handleAuthSuccess}
          onNavigate={navigate}
        />
      );
    }

    if (path === '/dashboard') {
      return <DashboardPage token={token} org={org} onNavigate={navigate} />;
    }

    if (path === '/events/new') {
      return <EventWizardPage token={token} org={org} onNavigate={navigate} />;
    }

    const editMatch = /^\/events\/([^/]+)\/edit$/.exec(path);
    if (editMatch) {
      return (
        <EventWizardPage
          token={token}
          org={org}
          eventId={decodeURIComponent(editMatch[1])}
          onNavigate={navigate}
        />
      );
    }

    const manageMatch = /^\/events\/([^/]+)\/manage$/.exec(path);
    if (manageMatch) {
      return (
        <EventManagePage
          token={token}
          eventId={decodeURIComponent(manageMatch[1])}
          onNavigate={navigate}
        />
      );
    }

    return <HomePage org={org} onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        org={org}
        currentPath={path}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
      <main className="flex-1">{renderRoute()}</main>
      <footer className="border-t border-slate-200 bg-white py-6 px-4 text-center text-xs text-slate-500 no-print">
        EventCraft · Event Management & Free Registration Platform
      </footer>
    </div>
  );
}
