import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useLibrary } from '../context/LibraryContext';
import {
  DEPARTMENTS,
  ROLES,
  YEARS_OF_STUDY,
  validateCollegeEmail,
} from '../config/authConfig';

export default function SignUpPage() {
  const navigate = useNavigate();
  const { allowedDomains, startRegistrationOtp } = useLibrary();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    institutionId: '',
    department: DEPARTMENTS[0],
    role: ROLES[0],
    yearOfStudy: YEARS_OF_STUDY[2],
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const nextErrors = {};

    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    const emailCheck = validateCollegeEmail(form.email, allowedDomains);
    if (!emailCheck.valid) {
      nextErrors.email = emailCheck.message;
    }

    if (!form.institutionId.trim() || form.institutionId.trim().length < 4) {
      nextErrors.institutionId = 'Valid Student/Faculty ID is required (min 4 chars).';
    }

    if (!form.password || form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      nextErrors.password = 'Include at least one letter and one number.';
    }

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const res = startRegistrationOtp(form);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    navigate('/verify-otp');
  };

  return (
    <AuthShell
      title="Create Library Account"
      subtitle="Register with your official college email to verify your academic identity."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label htmlFor="signup-name" className="mb-1 block text-xs font-semibold text-[#263238]">
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            value={form.fullName}
            onChange={(e) => handleChange('fullName', e.target.value)}
            placeholder="e.g. Priya Sharma"
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#365B7D] ${
              errors.fullName ? 'border-red-400' : 'border-slate-300'
            }`}
          />
          {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-1 block text-xs font-semibold text-[#263238]">
            College Email
          </label>
          <input
            id="signup-email"
            type="email"
            value={form.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="name@university.edu"
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#365B7D] ${
              errors.email ? 'border-red-400' : 'border-slate-300'
            }`}
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-id" className="mb-1 block text-xs font-semibold text-[#263238]">
              Student / Faculty ID
            </label>
            <input
              id="signup-id"
              type="text"
              value={form.institutionId}
              onChange={(e) => handleChange('institutionId', e.target.value)}
              placeholder="e.g. STU-2026-104"
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#365B7D] ${
                errors.institutionId ? 'border-red-400' : 'border-slate-300'
              }`}
            />
            {errors.institutionId && (
              <p className="mt-1 text-xs text-red-600">{errors.institutionId}</p>
            )}
          </div>

          <div>
            <label htmlFor="signup-role" className="mb-1 block text-xs font-semibold text-[#263238]">
              Role
            </label>
            <select
              id="signup-role"
              value={form.role}
              onChange={(e) => handleChange('role', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-dept" className="mb-1 block text-xs font-semibold text-[#263238]">
              Department
            </label>
            <select
              id="signup-dept"
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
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
            <label htmlFor="signup-year" className="mb-1 block text-xs font-semibold text-[#263238]">
              Year of Study
            </label>
            <select
              id="signup-year"
              value={form.role === 'Faculty' ? 'Faculty / Lecturer' : form.yearOfStudy}
              disabled={form.role === 'Faculty'}
              onChange={(e) => handleChange('yearOfStudy', e.target.value)}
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-pass" className="mb-1 block text-xs font-semibold text-[#263238]">
              Password
            </label>
            <div className="relative">
              <input
                id="signup-pass"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Min 8 chars"
                className={`w-full rounded-lg border px-3 py-2 pr-9 text-sm outline-none focus:border-[#365B7D] ${
                  errors.password ? 'border-red-400' : 'border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68737D]"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
          </div>

          <div>
            <label htmlFor="signup-confirm" className="mb-1 block text-xs font-semibold text-[#263238]">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="signup-confirm"
                type={showConfirm ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                placeholder="Repeat password"
                className={`w-full rounded-lg border px-3 py-2 pr-9 text-sm outline-none focus:border-[#365B7D] ${
                  errors.confirmPassword ? 'border-red-400' : 'border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68737D]"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="mt-2 w-full rounded-lg bg-[#1E3557] py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#365B7D]"
        >
          Continue to 6-Digit OTP Verification
        </button>

        <div className="border-t border-slate-200 pt-3 text-center text-xs text-[#68737D]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#1E3557] hover:text-[#365B7D]">
            Sign In
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
