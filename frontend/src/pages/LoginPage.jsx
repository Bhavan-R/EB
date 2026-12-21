import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, useToast } from '../hooks/useAppHooks';
import { getApiErrorMessage, roleHomePath } from '../utils/formatters';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      showToast(`Welcome back, ${user.full_name}`, 'success');
      const from = location.state?.from?.pathname;
      navigate(from || roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-slatebg lg:flex-row">
      {/* Left branding panel */}
      <div className="hidden w-full flex-col justify-between bg-navy-950 p-12 text-white lg:flex lg:w-[46%]">
        <BrandLogo dark />
        <div>
          <h1 className="font-display text-3xl font-extrabold leading-tight">
            Unified Consumer Grievance Intelligence Portal
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-navy-200">
            Secure, role-based access for citizens, electricity division officials, and system
            administrators. Protected by JWT authentication and strict backend authorization.
          </p>
        </div>
        <div className="rounded-xl border border-navy-800 bg-navy-900/70 p-5 text-xs text-navy-200">
          <p className="font-semibold uppercase tracking-wider text-electric-300">
            Development-Only Seed Accounts
          </p>
          <p className="mt-1 text-navy-300">
            Available only after running <code className="font-mono text-white">python database/seed.py</code>:
          </p>
          <ul className="mt-2.5 space-y-1 font-mono text-[11px]">
            <li>Citizen: citizen@bidyutvaani.demo</li>
            <li>Official: official.bbsr@bidyutvaani.demo</li>
            <li>Admin: admin@bidyutvaani.demo</li>
          </ul>
          <p className="mt-2 text-[11px] text-navy-400">
            Default dev password is documented in README.md.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>
          <div className="surface-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-navy-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-600">
              Access your BidyutVaani dashboard and grievance tools.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="form-label">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="form-label">Password</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New electricity consumer?{' '}
              <Link to="/register" className="font-semibold text-electric-600 hover:underline">
                Create an account
              </Link>
            </p>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500">
            <Link to="/" className="hover:underline">← Back to BidyutVaani Home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
