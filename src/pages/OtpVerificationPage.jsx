import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, RefreshCw, AlertCircle, Info } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useLibrary } from '../context/LibraryContext';

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const { pendingOtpSession, verifySignupOtp, regenerateOtp } = useLibrary();

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(25);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!pendingOtpSession) {
    return (
      <AuthShell
        title="OTP Verification Demo"
        subtitle="No pending registration verification found."
      >
        <div className="space-y-4 text-sm text-[#68737D]">
          <p>Please complete the registration form first to trigger the 6-digit OTP demo.</p>
          <Link
            to="/signup"
            className="inline-flex w-full items-center justify-center rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white hover:bg-[#365B7D]"
          >
            Go to Create Account
          </Link>
        </div>
      </AuthShell>
    );
  }

  const handleDigitChange = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    setError('');
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleAutoFillOtp = () => {
    setDigits(pendingOtpSession.code.split(''));
    setError('');
  };

  const handleResend = () => {
    regenerateOtp();
    setCooldown(25);
    setDigits(['', '', '', '', '', '']);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const entered = digits.join('');
    if (entered.length !== 6) {
      setError('Please enter all 6 digits.');
      return;
    }
    const result = await verifySignupOtp(entered);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <AuthShell
      title="Verify College Email (OTP Demo)"
      subtitle={`Enter the 6-digit verification code sent to ${pendingOtpSession.email}`}
    >
      <div className="space-y-5">
        {/* Simulated OTP Banner */}
        <div className="rounded-lg border border-[#B79555]/50 bg-[#B79555]/10 p-3.5 text-xs">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6D32]" />
            <div className="flex-1">
              <p className="font-semibold text-[#1E3557]">
                Simulated 6-Digit OTP Verification Demo
              </p>
              <p className="mt-1 text-[#263238]">
                No external email server is connected. Your demo OTP code is:{' '}
                <span className="rounded bg-[#1E3557] px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-white">
                  {pendingOtpSession.code}
                </span>
              </p>
              <button
                type="button"
                onClick={handleAutoFillOtp}
                className="mt-2 font-semibold text-[#365B7D] underline hover:text-[#1E3557]"
              >
                Auto-fill demo OTP
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-between gap-2" onPaste={handlePaste}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                aria-label={`OTP digit ${idx + 1}`}
                className="h-12 w-11 rounded-lg border border-slate-300 bg-white text-center font-mono text-lg font-bold text-[#1E3557] outline-none transition-colors focus:border-[#365B7D] focus:ring-2 focus:ring-[#365B7D]/20 sm:w-12"
              />
            ))}
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D]"
          >
            <ShieldCheck className="h-4 w-4" />
            Verify &amp; Enter Dashboard
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs">
          <button
            type="button"
            disabled={cooldown > 0}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 font-medium text-[#365B7D] disabled:text-[#68737D]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend Demo OTP'}
          </button>
          <Link to="/signup" className="text-[#68737D] hover:text-[#1E3557]">
            Edit Details
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
