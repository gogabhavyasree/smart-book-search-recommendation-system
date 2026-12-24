import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Bell,
  BookOpen,
  Shield,
  Bot,
  Palette,
  HelpCircle,
  Save,
  Lock,
  LogOut,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Mail,
  Clock,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { BOOK_CATEGORIES } from '../data/booksData';
import { DEPARTMENTS, ROLES, YEARS_OF_STUDY, validateCollegeEmail } from '../config/authConfig';
import { useLibrary } from '../context/LibraryContext';
import { api } from '../services/api';
import { loadUserSettings, saveUserSettings } from '../utils/settingsPreferences';

const SETTINGS_TABS = [
  { id: 'account', label: 'Account Settings', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reading', label: 'Reading Preferences', icon: BookOpen },
  { id: 'security', label: 'Privacy & Security', icon: Shield },
  { id: 'ai', label: 'AI Assistant Settings', icon: Bot },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'about', label: 'About & Support', icon: HelpCircle },
];

const FAQS = [
  {
    q: 'How does the AI Library Assistant verify book availability and shelf locations?',
    a: 'Every query to the AI Library Assistant sends factual PostgreSQL catalog, inventory, and shelf records to Google Gemini so responses never invent call numbers or copy counts.',
  },
  {
    q: 'How is my Reading List persisted?',
    a: 'Your Reading List items and reading progress statuses are stored in PostgreSQL per authenticated user account and synced across sessions.',
  },
  {
    q: 'What does "Logout from All Devices" do?',
    a: 'It increments your account token version in PostgreSQL and closes all active WebSocket sessions, immediately signing out every open browser tab and device.',
  },
  {
    q: 'How does the LIVE Users indicator work?',
    a: 'It uses FastAPI WebSockets and periodic heartbeats to display the exact count of currently active authenticated students and faculty online.',
  },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const {
    user,
    allowedDomains,
    userInterests,
    updateProfile,
    toggleInterest,
    logoutAllDevices,
    showToast,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState('account');
  const [settingsState, setSettingsState] = useState(() => loadUserSettings());

  // 1. Account Settings form
  const [accountForm, setAccountForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    institutionId: user?.institutionId || '',
    department: user?.department || DEPARTMENTS[0],
    role: user?.role || ROLES[0],
    yearOfStudy: user?.yearOfStudy || YEARS_OF_STUDY[0],
  });
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountMessage, setAccountMessage] = useState({ type: '', text: '' });

  // Change Password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });

  // 4. Active Sessions
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState('');

  // Confirmation modal for destructive actions
  const [confirmAction, setConfirmAction] = useState(null); // null | 'clear-chat' | 'logout-all'
  const [actionBusy, setActionBusy] = useState(false);

  // 7. FAQ accordion
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const loadSessions = async () => {
    setSessionsLoading(true);
    setSessionsError('');
    try {
      const data = await api.getActiveSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setSessionsError(err?.message || 'Unable to load active sessions.');
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'security') return undefined;
    let active = true;
    (async () => {
      try {
        const data = await api.getActiveSessions();
        if (active) setSessions(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) setSessionsError(err?.message || 'Unable to load active sessions.');
      }
    })();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const updateSettingsGroup = (group, patch) => {
    const next = {
      ...settingsState,
      [group]: { ...settingsState[group], ...patch },
    };
    setSettingsState(next);
    saveUserSettings(next);
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setAccountMessage({ type: '', text: '' });

    if (!accountForm.fullName.trim()) {
      setAccountMessage({ type: 'error', text: 'Full name is required.' });
      return;
    }
    const emailCheck = validateCollegeEmail(accountForm.email, allowedDomains);
    if (!emailCheck.valid) {
      setAccountMessage({ type: 'error', text: emailCheck.message });
      return;
    }
    if (!accountForm.institutionId.trim()) {
      setAccountMessage({ type: 'error', text: 'Student / Faculty ID is required.' });
      return;
    }

    setAccountSaving(true);
    const res = await updateProfile({
      ...accountForm,
      fullName: accountForm.fullName.trim(),
      email: accountForm.email.trim().toLowerCase(),
      institutionId: accountForm.institutionId.trim().toUpperCase(),
      yearOfStudy:
        accountForm.role === 'Faculty' ? 'Faculty / Lecturer' : accountForm.yearOfStudy,
    });
    setAccountSaving(false);

    if (res?.ok) {
      setAccountMessage({ type: 'success', text: 'Account profile saved to PostgreSQL.' });
    } else {
      setAccountMessage({ type: 'error', text: res?.error || 'Could not update profile.' });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage({ type: '', text: '' });

    if (!passwordForm.currentPassword) {
      setPasswordMessage({ type: 'error', text: 'Enter your current password.' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordMessage({
        type: 'error',
        text: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setPasswordSaving(true);
    try {
      await api.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMessage({ type: 'success', text: 'Password updated successfully.' });
      showToast('Password updated.');
    } catch (err) {
      setPasswordMessage({ type: 'error', text: err?.message || 'Password change failed.' });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleConfirmedDestructiveAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction === 'clear-chat') {
        await api.clearChatHistory();
        localStorage.removeItem('sbs_ai_conversation_id');
        showToast('AI Library Assistant chat history cleared.', 'info');
      } else if (confirmAction === 'logout-all') {
        await logoutAllDevices();
        setConfirmAction(null);
        navigate('/login');
        return;
      }
      setConfirmAction(null);
    } catch (err) {
      showToast(err?.message || 'Action failed. Please try again.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-bold text-[#1E3557]">Settings</h2>
        <p className="mt-1 text-xs text-[#68737D]">
          Manage your university library account, notification alerts, reading preferences,
          security sessions, AI assistant options, and appearance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings Section Tabs */}
        <aside className="lg:col-span-3">
          <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
            {SETTINGS_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'bg-[#1E3557] text-white'
                      : 'text-[#263238] hover:bg-[#F5F6F4] hover:text-[#1E3557]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#B79555]' : 'text-[#527C78]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Section Content */}
        <section className="lg:col-span-9">
          {/* 1. ACCOUNT SETTINGS */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveAccount}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                    Account &amp; Personal Details
                  </h3>
                  <p className="text-xs text-[#68737D]">
                    Updates are saved directly to your PostgreSQL university account.
                  </p>
                </div>

                {accountMessage.text && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                      accountMessage.type === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-[#527C78]/40 bg-[#527C78]/10 text-[#3B5E5A]'
                    }`}
                  >
                    {accountMessage.type === 'error' ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{accountMessage.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-name" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Full Name
                    </label>
                    <input
                      id="set-name"
                      type="text"
                      value={accountForm.fullName}
                      onChange={(e) => setAccountForm({ ...accountForm, fullName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-email" className="mb-1 block text-xs font-semibold text-[#263238]">
                      College Email
                    </label>
                    <input
                      id="set-email"
                      type="email"
                      value={accountForm.email}
                      onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-id" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Student / Faculty ID
                    </label>
                    <input
                      id="set-id"
                      type="text"
                      value={accountForm.institutionId}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, institutionId: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-role" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Role
                    </label>
                    <select
                      id="set-role"
                      value={accountForm.role}
                      onChange={(e) => setAccountForm({ ...accountForm, role: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="set-dept" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Department
                    </label>
                    <select
                      id="set-dept"
                      value={accountForm.department}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, department: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="set-year" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Year of Study
                    </label>
                    <select
                      id="set-year"
                      value={
                        accountForm.role === 'Faculty'
                          ? 'Faculty / Lecturer'
                          : accountForm.yearOfStudy
                      }
                      disabled={accountForm.role === 'Faculty'}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, yearOfStudy: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D] disabled:bg-slate-100"
                    >
                      {YEARS_OF_STUDY.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={accountSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#365B7D] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {accountSaving ? 'Saving…' : 'Save Account Details'}
                </button>
              </form>

              {/* Change Password */}
              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Lock className="h-4 w-4 text-[#B79555]" />
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#1E3557]">Change Password</h3>
                    <p className="text-xs text-[#68737D]">
                      Use at least 8 characters for strong account protection.
                    </p>
                  </div>
                </div>

                {passwordMessage.text && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                      passwordMessage.type === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-[#527C78]/40 bg-[#527C78]/10 text-[#3B5E5A]'
                    }`}
                  >
                    {passwordMessage.type === 'error' ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{passwordMessage.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="pwd-curr" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Current Password
                    </label>
                    <input
                      id="pwd-curr"
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pwd-new" className="mb-1 block text-xs font-semibold text-[#263238]">
                      New Password
                    </label>
                    <input
                      id="pwd-new"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pwd-conf" className="mb-1 block text-xs font-semibold text-[#263238]">
                      Confirm New Password
                    </label>
                    <input
                      id="pwd-conf"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#527C78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3f615e] disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  {passwordSaving ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {/* 2. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                  Notification Preferences
                </h3>
                <p className="text-xs text-[#68737D]">
                  Choose which campus library alerts you want to receive.
                </p>
              </div>

              {[
                {
                  key: 'availabilityAlerts',
                  title: 'Book Availability Alerts',
                  desc: 'Notify when a checked-out book from your Reading List becomes available on shelves.',
                },
                {
                  key: 'dueDateReminders',
                  title: 'Due-Date Reminders',
                  desc: 'Send return reminders 48 hours before your borrowed book due date.',
                },
                {
                  key: 'libraryAnnouncements',
                  title: 'University Library Announcements',
                  desc: 'Receive exam-week extended hours, workshops, and new catalog acquisition updates.',
                },
              ].map((item) => {
                const enabled = settingsState.notifications[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1E3557]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#68737D]">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => {
                        updateSettingsGroup('notifications', { [item.key]: !enabled });
                        showToast(`${item.title} ${!enabled ? 'enabled' : 'disabled'}.`, 'info');
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        enabled ? 'bg-[#527C78]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. READING PREFERENCES */}
          {activeTab === 'reading' && (
            <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-serif text-lg font-bold text-[#1E3557]">Reading Preferences</h3>
                <p className="text-xs text-[#68737D]">
                  Customize your favorite subjects and learning level for tailored recommendations.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#263238]">
                  Favorite Subjects &amp; Book Categories (Synced to PostgreSQL Profile)
                </p>
                <div className="flex flex-wrap gap-2">
                  {BOOK_CATEGORIES.map((cat) => {
                    const selected = userInterests.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleInterest(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-[#1E3557] text-white'
                            : 'border border-slate-200 bg-[#F5F6F4] text-[#263238] hover:border-[#365B7D]'
                        }`}
                      >
                        {selected ? `✓ ${cat}` : `+ ${cat}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pref-level" className="mb-1.5 block text-xs font-semibold text-[#263238]">
                    Preferred Learning Level
                  </label>
                  <select
                    id="pref-level"
                    value={settingsState.reading.preferredLevel}
                    onChange={(e) => {
                      updateSettingsGroup('reading', { preferredLevel: e.target.value });
                      showToast(`Preferred learning level set to ${e.target.value}.`);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                  >
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pref-goal" className="mb-1.5 block text-xs font-semibold text-[#263238]">
                    Daily Reading Goal (Minutes)
                  </label>
                  <select
                    id="pref-goal"
                    value={settingsState.reading.dailyGoalMinutes}
                    onChange={(e) => {
                      updateSettingsGroup('reading', {
                        dailyGoalMinutes: Number(e.target.value),
                      });
                      showToast(`Daily reading goal updated to ${e.target.value} mins.`);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                  >
                    <option value={15}>15 minutes / day</option>
                    <option value={30}>30 minutes / day</option>
                    <option value={45}>45 minutes / day</option>
                    <option value={60}>60 minutes / day</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 4. PRIVACY & SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                    Privacy &amp; Security
                  </h3>
                  <p className="text-xs text-[#68737D]">
                    Inspect your active WebSocket sessions, manage passwords, or revoke all active
                    logins.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadSessions}
                  disabled={sessionsLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F6F4] px-3 py-1.5 text-xs font-semibold text-[#1E3557] hover:border-[#365B7D]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${sessionsLoading ? 'animate-spin' : ''}`} />
                  Refresh Sessions
                </button>
              </div>

              {sessionsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {sessionsError}
                </div>
              )}

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#68737D]">
                  Active Sessions ({sessions.length})
                </h4>
                {sessionsLoading ? (
                  <p className="text-xs text-[#68737D]">Loading active sessions…</p>
                ) : sessions.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 bg-[#F5F6F4] p-3 text-xs text-[#68737D]">
                    No live WebSocket session entries found right now.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F6F4]/60 px-4 py-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                          <div>
                            <p className="font-mono font-semibold text-[#1E3557]">{s.id}</p>
                            <p className="text-[11px] text-[#68737D]">
                              Connected: {new Date(s.connectedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#527C78]">
                          <Clock className="h-3.5 w-3.5" />
                          Last heartbeat: {new Date(s.lastSeenAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('account')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#1E3557] hover:border-[#365B7D]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Manage Password
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmAction('logout-all')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout from All Devices
                </button>
              </div>
            </div>
          )}

          {/* 5. AI ASSISTANT SETTINGS */}
          {activeTab === 'ai' && (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                  AI Assistant &amp; Recommendation Settings
                </h3>
                <p className="text-xs text-[#68737D]">
                  Control recommendation display behavior and manage your Gemini conversation data.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1E3557]">
                    Show Recommendation Explanations
                  </p>
                  <p className="mt-0.5 text-xs text-[#68737D]">
                    Display transparent match reasons under AI-recommended textbooks.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsState.aiAssistant.showMatchExplanations}
                  onClick={() => {
                    const next = !settingsState.aiAssistant.showMatchExplanations;
                    updateSettingsGroup('aiAssistant', { showMatchExplanations: next });
                    showToast('AI explanation preference updated.', 'info');
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settingsState.aiAssistant.showMatchExplanations ? 'bg-[#527C78]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      settingsState.aiAssistant.showMatchExplanations
                        ? 'translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1E3557]">
                    Prioritize Available Shelf Copies
                  </p>
                  <p className="mt-0.5 text-xs text-[#68737D]">
                    Favor books that are currently available on campus shelves in suggestions.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsState.aiAssistant.prioritizeAvailable}
                  onClick={() => {
                    const next = !settingsState.aiAssistant.prioritizeAvailable;
                    updateSettingsGroup('aiAssistant', { prioritizeAvailable: next });
                    showToast('Availability priority updated.', 'info');
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settingsState.aiAssistant.prioritizeAvailable ? 'bg-[#527C78]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      settingsState.aiAssistant.prioritizeAvailable
                        ? 'translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4">
                <div>
                  <p className="text-sm font-semibold text-red-800">Clear Chatbot History</p>
                  <p className="mt-0.5 text-xs text-red-700">
                    Permanently deletes your saved AI Library Assistant conversations from
                    PostgreSQL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmAction('clear-chat')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Chatbot History
                </button>
              </div>
            </div>
          )}

          {/* 6. APPEARANCE */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-serif text-lg font-bold text-[#1E3557]">Appearance</h3>
                <p className="text-xs text-[#68737D]">
                  Changes apply immediately across the Smart Library interface.
                </p>
              </div>

              {/* Theme */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#263238]">Color Theme</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { id: 'light', label: 'Classic Library Light', icon: Sun },
                    { id: 'dark', label: 'Evening Study Dark', icon: Moon },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = settingsState.appearance.theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          updateSettingsGroup('appearance', { theme: opt.id });
                          showToast(`Switched to ${opt.label} theme.`, 'info');
                        }}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[#1E3557] bg-[#1E3557]/8 ring-2 ring-[#B79555]/40'
                            : 'border-slate-200 hover:border-[#365B7D]'
                        }`}
                      >
                        <Icon className="h-5 w-5 text-[#B79555]" />
                        <div>
                          <p className="text-sm font-semibold text-[#1E3557]">{opt.label}</p>
                          <p className="text-[11px] text-[#68737D]">
                            {opt.id === 'light'
                              ? 'Warm off-white canvas & crisp white cards'
                              : 'Deep navy surfaces for low-light reading'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size & Sidebar */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-font" className="mb-1.5 block text-xs font-semibold text-[#263238]">
                    Interface Font Size
                  </label>
                  <select
                    id="app-font"
                    value={settingsState.appearance.fontSize}
                    onChange={(e) => {
                      updateSettingsGroup('appearance', { fontSize: e.target.value });
                      showToast(`Font size set to ${e.target.value}.`, 'info');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                  >
                    <option value="small">Small (15px)</option>
                    <option value="medium">Medium — Default (16px)</option>
                    <option value="large">Large (17px)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="app-sidebar" className="mb-1.5 block text-xs font-semibold text-[#263238]">
                    Desktop Sidebar Preference
                  </label>
                  <select
                    id="app-sidebar"
                    value={settingsState.appearance.sidebarMode}
                    onChange={(e) => {
                      updateSettingsGroup('appearance', { sidebarMode: e.target.value });
                      showToast(`Sidebar mode set to ${e.target.value}.`, 'info');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
                  >
                    <option value="expanded">Expanded (Labels Visible)</option>
                    <option value="compact">Compact (Icons Only on Desktop)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 7. ABOUT & SUPPORT */}
          {activeTab === 'about' && (
            <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                    About &amp; Support
                  </h3>
                  <p className="text-xs text-[#68737D]">
                    Smart Book Search and Recommendation System — Discover Smarter. Read Better.
                    Learn More.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B79555]/18 px-3 py-1 text-xs font-semibold text-[#8C6D32]">
                  <Monitor className="h-3.5 w-3.5" />
                  Version 2.0.0
                </span>
              </div>

              {/* FAQs */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#68737D]">
                  Frequently Asked Questions
                </h4>
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q} className="rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-[#1E3557] sm:text-sm"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#68737D] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-slate-100 px-4 py-3 text-xs leading-relaxed text-[#68737D]">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Support Contact */}
              <div className="rounded-xl border border-slate-200 bg-[#F5F6F4]/70 p-4 text-xs">
                <p className="font-serif text-sm font-bold text-[#1E3557]">
                  University Central Library Help Desk
                </p>
                <div className="mt-2 space-y-1 text-[#263238]">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#527C78]" />
                    Email: library-support@university.edu
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-[#527C78]" />
                    Desk Hours: Monday – Saturday, 8:00 AM – 8:00 PM
                  </p>
                  <p className="flex items-center gap-2">
                    <ExternalLink className="h-3.5 w-3.5 text-[#527C78]" />
                    Developer GitHub:{' '}
                    <a
                      href="https://github.com/gogabhavyasree"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#365B7D] underline hover:text-[#1E3557]"
                    >
                      github.com/gogabhavyasree
                    </a>
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Modal for Destructive Actions */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3557]/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-serif text-lg font-bold text-[#1E3557]">
              {confirmAction === 'logout-all'
                ? 'Logout from All Devices?'
                : 'Clear AI Chatbot History?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#68737D]">
              {confirmAction === 'logout-all'
                ? 'This will immediately invalidate all existing login tokens and close all active sessions across every browser and device.'
                : 'This permanently deletes your saved Gemini conversation sessions and messages from PostgreSQL. This action cannot be undone.'}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#263238] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmedDestructiveAction}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {actionBusy
                  ? 'Processing…'
                  : confirmAction === 'logout-all'
                    ? 'Confirm Logout All'
                    : 'Confirm Clear History'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
