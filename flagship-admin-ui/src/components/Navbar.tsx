import React, { useState, useRef, useEffect } from 'react';
import {
  Flag,
  GitPullRequest,
  BarChart3,
  ShieldAlert,
  Layers,
  LogOut,
  Sparkles,
  Globe,
  ChevronDown,
  Shield,
  User as UserIcon,
  Check,
} from 'lucide-react';
import { isDemoMode, api } from '../api/client';
import { Project, User } from '../types';

interface NavbarProps {
  user: User | null;
  projects: Project[];
  currentProject: Project | null;
  onSelectProject: (p: Project) => void;
  currentEnv: string;
  onSelectEnv: (env: string) => void;
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  onSwitchUser?: (user: User) => void;
  pendingCrCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  projects,
  currentProject,
  onSelectProject,
  currentEnv,
  onSelectEnv,
  currentPage,
  onNavigate,
  onLogout,
  onSwitchUser,
  pendingCrCount,
}) => {
  const envs = ['development', 'staging', 'production'];
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  // Demo user quick-switch options
  const demoUsers = [
    { email: 'admin@flagship.io', pass: 'admin123', label: 'Admin', role: 'Full Admin & Approver' },
    { email: 'approver@flagship.io', pass: 'approver123', label: 'Approver', role: 'Second-Person Approver' },
    { email: 'editor@flagship.io', pass: 'editor123', label: 'Editor', role: 'Flag Author' },
    { email: 'viewer@flagship.io', pass: 'viewer123', label: 'Viewer', role: 'Read-Only' },
  ];

  const handleQuickSwitch = async (roleEmail: string, rolePass: string) => {
    try {
      const data = await api.login(roleEmail, rolePass);
      if (onSwitchUser) {
        onSwitchUser(data.user);
      }
      setShowUserMenu(false);
    } catch (e) {
      console.error('Failed to switch user:', e);
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 w-full shadow-lg shadow-black/20">
      {/* Tier 1: Main Platform Header (Brand, Project, Environment & Pinned Profile/SignOut) */}
      <div className="w-full px-3 sm:px-6 lg:px-8 border-b border-slate-800/80">
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
          
          {/* Left Section: Logo + Project Switcher + Environment Tabs */}
          <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
            {/* Logo */}
            <div
              className="flex items-center space-x-2 cursor-pointer flex-shrink-0 group"
              onClick={() => onNavigate('flags')}
              title="FlagShip Home"
            >
              <div className="bg-gradient-to-tr from-indigo-600 to-emerald-500 p-1.5 sm:p-2 rounded-lg text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                <Flag className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-base sm:text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                FlagShip
              </span>
            </div>

            <div className="h-5 w-px bg-slate-800 hidden md:block flex-shrink-0" />

            {/* Project Switcher */}
            {projects.length > 0 && currentProject && (
              <div className="relative flex-shrink min-w-0 max-w-[130px] xs:max-w-[160px] sm:max-w-[200px] md:max-w-[240px]">
                <select
                  value={currentProject.id}
                  onChange={(e) => {
                    const found = projects.find((p) => p.id === e.target.value);
                    if (found) onSelectProject(found);
                  }}
                  className="w-full truncate bg-slate-800 text-slate-200 border border-slate-700/80 rounded-md px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer hover:bg-slate-750 transition-colors"
                  title={`Active Project: ${currentProject.name} (${currentProject.projectKey})`}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.projectKey})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Environment Tabs */}
            <div className="flex bg-slate-950 p-0.5 sm:p-1 rounded-lg border border-slate-800 flex-shrink-0">
              {envs.map((env) => {
                const isActive = currentEnv === env;
                let activeColor = 'bg-indigo-600 text-white shadow-sm';
                if (env === 'production') activeColor = 'bg-amber-600 text-white shadow-sm';
                if (env === 'staging') activeColor = 'bg-blue-600 text-white shadow-sm';

                const shortLabel =
                  env === 'development' ? 'Dev' : env === 'staging' ? 'Stage' : 'Prod';

                return (
                  <button
                    key={env}
                    onClick={() => onSelectEnv(env)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-all capitalize ${
                      isActive
                        ? `${activeColor}`
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                    title={`Switch environment to ${env}`}
                  >
                    <span className="inline lg:hidden">{shortLabel}</span>
                    <span className="hidden lg:inline">{env}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Section: Status Badge + User Profile & Prominent Sign Out (Pinned, Never Overflows) */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0 ml-auto">
            {/* Live Demo or Backend Connected Status Pill */}
            {isDemoMode() ? (
              <span
                className="hidden lg:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm"
                title="Running in self-contained interactive demo mode"
              >
                <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
                <span>Live Demo</span>
              </span>
            ) : (
              <span
                className="hidden lg:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm"
                title={`Connected to ${api.getApiBase()}`}
              >
                <Globe className="w-3 h-3 text-emerald-400" />
                <span>Connected</span>
              </span>
            )}

            {/* User Profile Pill & Dropdown Menu */}
            {user && (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 p-1 sm:px-2.5 sm:py-1 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-600 transition-all text-left focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  title={`${user.fullName} (${user.email}) — Click for details & demo switch`}
                >
                  <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center font-bold text-xs sm:text-sm shadow-sm ring-2 ring-indigo-500/30 flex-shrink-0">
                    {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="hidden sm:block text-left max-w-[110px] md:max-w-[140px]">
                    <div className="text-xs font-semibold text-slate-200 truncate">
                      {user.fullName}
                    </div>
                    <div className="text-[10px] text-indigo-400 font-mono leading-none truncate">
                      {user.email}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block flex-shrink-0" />
                </button>

                {/* Dropdown Card */}
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    {/* Header info */}
                    <div className="flex items-center space-x-3 pb-3 border-b border-slate-800">
                      <div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-md">
                        {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-white truncate">{user.fullName}</div>
                        <div className="text-xs text-slate-400 font-mono truncate">{user.email}</div>
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wide">
                          {user.globalRole || 'ADMIN'}
                        </span>
                      </div>
                    </div>

                    {/* Quick Demo Role Switcher */}
                    <div className="py-2.5 border-b border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                        Switch Demo Role
                      </div>
                      <div className="space-y-1">
                        {demoUsers.map((du) => {
                          const isCurrent = user.email.toLowerCase() === du.email.toLowerCase();
                          return (
                            <button
                              key={du.email}
                              onClick={() => handleQuickSwitch(du.email, du.pass)}
                              className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors ${
                                isCurrent
                                  ? 'bg-indigo-500/15 text-indigo-300 font-semibold'
                                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                              }`}
                            >
                              <div className="text-left">
                                <div className="font-medium">{du.label}</div>
                                <div className="text-[10px] text-slate-500 font-mono">{du.email}</div>
                              </div>
                              {isCurrent && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bottom Sign Out from Dropdown */}
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onLogout();
                        }}
                        className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-semibold transition-all hover:text-white"
                      >
                        <LogOut className="w-4 h-4 text-rose-400" />
                        <span>Sign Out of FlagShip</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Prominent Direct Sign Out Button (Always visible on top-right, never clipped) */}
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 hover:border-rose-500/40 transition-all text-xs font-semibold shadow-sm hover:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer flex-shrink-0"
              title={`Sign Out (${user?.email || 'current session'})`}
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Page Navigation Bar (Horizontal Underline Tabs, Zero Clutter) */}
      <div className="w-full px-3 sm:px-6 lg:px-8 bg-slate-900/70 backdrop-blur-sm">
        <nav className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar py-1">
          {/* Flags Tab */}
          <button
            onClick={() => onNavigate('flags')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 ${
              currentPage === 'flags' || currentPage === 'flag-detail'
                ? 'bg-slate-800 text-white font-semibold shadow-sm border-b-2 border-indigo-500'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400" />
            <span>Flags</span>
          </button>

          {/* Change Requests Tab */}
          <button
            onClick={() => onNavigate('change-requests')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 relative ${
              currentPage === 'change-requests'
                ? 'bg-slate-800 text-white font-semibold shadow-sm border-b-2 border-amber-500'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <GitPullRequest className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
            <span>Change Requests</span>
            {pendingCrCount > 0 && (
              <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white bg-amber-500 rounded-full animate-pulse shadow-sm shadow-amber-500/50">
                {pendingCrCount}
              </span>
            )}
          </button>

          {/* Experiments Tab */}
          <button
            onClick={() => onNavigate('experiments')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 ${
              currentPage === 'experiments'
                ? 'bg-slate-800 text-white font-semibold shadow-sm border-b-2 border-emerald-500'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
            <span>Experiments</span>
          </button>

          {/* Hygiene Tab */}
          <button
            onClick={() => onNavigate('hygiene')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 ${
              currentPage === 'hygiene'
                ? 'bg-slate-800 text-white font-semibold shadow-sm border-b-2 border-rose-500'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
            <span>Hygiene</span>
          </button>

          {/* Segments Tab */}
          <button
            onClick={() => onNavigate('segments')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 ${
              currentPage === 'segments'
                ? 'bg-slate-800 text-white font-semibold shadow-sm border-b-2 border-cyan-500'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
            <span>Segments</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
