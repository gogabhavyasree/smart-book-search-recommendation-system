import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import Layout from './components/Layout';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import OtpVerificationPage from './pages/OtpVerificationPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import SearchBooksPage from './pages/SearchBooksPage';
import AiRecommendationsPage from './pages/AiRecommendationsPage';
import SyllabusMatcherPage from './pages/SyllabusMatcherPage';
import QrShelfFinderPage from './pages/QrShelfFinderPage';
import AiLibraryAssistantPage from './pages/AiLibraryAssistantPage';
import ReadingListPage from './pages/ReadingListPage';
import BookDetailsPage from './pages/BookDetailsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { user } = useLibrary();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicAuthRoute({ children }) {
  const { user } = useLibrary();
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* First page is a professional Sign In page */}
      <Route
        path="/"
        element={
          <PublicAuthRoute>
            <SignInPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicAuthRoute>
            <SignInPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicAuthRoute>
            <SignUpPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/verify-otp"
        element={
          <PublicAuthRoute>
            <OtpVerificationPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicAuthRoute>
            <ForgotPasswordPage />
          </PublicAuthRoute>
        }
      />

      {/* Authenticated University Library Shell */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/search" element={<SearchBooksPage />} />
        <Route path="/recommendations" element={<AiRecommendationsPage />} />
        <Route path="/syllabus-matcher" element={<SyllabusMatcherPage />} />
        <Route path="/qr-shelf-finder" element={<QrShelfFinderPage />} />
        <Route path="/ai-assistant" element={<AiLibraryAssistantPage />} />
        <Route path="/reading-list" element={<ReadingListPage />} />
        <Route path="/books/:id" element={<BookDetailsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <LibraryProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </LibraryProvider>
  );
}
