import React from 'react';
import { BookOpen, ShieldCheck, GraduationCap } from 'lucide-react';
import libraryBanner from '../assets/library-banner.jpg';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F5F6F4] flex flex-col lg:flex-row">
      {/* Left Brand / University Library Panel */}
      <div className="relative hidden lg:flex lg:w-[44%] flex-col justify-between overflow-hidden bg-[#1E3557] p-10 text-white">
        <img
          src={libraryBanner}
          alt="University Library Bookshelves"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#B79555] text-[#1E3557] shadow-sm">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <span className="block font-serif text-lg font-bold tracking-tight">
                Smart Book Search &amp; Recommendation System
              </span>
              <span className="text-xs font-medium text-[#E5CFA0]">
                Discover Smarter. Read Better. Learn More.
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B79555]/40 bg-[#1E3557]/80 px-3.5 py-1 text-xs font-medium text-[#E5CFA0]">
            <GraduationCap className="h-4 w-4" />
            University Academic Library Portal
          </div>
          <h2 className="font-serif text-3xl font-bold leading-snug text-white">
            Intelligent academic discovery built for modern university scholarship.
          </h2>
          <p className="text-sm leading-relaxed text-slate-200">
            Search across 12,480 curated textbooks using natural-language queries, match course
            syllabi unit-by-unit, locate physical racks via QR shelf maps, and uncover library
            collection gaps.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-lg border border-white/15 bg-white/8 p-3.5">
              <p className="font-serif text-xl font-bold text-[#E5CFA0]">12,480</p>
              <p className="mt-0.5 text-xs text-slate-200">Indexed Academic Books</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/8 p-3.5">
              <p className="font-serif text-xl font-bold text-[#E5CFA0]">10+</p>
              <p className="mt-0.5 text-xs text-slate-200">Core Engineering &amp; CS Disciplines</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="h-4 w-4 text-[#B79555]" />
          <span>Demo Mode: Simulated University Authentication &amp; LocalStorage Persistence</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1E3557] text-[#B79555]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-base font-bold text-[#1E3557]">
                Smart Book Search System
              </p>
              <p className="text-xs text-[#68737D]">Discover Smarter. Read Better. Learn More.</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <h1 className="font-serif text-2xl font-bold text-[#1E3557]">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm text-[#68737D]">{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
