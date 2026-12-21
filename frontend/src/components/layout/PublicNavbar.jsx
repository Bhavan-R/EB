import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../hooks/useAppHooks';
import { roleHomePath } from '../../utils/formatters';

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  const links = [
    { label: 'Home', href: '/#home' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Features', href: '/#features' },
    { label: 'About', href: '/#about' },
    { label: 'Contact', href: '/#contact' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="text-sm font-medium text-navy-700 transition-colors hover:text-electric-600"
            >
              {l.label}
            </a>
          ))}
          <Link to="/map" className="text-sm font-medium text-navy-700 transition-colors hover:text-electric-600">
            Live Map
          </Link>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <Link to={roleHomePath(user.role)} className="btn-primary py-2">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-secondary py-2">
                Login
              </Link>
              <Link to="/register" className="btn-primary py-2">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg border border-slate-200 p-2 text-navy-800 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-navy-800 hover:bg-slate-50"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/map"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-navy-800 hover:bg-slate-50"
            >
              Live Map
            </Link>
            <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
              {isAuthenticated ? (
                <Link to={roleHomePath(user.role)} onClick={() => setOpen(false)} className="btn-primary w-full">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary flex-1">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="btn-primary flex-1">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
