import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Sparkles,
  FileText,
  QrCode,
  MessageSquareText,
  Bookmark,
  User,
  LogOut,
  Menu,
  X,
  BookOpen,
  CheckCircle2,
  Info,
  AlertCircle,
  Users,
  ChevronDown,
  GraduationCap,
  Settings,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { useLiveUsers } from '../hooks/useLiveUsers';
import { loadUserSettings } from '../utils/settingsPreferences';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/search', label: 'Search Books', icon: Search },
  { to: '/recommendations', label: 'AI Recommendations', icon: Sparkles },
  { to: '/syllabus-matcher', label: 'Syllabus Matcher', icon: FileText },
  { to: '/qr-shelf-finder', label: 'QR Shelf Finder', icon: QrCode },
  { to: '/ai-assistant', label: 'AI Library Assistant', icon: MessageSquareText },
  { to: '/reading-list', label: 'Reading List', icon: Bookmark },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES = {
  '/dashboard': 'University Library Dashboard',
  '/search': 'Search Books',
  '/recommendations': 'AI Recommendations',
  '/syllabus-matcher': 'Syllabus Matcher',
  '/qr-shelf-finder': 'QR Shelf Finder',
  '/ai-assistant': 'AI Library Assistant',
  '/reading-list': 'My Reading List',
  '/profile': 'My Profile',
  '/settings': 'Settings',
};

export default function Layout() {
  const { user, logout, readingList, toasts, dismissToast } = useLibrary();
  const { totalOnline, studentsOnline, facultyOnline, activeUsers, connectionState } =
    useLiveUsers(Boolean(user));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(
    () => loadUserSettings().appearance.sidebarMode === 'compact'
  );
  const [liveDropdownOpen, setLiveDropdownOpen] = useState(false);
  const liveDropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onSettingsUpdated = (e) => {
      const mode = e.detail?.appearance?.sidebarMode;
      if (mode) setSidebarCompact(mode === 'compact');
    };
    window.addEventListener('sbs-settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('sbs-settings-updated', onSettingsUpdated);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (liveDropdownRef.current && !liveDropdownRef.current.contains(event.target)) {
        setLiveDropdownOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setLiveDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const currentTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/books/') ? 'Book Details' : 'Smart Library');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-[#F5F6F4] text-[#263238]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#1E3557]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Persistent Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#1E3557] text-white transition-all duration-200 lg:static lg:translate-x-0 ${
          sidebarCompact ? 'w-64 lg:w-20' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            to="/dashboard"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B79555] text-[#1E3557] shadow-xs">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className={sidebarCompact ? 'lg:hidden' : ''}>
              <p className="font-serif text-sm font-bold leading-tight text-white">
                Smart Library
              </p>
              <p className="text-[10px] tracking-wide text-slate-300">
                University Book System
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#365B7D] text-white shadow-xs border-l-3 border-[#B79555]'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={sidebarCompact ? 'lg:hidden' : ''}>{item.label}</span>
                </span>
                {item.to === '/reading-list' && (
                  <span
                    className={`rounded-full bg-[#B79555]/25 px-2 py-0.5 text-[11px] font-semibold text-[#F2D59B] ${
                      sidebarCompact ? 'lg:hidden' : ''
                    }`}
                  >
                    {readingList.length}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className={`mb-2 rounded-lg bg-white/6 px-3 py-2.5 text-xs ${sidebarCompact ? 'lg:hidden' : ''}`}>
            <p className="truncate font-semibold text-white">{user?.fullName || 'Student'}</p>
            <p className="truncate text-[11px] text-slate-300">{user?.department}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={sidebarCompact ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-[#1E3557] hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-base font-bold text-[#1E3557] sm:text-lg">
                {currentTitle}
              </h1>
              <p className="hidden text-xs text-[#68737D] sm:block">
                Smart Book Search &amp; Recommendation System • Discover Smarter. Read Better. Learn More.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Real-time LIVE Users Button & Dropdown */}
            <div className="relative" ref={liveDropdownRef}>
              <button
                type="button"
                onClick={() => setLiveDropdownOpen((prev) => !prev)}
                aria-expanded={liveDropdownOpen}
                aria-haspopup="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#527C78]/35 bg-[#527C78]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1E3557] transition-colors hover:border-[#365B7D] hover:bg-[#527C78]/18"
                title="View currently active authenticated users"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectionState === 'connected'
                      ? 'bg-emerald-600 animate-pulse'
                      : connectionState === 'reconnecting' || connectionState === 'connecting'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-slate-400'
                  }`}
                />
                <Users className="hidden h-3.5 w-3.5 text-[#527C78] sm:block" />
                <span>LIVE</span>
                <span className="hidden text-[#68737D] sm:inline">•</span>
                <span>
                  {totalOnline} {totalOnline === 1 ? 'User' : 'Users'}
                </span>
                <ChevronDown
                  className={`h-3 w-3 text-[#68737D] transition-transform ${
                    liveDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {liveDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg z-30">
                  <div className="border-b border-slate-100 bg-[#1E3557] px-4 py-3 text-white">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-bold">Live Campus Readers</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-[#F2D59B]">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            connectionState === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        {connectionState === 'connected'
                          ? 'Real-time'
                          : connectionState === 'reconnecting'
                            ? 'Reconnecting'
                            : 'Syncing'}
                      </span>
                    </div>
                  </div>

                  {/* Role Breakdown */}
                  <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 bg-[#F5F6F4]/70 text-center">
                    <div className="px-2 py-2.5">
                      <p className="font-serif text-base font-bold text-[#1E3557]">{totalOnline}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#68737D]">
                        Total Online
                      </p>
                    </div>
                    <div className="px-2 py-2.5">
                      <p className="font-serif text-base font-bold text-[#527C78]">
                        {studentsOnline}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#68737D]">
                        Students
                      </p>
                    </div>
                    <div className="px-2 py-2.5">
                      <p className="font-serif text-base font-bold text-[#8C6D32]">
                        {facultyOnline}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#68737D]">
                        Faculty
                      </p>
                    </div>
                  </div>

                  {/* Active Users List */}
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {activeUsers.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#68737D]">
                        No active authenticated users connected right now.
                      </div>
                    ) : (
                      activeUsers.map((activeUser) => {
                        const isSelf = activeUser.id === user?.id;
                        const isFaculty = activeUser.role?.toLowerCase() === 'faculty';
                        return (
                          <div
                            key={activeUser.id}
                            className="flex items-center justify-between gap-2.5 px-4 py-2.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E3557] text-[11px] font-bold text-white">
                                {(activeUser.fullName || 'U').slice(0, 1).toUpperCase()}
                                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#263238]">
                                  {activeUser.fullName}
                                  {isSelf && (
                                    <span className="ml-1 text-[10px] font-medium text-[#527C78]">
                                      (You)
                                    </span>
                                  )}
                                </p>
                                <p className="truncate text-[10px] text-[#68737D]">
                                  {activeUser.department} • {activeUser.institutionId}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isFaculty
                                  ? 'bg-[#B79555]/18 text-[#8C6D32]'
                                  : 'bg-[#527C78]/15 text-[#3B5E5A]'
                              }`}
                            >
                              <GraduationCap className="h-2.5 w-2.5" />
                              {activeUser.role}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/reading-list"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F6F4] px-3 py-1.5 text-xs font-medium text-[#1E3557] hover:border-[#365B7D] sm:inline-flex"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#B79555]" />
              <span>Saved ({readingList.length})</span>
            </Link>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 transition-colors hover:border-[#365B7D]"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1E3557] text-xs font-bold text-white">
                {(user?.fullName || 'U').slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold leading-none text-[#263238]">
                  {user?.fullName}
                </p>
                <p className="mt-0.5 text-[11px] leading-none text-[#68737D]">
                  {user?.role} • {user?.institutionId}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-[#263238] shadow-lg"
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            ) : toast.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-[#365B7D]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#527C78]" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="ml-2 text-xs text-[#68737D] hover:text-[#263238]"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
