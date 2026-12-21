import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted ${isActive ? 'bg-muted text-foreground' : 'text-muted-foreground'}`;

const links: [string, string][] = [
  ['/', 'Ads'],
  ['/moderation', 'Moderation'],
  ['/audit-log', 'Audit log'],
  ['/admins', 'Admins'],
  ['/config', 'Config']
];

export default function NavBar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight">Extra Income Dashboard</Link>
        <div className="flex flex-wrap items-center gap-1">
          {!user ? (
            <NavLink to="/login" className={navLinkClass}>Login</NavLink>
          ) : (
            <>
              {links.map(([to, label]) => (
                <NavLink key={to} to={to} end className={navLinkClass}>{label}</NavLink>
              ))}
              <Button size="sm" variant="outline" type="button" onClick={logout}>
                Logout
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
