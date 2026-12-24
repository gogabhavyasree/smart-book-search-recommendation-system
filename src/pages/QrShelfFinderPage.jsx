import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  QrCode,
  Search,
  MapPin,
  ScanLine,
  Layers,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import QrCodeSvg from '../components/QrCodeSvg';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';
import { api } from '../services/api';

const LIBRARY_BLOCKS = [
  { id: 'Block A', title: 'Block A — CS, OS & DSA', racks: ['Rack 01', 'Rack 02', 'Rack 03', 'Rack 04', 'Rack 05'] },
  { id: 'Block B', title: 'Block B — Java, Python & DBMS', racks: ['Rack 01', 'Rack 02', 'Rack 03', 'Rack 06', 'Rack 07'] },
  { id: 'Block C', title: 'Block C — AI, ML & Web Tech', racks: ['Rack 01', 'Rack 02', 'Rack 03', 'Rack 04', 'Rack 05'] },
  { id: 'Block D', title: 'Block D — Mathematics & Electronics', racks: ['Rack 01', 'Rack 02', 'Rack 03', 'Rack 04'] },
];

export default function QrShelfFinderPage() {
  const { books, showToast } = useLibrary();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramId = searchParams.get('bookId');
  const activeSelectionId =
    paramId && books.some((b) => b.id === paramId) ? paramId : books[0]?.id || 'bk-01';
  const selectBook = (id) => setSearchParams({ bookId: id });
  const [searchText, setSearchText] = useState('');
  const [manualBookId, setManualBookId] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [scanActive, setScanActive] = useState(false);

  const filteredBooks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.bookCode.toLowerCase().includes(q)
    );
  }, [books, searchText]);

  const activeBook = books.find((b) => b.id === activeSelectionId) || books[0];

  const handleManualLookup = async (e) => {
    e.preventDefault();
    const clean = manualBookId.trim().toUpperCase();
    if (!clean) {
      setLookupError('Enter a Book ID such as LIB-DSA-101.');
      return;
    }

    try {
      const res = await api.findShelf({ book_code: clean });
      if (res?.book) {
        setLookupError('');
        selectBook(res.book.id);
        showToast(
          `Located ${res.book.title} in ${res.shelfLocation.block}, ${res.shelfLocation.rack}.`
        );
        return;
      }
    } catch {
      // Fall back to local lookup if needed
    }

    const found = books.find(
      (b) => b.bookCode.toUpperCase() === clean || b.id.toUpperCase() === clean
    );
    if (!found) {
      setLookupError(`No book found with ID "${clean}". Try LIB-DSA-101 or LIB-AI-401.`);
      return;
    }
    setLookupError('');
    selectBook(found.id);
    showToast(`Located ${found.title} in ${found.shelfLocation.block}, ${found.shelfLocation.rack}.`);
  };

  const handleSimulateScan = (targetCode) => {
    setScanActive(true);
    setLookupError('');
    setTimeout(() => {
      const code = targetCode || books[Math.floor(Math.random() * books.length)].bookCode;
      const found = books.find((b) => b.bookCode === code) || books[0];
      selectBook(found.id);
      setManualBookId(found.bookCode);
      setScanActive(false);
      showToast(`QR Scan Simulated: ${found.bookCode} (${found.shelfLocation.block})`);
    }, 550);
  };

  const qrPayload = `SMART-LIBRARY|${activeBook.bookCode}|${activeBook.shelfLocation.floor}|${activeBook.shelfLocation.block}|${activeBook.shelfLocation.rack}|${activeBook.shelfLocation.shelf}`;

  return (
    <div className="space-y-6">
      {/* Top Controls: Book Search + Manual ID + Simulated QR Scanner */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Book Search & Manual Book ID Lookup */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1E3557]">
              QR Shelf Finder &amp; Indoor Rack Locator
            </h2>
            <p className="mt-1 text-xs text-[#68737D]">
              Search any volume, enter a physical Book ID, or simulate a shelf QR scan to pinpoint
              its floor, block, rack, and shelf.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#263238]">
                Search Book Catalog
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68737D]" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter by title or code..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#365B7D]"
                />
              </div>
              <select
                value={activeSelectionId}
                onChange={(e) => {
                  selectBook(e.target.value);
                  setLookupError('');
                }}
                aria-label="Select book to locate"
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#263238]"
              >
                {filteredBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookCode} — {b.title}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleManualLookup}>
              <label htmlFor="manual-book-id" className="mb-1.5 block text-xs font-semibold text-[#263238]">
                Manual Book ID Lookup
              </label>
              <div className="flex gap-2">
                <input
                  id="manual-book-id"
                  type="text"
                  value={manualBookId}
                  onChange={(e) => setManualBookId(e.target.value)}
                  placeholder="e.g. LIB-DSA-101"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#365B7D]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#1E3557] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#365B7D]"
                >
                  Find
                </button>
              </div>
              {lookupError && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {lookupError}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['LIB-DSA-101', 'LIB-JAVA-201', 'LIB-AI-401', 'LIB-DBMS-601'].map((sampleId) => (
                  <button
                    key={sampleId}
                    type="button"
                    onClick={() => {
                      setManualBookId(sampleId);
                      const found = books.find((b) => b.bookCode === sampleId);
                      if (found) selectBook(found.id);
                      setLookupError('');
                    }}
                    className="rounded border border-slate-200 bg-[#F5F6F4] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1E3557] hover:border-[#365B7D]"
                  >
                    {sampleId}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Active Book Location Summary */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-[#F5F6F4] p-4 sm:flex-row sm:items-center">
            <img
              src={getBookCoverUrl(activeBook)}
              alt={activeBook.title}
              className="h-24 w-18 shrink-0 rounded border border-slate-200 object-cover"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#1E3557] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  {activeBook.bookCode}
                </span>
                <span className="text-xs font-medium text-[#527C78]">
                  Call No: {activeBook.shelfLocation.callNumber}
                </span>
              </div>
              <h3 className="mt-1 font-serif text-base font-bold text-[#1E3557]">
                {activeBook.title}
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded bg-white px-2.5 py-1.5 border border-slate-200">
                  <span className="block text-[10px] text-[#68737D]">Floor</span>
                  <strong className="text-[#1E3557]">{activeBook.shelfLocation.floor}</strong>
                </div>
                <div className="rounded bg-white px-2.5 py-1.5 border border-slate-200">
                  <span className="block text-[10px] text-[#68737D]">Block</span>
                  <strong className="text-[#1E3557]">{activeBook.shelfLocation.block}</strong>
                </div>
                <div className="rounded bg-white px-2.5 py-1.5 border border-slate-200">
                  <span className="block text-[10px] text-[#68737D]">Rack</span>
                  <strong className="text-[#1E3557]">{activeBook.shelfLocation.rack}</strong>
                </div>
                <div className="rounded bg-white px-2.5 py-1.5 border border-slate-200">
                  <span className="block text-[10px] text-[#68737D]">Shelf</span>
                  <strong className="text-[#1E3557]">{activeBook.shelfLocation.shelf}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* QR Generation & Scanner Interface */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-[#1E3557]" />
              <h3 className="font-serif text-base font-bold text-[#1E3557]">
                Shelf QR Code &amp; Scanner Demo
              </h3>
            </div>
            <span className="rounded bg-[#B79555]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8C6D32]">
              Live QR SVG
            </span>
          </div>

          <div className="my-4 flex flex-col items-center gap-4 sm:flex-row">
            <QrCodeSvg value={qrPayload} size={140} />
            <div className="flex-1 space-y-2 text-xs">
              <p className="font-semibold text-[#1E3557]">Encoded Shelf Tag</p>
              <p className="break-all rounded bg-[#F5F6F4] p-2 font-mono text-[10px] text-[#263238]">
                {qrPayload}
              </p>
              <Link
                to={`/books/${activeBook.id}`}
                className="inline-flex items-center gap-1 font-semibold text-[#365B7D] hover:text-[#1E3557]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Book Details
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-[#F5F6F4] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <ScanLine className={`h-4 w-4 ${scanActive ? 'text-[#B79555]' : 'text-[#365B7D]'}`} />
                <span className="font-semibold text-[#1E3557]">
                  {scanActive ? 'Scanning QR Tag…' : 'QR Camera Scanner (Demo)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSimulateScan()}
                disabled={scanActive}
                className="rounded-lg bg-[#527C78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3f615e] disabled:opacity-60"
              >
                {scanActive ? 'Scanning…' : 'Simulate QR Scan'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Library Floor Layout Map */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#1E3557]" />
            <div>
              <h3 className="font-serif text-lg font-bold text-[#1E3557]">
                Visual Library Floor Layout — {activeBook.shelfLocation.floor}
              </h3>
              <p className="text-xs text-[#68737D]">
                Highlighted marker shows exact Block, Rack, and Shelf position for{' '}
                <strong>{activeBook.title}</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs bg-[#B79555]" />
              Target Rack
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-slate-300 bg-[#F5F6F4]" />
              Standard Rack
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {LIBRARY_BLOCKS.map((block) => {
            const isTargetBlock = activeBook.shelfLocation.block === block.id;
            return (
              <div
                key={block.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isTargetBlock
                    ? 'border-[#1E3557] bg-[#1E3557]/4 ring-2 ring-[#B79555]/40'
                    : 'border-slate-200 bg-[#F5F6F4]/50'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-serif text-sm font-bold text-[#1E3557]">
                    {block.title}
                  </span>
                  {isTargetBlock && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E3557] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <MapPin className="h-3 w-3 text-[#B79555]" />
                      Book Located Here
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {block.racks.map((rack) => {
                    const isTargetRack =
                      isTargetBlock && activeBook.shelfLocation.rack === rack;
                    return (
                      <div
                        key={rack}
                        className={`flex flex-col items-center justify-center rounded-lg border py-3 text-center text-[11px] font-semibold ${
                          isTargetRack
                            ? 'border-[#8C6D32] bg-[#B79555] text-[#1E3557] shadow-sm'
                            : 'border-slate-200 bg-white text-[#68737D]'
                        }`}
                      >
                        <span>{rack}</span>
                        {isTargetRack && (
                          <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1E3557]">
                            <CheckCircle2 className="h-3 w-3" />
                            {activeBook.shelfLocation.shelf}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Entrance / Study Desk Reference Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 bg-[#F5F6F4] px-4 py-2.5 text-xs text-[#68737D]">
          <span>Main Elevator &amp; Stairwell • {activeBook.shelfLocation.floor}</span>
          <span>Quiet Reading Tables (Center Hall)</span>
          <span>Librarian Help Desk &amp; Self-Checkout Kiosk</span>
        </div>
      </div>
    </div>
  );
}
