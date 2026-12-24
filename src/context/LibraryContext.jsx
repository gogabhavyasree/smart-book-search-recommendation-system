import React, { createContext, useContext, useEffect, useState } from 'react';
import { BOOKS_DATA } from '../data/booksData';
import { getAllowedDomains, saveAllowedDomains } from '../config/authConfig';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { applyAppearanceSettings, loadUserSettings } from '../utils/settingsPreferences';

const LibraryContext = createContext(null);

const STORAGE_KEYS = {
  AUTH_USER: 'sbs_auth_user',
  REMEMBERED_EMAIL: 'sbs_remembered_email',
  READING_LIST: 'sbs_reading_list',
  SEARCH_HISTORY: 'sbs_search_history',
  VIEWED_BOOKS: 'sbs_viewed_books',
  INTERESTS: 'sbs_user_interests',
};

const INITIAL_READING_LIST = [
  { bookId: 'bk-01', status: 'Currently Reading', addedAt: '2026-12-01' },
  { bookId: 'bk-04', status: 'Want to Read', addedAt: '2026-12-03' },
  { bookId: 'bk-14', status: 'Want to Read', addedAt: '2026-12-05' },
  { bookId: 'bk-17', status: 'Completed', addedAt: '2026-11-22' },
];

const INITIAL_SEARCH_HISTORY = [
  'beginner Java programming and data structures',
  'machine learning scikit-learn',
  'database normalization and SQL indexing',
  'transformers and large language models',
];

const INITIAL_INTERESTS = ['AI', 'DSA', 'Java', 'DBMS'];

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function LibraryProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (!getAuthToken()) return null;
    return readJsonStorage(STORAGE_KEYS.AUTH_USER, null);
  });
  const [books, setBooks] = useState(BOOKS_DATA);
  const [pendingOtpSession, setPendingOtpSession] = useState(null);
  const [allowedDomains, setAllowedDomains] = useState(() => getAllowedDomains());

  const [readingList, setReadingList] = useState(() =>
    readJsonStorage(STORAGE_KEYS.READING_LIST, INITIAL_READING_LIST)
  );
  const [searchHistory, setSearchHistory] = useState(() =>
    readJsonStorage(STORAGE_KEYS.SEARCH_HISTORY, INITIAL_SEARCH_HISTORY)
  );
  const [viewedBookIds, setViewedBookIds] = useState(() =>
    readJsonStorage(STORAGE_KEYS.VIEWED_BOOKS, [])
  );
  const [userInterests, setUserInterests] = useState(() =>
    readJsonStorage(STORAGE_KEYS.INTERESTS, INITIAL_INTERESTS)
  );
  const [remoteStats, setRemoteStats] = useState(null);
  const [toasts, setToasts] = useState([]);

  const refreshAuthenticatedData = async () => {
    try {
      const [me, list, stats] = await Promise.all([
        api.getMe(),
        api.getReadingList(),
        api.getDashboardStats(),
      ]);
      if (me) {
        setUser(me);
        if (Array.isArray(me.interests) && me.interests.length > 0) {
          setUserInterests(me.interests);
        }
      }
      if (Array.isArray(list)) {
        setReadingList(list);
      }
      if (stats) {
        setRemoteStats(stats);
      }
    } catch (err) {
      if (err.status === 401) {
        setAuthToken('');
        setUser(null);
      }
    }
  };

  useEffect(() => {
    applyAppearanceSettings(loadUserSettings().appearance);

    let active = true;
    (async () => {
      try {
        const catalog = await api.listBooks();
        if (active && Array.isArray(catalog) && catalog.length > 0) {
          setBooks(catalog);
        }
      } catch {
        // Keep seeded fallback catalog if backend is offline
      }

      if (active && getAuthToken()) {
        await refreshAuthenticatedData();
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.READING_LIST, JSON.stringify(readingList));
    } catch {
      // ignore
    }
  }, [readingList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(searchHistory));
    } catch {
      // ignore
    }
  }, [searchHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.VIEWED_BOOKS, JSON.stringify(viewedBookIds));
    } catch {
      // ignore
    }
  }, [viewedBookIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INTERESTS, JSON.stringify(userInterests));
    } catch {
      // ignore
    }
  }, [userInterests]);

  const showToast = (message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const updateAllowedDomains = (newDomains) => {
    setAllowedDomains(newDomains);
    saveAllowedDomains(newDomains);
    showToast('College email domain rules updated.');
  };

  const signIn = async ({ email, password, rememberMe }) => {
    const cleanEmail = email.trim().toLowerCase();

    if (rememberMe) {
      localStorage.setItem(STORAGE_KEYS.REMEMBERED_EMAIL, cleanEmail);
    } else {
      localStorage.removeItem(STORAGE_KEYS.REMEMBERED_EMAIL);
    }

    try {
      const res = await api.login({ email: cleanEmail, password });
      setAuthToken(res.access_token);
      setUser(res.user);
      if (Array.isArray(res.user?.interests)) {
        setUserInterests(res.user.interests);
      }
      await refreshAuthenticatedData();
      showToast(`Welcome back, ${res.user.fullName}!`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || 'Invalid college email or password.' };
    }
  };

  const startRegistrationOtp = (formData) => {
    const cleanEmail = formData.email.trim().toLowerCase();
    const demoCode = String(Math.floor(100000 + Math.random() * 900000));
    setPendingOtpSession({
      mode: 'signup',
      email: cleanEmail,
      code: demoCode,
      payload: {
        fullName: formData.fullName.trim(),
        email: cleanEmail,
        institutionId: formData.institutionId.trim().toUpperCase(),
        department: formData.department,
        role: formData.role,
        yearOfStudy: formData.role === 'Faculty' ? 'Faculty / Lecturer' : formData.yearOfStudy,
        password: formData.password,
      },
    });
    return { ok: true, demoCode };
  };

  const regenerateOtp = () => {
    if (!pendingOtpSession) return null;
    const newCode = String(Math.floor(100000 + Math.random() * 900000));
    setPendingOtpSession((prev) => (prev ? { ...prev, code: newCode } : null));
    showToast(`New Demo OTP generated: ${newCode}`, 'info');
    return newCode;
  };

  const verifySignupOtp = async (enteredCode) => {
    if (!pendingOtpSession) {
      return { ok: false, error: 'Verification session expired. Please register again.' };
    }
    if (enteredCode.trim() !== pendingOtpSession.code) {
      return { ok: false, error: 'Invalid 6-digit verification code. Check the Demo OTP banner.' };
    }

    try {
      const res = await api.register(pendingOtpSession.payload);
      setAuthToken(res.access_token);
      setUser(res.user);
      setPendingOtpSession(null);
      await refreshAuthenticatedData();
      showToast('Account verified and created successfully!');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || 'Registration failed.' };
    }
  };

  const resetPasswordMock = async (email, newPassword) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      await api.resetPassword({ email: cleanEmail, newPassword });
      showToast('Password updated. You may now sign in.');
      return { ok: true };
    } catch (err) {
      showToast(err.message || 'Could not reset password.', 'error');
      return { ok: false, error: err.message };
    }
  };

  const updateProfile = async (updates) => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    try {
      const updatedUser = await api.updateProfile(updates);
      setUser(updatedUser);
      showToast('Profile details saved.');
      return { ok: true };
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
      return { ok: false, error: err.message };
    }
  };

  const uploadProfilePhoto = async (fileOrBlob, filename) => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    try {
      const updatedUser = await api.uploadProfilePhoto(fileOrBlob, filename);
      setUser(updatedUser);
      showToast('Profile photo saved.');
      return { ok: true, user: updatedUser };
    } catch (err) {
      showToast(err.message || 'Failed to upload profile photo.', 'error');
      return { ok: false, error: err.message };
    }
  };

  const removeProfilePhoto = async () => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    try {
      const updatedUser = await api.removeProfilePhoto();
      setUser(updatedUser);
      showToast('Profile photo removed.', 'info');
      return { ok: true, user: updatedUser };
    } catch (err) {
      showToast(err.message || 'Failed to remove profile photo.', 'error');
      return { ok: false, error: err.message };
    }
  };

  const logout = async () => {
    if (getAuthToken()) {
      try {
        await api.logout();
      } catch {
        // Ignore network errors during logout cleanup
      }
    }
    setAuthToken('');
    setUser(null);
    setRemoteStats(null);
    showToast('You have been logged out.', 'info');
  };

  const logoutAllDevices = async () => {
    await api.logoutAllDevices();
    setAuthToken('');
    setUser(null);
    setRemoteStats(null);
    showToast('Logged out from all active devices.', 'info');
  };

  const isInReadingList = (bookId) => readingList.some((item) => item.bookId === bookId);

  const toggleReadingList = async (bookId) => {
    const book = books.find((b) => b.id === bookId);
    const alreadySaved = isInReadingList(bookId);

    try {
      if (alreadySaved) {
        if (getAuthToken()) {
          await api.removeFromReadingList(bookId);
        }
        setReadingList((prev) => prev.filter((item) => item.bookId !== bookId));
        showToast(`Removed "${book?.title || 'Book'}" from Reading List.`, 'info');
      } else {
        let created = {
          bookId,
          status: 'Want to Read',
          addedAt: new Date().toISOString().slice(0, 10),
        };
        if (getAuthToken()) {
          created = await api.addToReadingList(bookId, 'Want to Read');
        }
        setReadingList((prev) => [created, ...prev]);
        showToast(`Added "${book?.title || 'Book'}" to Reading List.`);
      }
      if (getAuthToken()) {
        const stats = await api.getDashboardStats();
        setRemoteStats(stats);
      }
    } catch (err) {
      showToast(err.message || 'Unable to update reading list.', 'error');
    }
  };

  const updateReadingStatus = async (bookId, status) => {
    try {
      if (getAuthToken()) {
        await api.updateReadingStatus(bookId, status);
      }
      setReadingList((prev) =>
        prev.map((item) => (item.bookId === bookId ? { ...item, status } : item))
      );
      showToast(`Reading status updated to "${status}".`);
    } catch (err) {
      showToast(err.message || 'Unable to update status.', 'error');
    }
  };

  const addSearchHistory = (query) => {
    const clean = (query || '').trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== clean.toLowerCase());
      return [clean, ...filtered].slice(0, 10);
    });
  };

  const clearSearchHistory = () => {
    setSearchHistory([]);
    showToast('Search history cleared.', 'info');
  };

  const recordBookView = async (bookId) => {
    setViewedBookIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
    if (getAuthToken()) {
      try {
        await api.recordBookView(bookId);
        const stats = await api.getDashboardStats();
        setRemoteStats(stats);
      } catch {
        // ignore background stat sync error
      }
    }
  };

  const toggleInterest = async (tag) => {
    const nextInterests = userInterests.includes(tag)
      ? userInterests.filter((t) => t !== tag)
      : [...userInterests, tag];
    setUserInterests(nextInterests);

    if (getAuthToken()) {
      try {
        const updated = await api.updateProfile({ interests: nextInterests });
        setUser(updated);
      } catch {
        // ignore background preference sync error
      }
    }
  };

  const dashboardStats = remoteStats || {
    totalBooks: 12480,
    availableBooks: 9736,
    booksViewed: 142 + viewedBookIds.length,
    savedBooks: Math.max(0, 28 + (readingList.length - INITIAL_READING_LIST.length)),
  };

  const getRememberedEmail = () => localStorage.getItem(STORAGE_KEYS.REMEMBERED_EMAIL) || '';

  return (
    <LibraryContext.Provider
      value={{
        user,
        books,
        allowedDomains,
        updateAllowedDomains,
        pendingOtpSession,
        readingList,
        searchHistory,
        viewedBookIds,
        userInterests,
        dashboardStats,
        toasts,
        dismissToast,
        showToast,
        signIn,
        startRegistrationOtp,
        regenerateOtp,
        verifySignupOtp,
        resetPasswordMock,
        updateProfile,
        uploadProfilePhoto,
        removeProfilePhoto,
        logout,
        logoutAllDevices,
        isInReadingList,
        toggleReadingList,
        updateReadingStatus,
        addSearchHistory,
        clearSearchHistory,
        recordBookView,
        toggleInterest,
        getRememberedEmail,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
