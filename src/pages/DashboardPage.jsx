import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  BookCheck,
  Eye,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import libraryBanner from '../assets/library-banner.jpg';
import { useLibrary } from '../context/LibraryContext';
import BookCard from '../components/BookCard';

export default function DashboardPage() {
  const { books, dashboardStats, addSearchHistory } = useLibrary();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const popularBooks = books.filter((b) => b.isPopular).slice(0, 6);

  const handleBannerSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      addSearchHistory(trimmed);
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
  };

  const statCards = [
    {
      label: 'Total Books',
      value: dashboardStats.totalBooks.toLocaleString(),
      icon: BookOpen,
      accentBg: 'bg-[#1E3557]/10',
      accentText: 'text-[#1E3557]',
    },
    {
      label: 'Available Books',
      value: dashboardStats.availableBooks.toLocaleString(),
      icon: BookCheck,
      accentBg: 'bg-[#527C78]/15',
      accentText: 'text-[#527C78]',
    },
    {
      label: 'Books Viewed',
      value: dashboardStats.booksViewed.toLocaleString(),
      icon: Eye,
      accentBg: 'bg-[#365B7D]/12',
      accentText: 'text-[#365B7D]',
    },
    {
      label: 'My Saved Books',
      value: dashboardStats.savedBooks.toLocaleString(),
      icon: Bookmark,
      accentBg: 'bg-[#B79555]/18',
      accentText: 'text-[#8C6D32]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Enlarged Welcome Banner with Books Clearly Visible on the RIGHT */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#1E3557] shadow-sm">
        <div className="relative flex min-h-[320px] items-center sm:min-h-[360px]">
          <img
            src={libraryBanner}
            alt="Classic university library mahogany bookshelves"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* Left-focused scrim so white typography pops while keeping right bookshelves sharp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(30,53,87,0.96) 0%, rgba(30,53,87,0.88) 44%, rgba(30,53,87,0.38) 70%, rgba(30,53,87,0.08) 100%)',
            }}
          />

          <div className="relative z-10 flex w-full max-w-2xl flex-col justify-center px-6 py-12 sm:px-10 sm:py-14">
            <span className="mb-3 inline-flex w-fit items-center rounded-full border border-[#B79555]/50 bg-[#1E3557]/75 px-3 py-1 text-xs font-semibold tracking-wide text-[#F2D59B]">
              Discover Smarter. Read Better. Learn More.
            </span>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome to Your Smart Library
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Discover books, explore knowledge, and make learning smarter.
            </p>

            {/* Large Functional Search Bar */}
            <form onSubmit={handleBannerSearch} className="mt-7">
              <div className="flex flex-col gap-2 rounded-xl bg-white p-1.5 shadow-md sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center">
                  <Search className="pointer-events-none absolute left-3.5 h-5 w-5 text-[#68737D]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by title, author, subject, or ask in natural language..."
                    aria-label="Search library books"
                    className="w-full rounded-lg py-3 pl-11 pr-3 text-sm text-[#263238] placeholder-[#68737D] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3557] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D]"
                >
                  <Search className="h-4 w-4" />
                  Search Library
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* EXACTLY FOUR Statistic Cards */}
      <section aria-label="Library Statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#68737D]">
                  {card.label}
                </p>
                <p className="mt-1.5 font-serif text-2xl font-bold text-[#1E3557]">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.accentBg} ${card.accentText}`}
              >
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Popular Books ONLY */}
      <section className="space-y-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#1E3557]">Popular Books</h3>
            <p className="text-xs text-[#68737D]">
              Most borrowed and highest-rated academic textbooks across campus.
            </p>
          </div>
          <Link
            to="/search?sort=rating"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#365B7D] hover:text-[#1E3557]"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {popularBooks.map((book) => (
            <BookCard key={book.id} book={book} showShelfLink={false} />
          ))}
        </div>
      </section>
    </div>
  );
}
