import { Link, useLocation } from 'react-router-dom';
import { Activity, Beaker, Zap, Scissors, Target, BarChart2 } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo / Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-indigo-600 p-2 rounded-lg group-hover:bg-indigo-700 transition-colors">
                <BarChart2 className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl text-slate-900 tracking-tight">SMOTE</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="flex items-center space-x-1 sm:space-x-4">
            <Link
              to="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isActive('/')
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <Activity className="h-4 w-4" />
              <span className="hidden sm:inline">Main Dashboard</span>
            </Link>

            <Link
              to="/adasyn"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isActive('/adasyn')
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <Zap className="h-4 w-4" />
              <span className="hidden sm:inline">ADASYN Simulator</span>
            </Link>

            <Link
              to="/borderline"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isActive('/borderline')
                ? 'bg-violet-50 text-violet-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <Beaker className="h-4 w-4" />
              <span className="hidden sm:inline">Borderline Simulator</span>
            </Link>

            <Link
              to="/tomek"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isActive('/tomek')
                ? 'bg-rose-50 text-rose-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <Scissors className="h-4 w-4" />
              <span className="hidden sm:inline">Tomek Simulator</span>
            </Link>

            <Link
              to="/categorical"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isActive('/categorical')
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <Target className="h-4 w-4" />
              <span className="hidden sm:inline">Categorical SMOTE</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
