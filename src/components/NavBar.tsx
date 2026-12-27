import { History, ListChecks, LogIn, LogOut, Megaphone, Settings, ShieldAlert, ShieldCheck, UsersRound, type LucideIcon } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-amber-50 hover:text-foreground after:absolute after:inset-x-2.5 after:-bottom-[0.6rem] after:h-0.5 after:rounded-full after:bg-amber-400 after:transition-opacity ${isActive ? 'text-foreground after:opacity-100' : 'text-muted-foreground after:opacity-0'}`;

const links: [string, string, LucideIcon][] = [
  ['/', 'Ads', Megaphone],
  ['/moderation', 'Moderation', ShieldAlert],
  ['/audit-log', 'Audit log', History],
  ['/metadata', 'Metadata', ListChecks],
  ['/admins', 'Admins', UsersRound],
  ['/config', 'Config', Settings]
];

export default function NavBar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-amber-400 text-slate-900 shadow-sm shadow-amber-200">
            <ShieldCheck className="size-4.5" aria-hidden="true" />
          </span>
          Extra Income Dashboard
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          {!user ? (
            <NavLink to="/login" className={navLinkClass}>
              <LogIn className="size-4" aria-hidden="true" />
              Login
            </NavLink>
          ) : (
            <>
              {links.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} end className={navLinkClass} title={label}>
                  <Icon className="size-4" aria-hidden="true" />
                  {/* Label stays readable by screen readers on phones. */}
                  <span className="sr-only sm:not-sr-only">{label}</span>
                </NavLink>
              ))}
              <Button size="sm" variant="outline" type="button" onClick={logout} title="Logout">
                <LogOut aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Logout</span>
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
