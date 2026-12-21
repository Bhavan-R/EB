import { Link } from 'react-router-dom';
import { ArrowLeft, ZapOff } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slatebg px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-navy-100 text-navy-700">
        <ZapOff className="h-7 w-7" />
      </div>
      <h1 className="font-display text-4xl font-extrabold text-navy-900">404</h1>
      <p className="mt-2 text-lg font-semibold text-navy-800">Page not found</p>
      <p className="mt-1 max-w-md text-sm text-slate-600">
        The page you requested does not exist or may have been moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" />
        Return Home
      </Link>
    </div>
  );
}
