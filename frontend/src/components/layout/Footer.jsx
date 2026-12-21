import BrandLogo from '../common/BrandLogo';
import { Link } from 'react-router-dom';
import { PhoneCall, ShieldAlert } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-navy-200">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo dark />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-navy-300">
              BidyutVaani is an AI-assisted electricity consumer grievance intelligence platform
              connecting citizens and distribution divisions through multilingual intake, fault
              triage, GIS duplicate clustering, and emergency safety prioritization.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-900/60 bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>For live wires or immediate danger, keep clear and dial 1912 / emergency services.</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-navy-300">
              <li><a href="/#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><a href="/#features" className="hover:text-white">Core Features</a></li>
              <li><Link to="/map" className="hover:text-white">Live GIS Map</Link></li>
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Citizen Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Emergency &amp; Support</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-navy-300">
              <li className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-electric-400" />
                <span>Helpline: 1912 (Utility Standard)</span>
              </li>
              <li>Languages: Odia, English &amp; supported languages</li>
              <li>Status: Submitted → Under Review → Assigned → In Progress → Resolved → Closed</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-navy-800 pt-6 text-xs text-navy-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} BidyutVaani Platform. Demonstration build using clearly labeled sample records.</p>
          <p>Powered by FastAPI, PostgreSQL/PostGIS, React, Leaflet &amp; Google Gemini API.</p>
        </div>
      </div>
    </footer>
  );
}
