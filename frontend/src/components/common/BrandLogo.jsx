import { Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ dark = false, to = '/' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric-600 text-white shadow-sm">
        <Zap className="h-5 w-5 fill-current" />
      </div>
      <div className="leading-tight">
        <span className={`block font-display text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
          Bidyut<span className={dark ? 'text-electric-400' : 'text-electric-600'}>Vaani</span>
        </span>
        <span className={`block text-[10px] font-medium uppercase tracking-widest ${dark ? 'text-navy-300' : 'text-slate-500'}`}>
          Grievance Intelligence
        </span>
      </div>
    </Link>
  );
}
