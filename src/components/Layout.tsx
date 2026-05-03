import { Link, useLocation } from 'react-router-dom';
import { useOKR } from '../context/OKRContext';
import {
  BarChart3,
  FileUp,
  ClipboardCheck,
  TrendingUp,
  Download,
  RotateCcw,
  Settings,
  Search,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Upload', icon: FileUp },
  { path: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { path: '/manage', label: 'Manage', icon: Settings },
  { path: '/scoring', label: 'Scoring', icon: ClipboardCheck },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/maturity', label: 'Maturity', icon: TrendingUp },
  { path: '/export', label: 'Export', icon: Download },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { data, customerName, resetData } = useOKR();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[#30363d] bg-[#161b22] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg
            height="32"
            viewBox="0 0 16 16"
            width="32"
            className="fill-white"
          >
            <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
          </svg>
          <h1 className="text-lg font-semibold text-white">
            GitHub Maturity Tracker
          </h1>
          {customerName && (
            <span className="text-sm text-[#8b949e] ml-2">
              — {customerName}
            </span>
          )}
        </div>
        {data && (
          <button
            onClick={resetData}
            className="flex items-center gap-1.5 text-sm text-[#8b949e] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        )}
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <nav className="w-56 border-r border-[#30363d] bg-[#161b22] p-4 flex flex-col gap-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            const isDisabled = path !== '/' && !data;
            return (
              <Link
                key={path}
                to={isDisabled ? '#' : path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors no-underline ${
                  isActive
                    ? 'bg-[#0d1117] text-white font-medium'
                    : isDisabled
                    ? 'text-[#484f58] cursor-not-allowed'
                    : 'text-[#8b949e] hover:text-white hover:bg-[#0d1117]'
                }`}
                onClick={(e) => isDisabled && e.preventDefault()}
              >
                <Icon size={16} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Main */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
