import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Settings2, AlertCircle, Sparkles } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useLibrary } from '../context/LibraryContext';
import { validateCollegeEmail } from '../config/authConfig';

export default function SignInPage() {
  const navigate = useNavigate();
  const { signIn, allowedDomains, updateAllowedDomains, getRememberedEmail } = useLibrary();

  const remembered = getRememberedEmail();
  const [email, setEmail] = useState(remembered || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showDomainConfig, setShowDomainConfig] = useState(false);
  const [domainInput, setDomainInput] = useState(allowedDomains.join(', '));

  const handleSaveDomains = () => {
    const parsed = domainInput
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    if (parsed.length > 0) {
      updateAllowedDomains(parsed);
      setShowDomainConfig(false);
    }
  };

  const fillDemoAccount = () => {
    setEmail('alex.morgan@university.edu');
    setPassword('Library@2026');
    setErrors({});
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextErrors = {};

    const emailCheck = validateCollegeEmail(email, allowedDomains);
    if (!emailCheck.valid) {
      nextErrors.email = emailCheck.message;
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const result = await signIn({ email, password, rememberMe });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <AuthShell
      title="Sign In to Smart Library"
      subtitle="Access personalized recommendations, semantic book search, and shelf navigation."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* College Email */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="signin-email" className="text-xs font-semibold text-[#263238]">
              College Email
            </label>
            <button
              type="button"
              onClick={() => setShowDomainConfig((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#365B7D] hover:text-[#1E3557]"
            >
              <Settings2 className="h-3 w-3" />
              Configure Domains
            </button>
          </div>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68737D]" />
            <input
              id="signin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm text-[#263238] outline-none transition-colors focus:border-[#365B7D] ${
                errors.email ? 'border-red-400' : 'border-slate-300'
              }`}
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        {/* Configurable Domain Validation Box */}
        {showDomainConfig && (
          <div className="rounded-lg border border-slate-200 bg-[#F5F6F4] p-3 text-xs">
            <p className="font-semibold text-[#1E3557]">Allowed College Email Domains (Demo Config)</p>
            <p className="mt-0.5 text-[11px] text-[#68737D]">
              Comma-separated suffixes or domains (e.g. university.edu, edu, edu.in, ac.in):
            </p>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#263238]"
              />
              <button
                type="button"
                onClick={handleSaveDomains}
                className="rounded bg-[#1E3557] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#365B7D]"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Password */}
        <div>
          <label htmlFor="signin-password" className="mb-1.5 block text-xs font-semibold text-[#263238]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68737D]" />
            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-10 text-sm text-[#263238] outline-none transition-colors focus:border-[#365B7D] ${
                errors.password ? 'border-red-400' : 'border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#68737D] hover:text-[#1E3557]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>

        {/* Remember Me + Forgot Password */}
        <div className="flex items-center justify-between text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-[#263238]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1E3557] focus:ring-[#365B7D]"
            />
            <span>Remember Me</span>
          </label>
          <Link to="/forgot-password" className="font-medium text-[#365B7D] hover:text-[#1E3557]">
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#365B7D]"
        >
          Sign In
        </button>

        {/* Quick Demo Helper */}
        <div className="rounded-lg border border-[#B79555]/40 bg-[#B79555]/8 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#1E3557] flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[#B79555]" />
                Demo Student Account
              </p>
              <p className="mt-0.5 text-[11px] text-[#68737D]">
                alex.morgan@university.edu • Library@2026
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoAccount}
              className="shrink-0 rounded-md border border-[#1E3557] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1E3557] hover:bg-[#1E3557] hover:text-white transition-colors"
            >
              Auto-Fill Demo
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 text-center text-xs text-[#68737D]">
          New to the university library portal?{' '}
          <Link to="/signup" className="font-semibold text-[#1E3557] hover:text-[#365B7D]">
            Create Account
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
