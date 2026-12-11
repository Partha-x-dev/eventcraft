import type { Organization } from '../types.ts';

interface NavbarProps {
  org: Organization | null;
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function Navbar({ org, currentPath, onNavigate, onLogout }: NavbarProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          EventCraft
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              currentPath === '/' ? 'text-slate-900 underline underline-offset-4' : 'hover:text-slate-900'
            }`}
          >
            Explore Events
          </button>

          {org ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  currentPath === '/dashboard'
                    ? 'text-slate-900 underline underline-offset-4'
                    : 'hover:text-slate-900'
                }`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/events/new')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  currentPath === '/events/new'
                    ? 'text-slate-900 underline underline-offset-4'
                    : 'hover:text-slate-900'
                }`}
              >
                New Event
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/event/techfest-2027')}
                className="whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Sample Event
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  currentPath === '/login' ? 'text-slate-900 underline underline-offset-4' : 'hover:text-slate-900'
                }`}
              >
                Organizer Login
              </button>
            </>
          )}
        </nav>

        <div className="shrink-0">
          {org ? (
            <button
              type="button"
              onClick={() => onNavigate('/events/new')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Event
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
