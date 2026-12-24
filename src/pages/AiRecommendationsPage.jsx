import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, GraduationCap, Flame, Layers, Heart, Info } from 'lucide-react';
import { BOOK_CATEGORIES } from '../data/booksData';
import { DEPARTMENTS } from '../config/authConfig';
import { useLibrary } from '../context/LibraryContext';
import { getPersonalizedRecommendations, getSimilarBooks } from '../utils/semanticSearch';
import { api } from '../services/api';
import BookCard from '../components/BookCard';

export default function AiRecommendationsPage() {
  const { books, user, userInterests, toggleInterest } = useLibrary();

  const [selectedDepartment, setSelectedDepartment] = useState(
    user?.department || DEPARTMENTS[0]
  );
  const [referenceBookId, setReferenceBookId] = useState(books[0]?.id || 'bk-01');
  const [remotePersonalized, setRemotePersonalized] = useState(null);
  const [remoteSimilar, setRemoteSimilar] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .getRecommendations({
        interests: userInterests.join(','),
        limit: 6,
      })
      .then((data) => {
        if (active && Array.isArray(data)) setRemotePersonalized(data);
      })
      .catch(() => {
        if (active) setRemotePersonalized(null);
      });
    return () => {
      active = false;
    };
  }, [userInterests, user?.department]);

  useEffect(() => {
    let active = true;
    if (!referenceBookId) return undefined;
    api
      .getSimilarBooks(referenceBookId, 3)
      .then((data) => {
        if (active && Array.isArray(data)) setRemoteSimilar(data);
      })
      .catch(() => {
        if (active) setRemoteSimilar(null);
      });
    return () => {
      active = false;
    };
  }, [referenceBookId]);

  const personalized = useMemo(
    () => remotePersonalized ?? getPersonalizedRecommendations(books, user, userInterests).slice(0, 6),
    [remotePersonalized, books, user, userInterests]
  );

  const departmentBooks = useMemo(() => {
    const deptKey = selectedDepartment.toLowerCase().split(' ')[0];
    const matches = books.filter(
      (b) =>
        b.department.toLowerCase() === selectedDepartment.toLowerCase() ||
        b.department.toLowerCase().includes(deptKey)
    );
    const list = matches.length >= 3 ? matches : books.slice(0, 3);
    return list.slice(0, 3).map((b) => ({
      ...b,
      reason: `Core curriculum match for ${selectedDepartment} (${b.difficulty} level, ${b.rating}/5 rating).`,
    }));
  }, [books, selectedDepartment]);

  const referenceBook = books.find((b) => b.id === referenceBookId) || books[0];
  const similarBooks = useMemo(
    () => remoteSimilar ?? getSimilarBooks(referenceBook, books, 3),
    [remoteSimilar, referenceBook, books]
  );

  const trendingBooks = useMemo(() => {
    return [...books]
      .filter((b) => b.isPopular)
      .sort((a, b) => b.reviewCount - a.reviewCount)
      .slice(0, 3)
      .map((b) => ({
        ...b,
        reason: `Trending on campus with ${b.reviewCount} student reviews and ${b.rating.toFixed(1)}/5 rating.`,
      }));
  }, [books]);

  const interestBooks = useMemo(() => {
    if (userInterests.length === 0) return [];
    return books
      .filter(
        (b) =>
          userInterests.includes(b.category) ||
          b.subjects.some((s) =>
            userInterests.some((tag) => s.toLowerCase().includes(tag.toLowerCase()))
          )
      )
      .slice(0, 3)
      .map((b) => ({
        ...b,
        reason: `Matches your selected reading interest in ${b.category} & ${b.subjects[0]}.`,
      }));
  }, [books, userInterests]);

  return (
    <div className="space-y-8">
      {/* Banner Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[#B79555]/15 px-3 py-0.5 text-[11px] font-semibold text-[#8C6D32]">
            <Sparkles className="h-3.5 w-3.5" />
            Simulated AI Recommendation Engine (Demo)
          </div>
          <h2 className="font-serif text-xl font-bold text-[#1E3557]">
            Explainable Academic Book Recommendations
          </h2>
          <p className="mt-1 text-xs text-[#68737D]">
            Tailored to your department ({user?.department}), academic year ({user?.yearOfStudy}),
            and selected study interests.
          </p>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-[#F5F6F4] px-3.5 py-2.5 text-xs text-[#263238]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#365B7D]" />
          <span>Every recommendation includes a transparent match explanation.</span>
        </div>
      </div>

      {/* 1. Recommended for You */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#B79555]" />
          <h3 className="font-serif text-lg font-bold text-[#1E3557]">Recommended for You</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {personalized.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              badgeText={`${book.matchPercent}% Match`}
              reason={book.explanation}
            />
          ))}
        </div>
      </section>

      {/* 2. Reading-Interest Recommendations */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#527C78]" />
            <div>
              <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                Reading-Interest Recommendations
              </h3>
              <p className="text-xs text-[#68737D]">
                Toggle subjects below to dynamically update interest-based picks.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {BOOK_CATEGORIES.map((cat) => {
            const active = userInterests.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleInterest(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1E3557] text-white'
                    : 'border border-slate-200 bg-[#F5F6F4] text-[#263238] hover:border-[#365B7D]'
                }`}
              >
                {active ? `✓ ${cat}` : `+ ${cat}`}
              </button>
            );
          })}
        </div>

        {interestBooks.length === 0 ? (
          <p className="rounded-lg bg-[#F5F6F4] p-4 text-xs text-[#68737D]">
            Select at least one interest topic above to see personalized picks.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
            {interestBooks.map((book) => (
              <BookCard key={book.id} book={book} reason={book.reason} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Department-Based Recommendations */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#365B7D]" />
            <h3 className="font-serif text-lg font-bold text-[#1E3557]">
              Department-Based Recommendations
            </h3>
          </div>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            aria-label="Select department"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263238]"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {departmentBooks.map((book) => (
            <BookCard key={book.id} book={book} reason={book.reason} />
          ))}
        </div>
      </section>

      {/* 4. Similar Books Discovery */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#527C78]" />
            <h3 className="font-serif text-lg font-bold text-[#1E3557]">Similar Books</h3>
          </div>
          <select
            value={referenceBookId}
            onChange={(e) => setReferenceBookId(e.target.value)}
            aria-label="Choose a reference book"
            className="max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263238]"
          >
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                Similar to: {b.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {similarBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              badgeText={`${book.similarityScore}% Similar`}
              reason={book.similarityReason}
            />
          ))}
        </div>
      </section>

      {/* 5. Trending Books */}
      <section className="space-y-4 pb-2">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-[#B79555]" />
          <h3 className="font-serif text-lg font-bold text-[#1E3557]">Trending Books</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {trendingBooks.map((book) => (
            <BookCard key={book.id} book={book} badgeText="Trending" reason={book.reason} />
          ))}
        </div>
      </section>
    </div>
  );
}
