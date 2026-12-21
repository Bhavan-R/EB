import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, useToast } from '../hooks/useAppHooks';
import { ODISHA_DISTRICTS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    consumer_number: '',
    district: 'Khordha',
    password: '',
    confirm_password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        consumer_number: form.consumer_number.trim() || undefined,
        district: form.district,
        password: form.password,
      });
      showToast('Citizen account created successfully!', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-slatebg px-4 py-10 sm:px-6">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        <div className="surface-card p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-navy-900">Citizen Registration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create an account to submit, track, and receive updates on electricity grievances.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={update('full_name')}
                  placeholder="Enter your full name"
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={update('email')}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="e.g., 9876543210"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">District</label>
                <select value={form.district} onChange={update('district')} className="input-field">
                  {ODISHA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Consumer Account Number (optional)</label>
                <input
                  type="text"
                  value={form.consumer_number}
                  onChange={update('consumer_number')}
                  placeholder="Electricity bill consumer / CA number"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Min. 8 characters"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Confirm Password *</label>
                <input
                  type="password"
                  required
                  value={form.confirm_password}
                  onChange={update('confirm_password')}
                  placeholder="Repeat password"
                  className="input-field"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <span>{submitting ? 'Creating account…' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-electric-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
