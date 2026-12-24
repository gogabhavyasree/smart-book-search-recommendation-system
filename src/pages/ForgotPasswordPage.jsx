import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useLibrary } from '../context/LibraryContext';
import { validateCollegeEmail } from '../config/authConfig';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { allowedDomains, resetPasswordMock } = useLibrary();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleRequestOtp = (e) => {
    e.preventDefault();
    const check = validateCollegeEmail(email, allowedDomains);
    if (!check.valid) {
      setError(check.message);
      return;
    }
    setError('');
    setDemoOtp(String(Math.floor(100000 + Math.random() * 900000)));
    setStep(2);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== demoOtp) {
      setError('Invalid 6-digit OTP code. Use the Demo OTP shown above.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    const res = await resetPasswordMock(email, newPassword);
    if (res && !res.ok) {
      setError(res.error || 'Could not reset password.');
      return;
    }
    setStep(3);
  };

  return (
    <AuthShell
      title="Reset Library Password"
      subtitle="Recover access to your university library account using simulated OTP verification."
    >
      {step === 1 && (
        <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="fp-email" className="mb-1.5 block text-xs font-semibold text-[#263238]">
              Registered College Email
            </label>
            <input
              id="fp-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white hover:bg-[#365B7D]"
          >
            Send 6-Digit Demo OTP
          </button>

          <Link
            to="/login"
            className="flex items-center justify-center gap-1.5 pt-2 text-xs font-medium text-[#365B7D] hover:text-[#1E3557]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-[#B79555]/50 bg-[#B79555]/10 p-3 text-xs">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6D32]" />
            <div>
              <p className="font-semibold text-[#1E3557]">Simulated Recovery OTP Demo</p>
              <p className="mt-0.5 text-[#263238]">
                Demo code for {email}:{' '}
                <span className="rounded bg-[#1E3557] px-2 py-0.5 font-mono font-bold text-white">
                  {demoOtp}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setEnteredOtp(demoOtp)}
                className="mt-1 font-semibold text-[#365B7D] underline"
              >
                Auto-fill OTP
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="fp-otp" className="mb-1 block text-xs font-semibold text-[#263238]">
              6-Digit OTP Code
            </label>
            <input
              id="fp-otp"
              type="text"
              maxLength={6}
              value={enteredOtp}
              onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit code"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <label htmlFor="fp-pass" className="mb-1 block text-xs font-semibold text-[#263238]">
              New Password
            </label>
            <input
              id="fp-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <label htmlFor="fp-confirm" className="mb-1 block text-xs font-semibold text-[#263238]">
              Confirm New Password
            </label>
            <input
              id="fp-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white hover:bg-[#365B7D]"
          >
            Update Password
          </button>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#527C78]/15 text-[#527C78]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="font-serif text-lg font-bold text-[#1E3557]">Password Updated (Demo)</h3>
          <p className="text-xs text-[#68737D]">
            Your university library password has been reset. You can now sign in with your new
            credentials.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white hover:bg-[#365B7D]"
          >
            Return to Sign In
          </button>
        </div>
      )}
    </AuthShell>
  );
}
