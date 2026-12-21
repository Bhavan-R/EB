import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  UserCircle2,
  Wrench,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../hooks/useAppHooks';

function navItemsForRole(role) {
  const base = [
    { label: 'Live GIS Map', to: '/map', icon: MapPin },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile', to: '/profile', icon: UserCircle2 },
  ];

  if (role === 'admin') {
    return [
      { label: 'Admin Console', to: '/admin', icon: ShieldCheck },
      { label: 'Operations Desk', to: '/official', icon: Wrench },
      { label: 'All Complaints', to: '/complaints', icon: History },
      { label: 'Submit Complaint', to: '/submit', icon: FilePlus2 },
      ...base,
    ];
  }

  if (role === 'official') {
    return [
      { label: 'Official Dashboard', to: '/official', icon: LayoutDashboard },
      { label: 'Division Complaints', to: '/complaints', icon: History },
      { label: 'Submit Complaint', to: '/submit', icon: FilePlus2 },
      ...base,
    ];
  }

  return [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Report Complaint', to: '/submit', icon: FilePlus2 },
    { label: 'My Complaints', to: '/complaints', icon: History },
    ...base,
  ];
}

export default function AppLayout({ children, title, subtitle, actions }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = navItemsForRole(user?.role || 'citizen');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen w-full bg-slatebg overflow-x-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-navy-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
          <BrandLogo dark />
          <button
            type="button"
            className="rounded-lg p-1.5 text-navy-300 hover:bg-navy-800 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-navy-200 hover:bg-navy-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-navy-800 p-4">
          <div className="mb-3 rounded-lg bg-navy-800/80 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
            <p className="mt-0.5 flex items-center justify-between text-xs text-navy-300">
              <span className="capitalize">{user?.role}</span>
              {user?.division?.code && (
                <span className="rounded bg-navy-700 px-1.5 py-0.5 font-mono text-[10px]">
                  {user.division.code}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-navy-700 px-3 py-2 text-sm font-medium text-navy-200 transition-colors hover:bg-navy-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-navy-800 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-navy-900 sm:text-xl">{title}</h1>
              {subtitle && <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>

        <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
