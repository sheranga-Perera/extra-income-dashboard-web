import type { ReactNode } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import NavBar from './components/NavBar';
import Login from './pages/Login';
import AdsAdmin from './pages/AdsAdmin';
import AdminUsers from './pages/AdminUsers';
import DashboardConfig from './pages/DashboardConfig';
import Moderation from './pages/Moderation';
import AuditLog from './pages/AuditLog';
import Metadata from './pages/Metadata';

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-border/60 px-4 py-6 text-center text-sm text-muted-foreground">
        Extra Income Dashboard
      </footer>
    </div>
  );
}

const pages: [string, ReactNode][] = [
  ['/', <AdsAdmin />],
  ['/login', <Login />],
  ['/admins', <AdminUsers />],
  ['/config', <DashboardConfig />],
  ['/moderation', <Moderation />],
  ['/audit-log', <AuditLog />],
  ['/metadata', <Metadata />]
];

const router = createBrowserRouter(pages.map(([path, page]) => ({ path, element: <Shell>{page}</Shell> })));

export default function App() {
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
