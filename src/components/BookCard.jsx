import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Star, MapPin, ArrowUpRight } from 'lucide-react';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';
import { useLibrary } from '../context/LibraryContext';

export default function BookCard({
  book,
  reason,
  badgeText,
  compact = false,
  showShelfLink = true,
}) {
  const { isInReadingList, toggleReadingList } = useLibrary();
  const saved = isInReadingList(book.id);
  const available = book.availableCopies > 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:border-[#365B7D]/40 hover:shadow-md">
      <div className="flex gap-4 p-4">
        <Link
          to={`/books/${book.id}`}
          className="shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 shadow-xs"
        >
          <img
            src={getBookCoverUrl(book)}
            alt={`${book.title} cover`}
            className={compact ? 'h-32 w-24 object-cover' : 'h-36 w-26 object-cover'}
            loading="lazy"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center rounded bg-[#1E3557]/8 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#1E3557]">
                {book.category}
              </span>
              {badgeText ? (
                <span className="inline-flex items-center rounded bg-[#B79555]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8C6D32]">
                  {badgeText}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#263238]">
                  <Star className="h-3.5 w-3.5 fill-[#B79555] text-[#B79555]" />
                  {book.rating.toFixed(1)}
                </span>
              )}
            </div>

            <Link
              to={`/books/${book.id}`}
              className="line-clamp-2 font-serif text-[15px] font-semibold leading-snug text-[#1E3557] transition-colors group-hover:text-[#365B7D]"
            >
              {book.title}
            </Link>
            <p className="mt-1 truncate text-xs text-[#68737D]">{book.author}</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                available
                  ? 'bg-[#527C78]/12 text-[#3B5E5A]'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {available ? `Available (${book.availableCopies}/${book.totalCopies})` : 'Checked Out'}
            </span>
            <span className="text-[11px] text-[#68737D]">{book.difficulty}</span>
          </div>
        </div>
      </div>

      {reason && (
        <div className="border-t border-slate-100 bg-[#F5F6F4]/70 px-4 py-2.5 text-xs leading-relaxed text-[#263238]">
          <span className="font-semibold text-[#365B7D]">Why matched: </span>
          {reason}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 px-4 py-2.5">
        {showShelfLink ? (
          <Link
            to={`/qr-shelf-finder?bookId=${book.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#68737D] hover:text-[#1E3557]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#527C78]" />
            {book.shelfLocation.block}, {book.shelfLocation.rack}
          </Link>
        ) : (
          <span className="text-xs font-medium text-[#68737D]">
            {book.edition} • {book.year}
          </span>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleReadingList(book.id)}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              saved
                ? 'bg-[#1E3557] text-white'
                : 'border border-slate-200 bg-white text-[#263238] hover:border-[#365B7D] hover:text-[#1E3557]'
            }`}
            title={saved ? 'Remove from Reading List' : 'Save to Reading List'}
          >
            {saved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                Save
              </>
            )}
          </button>

          <Link
            to={`/books/${book.id}`}
            className="inline-flex items-center gap-1 rounded-md bg-[#F5F6F4] px-2.5 py-1.5 text-xs font-semibold text-[#1E3557] hover:bg-[#365B7D] hover:text-white transition-colors"
          >
            Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
