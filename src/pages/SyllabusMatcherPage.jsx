import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Upload,
  Sparkles,
  CheckCircle2,
  BookOpen,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import { PRESET_SYLLABI, analyzeCustomSyllabus } from '../data/syllabusData';
import { useLibrary } from '../context/LibraryContext';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';

export default function SyllabusMatcherPage() {
  const { books, showToast } = useLibrary();

  const [selectedPresetId, setSelectedPresetId] = useState(PRESET_SYLLABI[0].id);
  const [subject, setSubject] = useState(PRESET_SYLLABI[0].subject);
  const [topicsText, setTopicsText] = useState(PRESET_SYLLABI[0].rawText);
  const [uploadedFileName, setUploadedFileName] = useState(PRESET_SYLLABI[0].fileName);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(PRESET_SYLLABI[0].units);
  const [error, setError] = useState('');

  const handleLoadPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setSubject(preset.subject);
    setTopicsText(preset.rawText);
    setUploadedFileName(preset.fileName);
    setAnalysisResult(preset.units);
    setError('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setSelectedPresetId('custom');
    setError('');

    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const content = String(evt.target?.result || '');
        if (content.trim()) setTopicsText(content);
      };
      reader.readAsText(file);
    } else {
      // Simulated PDF text extraction demo
      const inferredSubject = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ');
      if (!subject.trim()) setSubject(inferredSubject);
      showToast(`Loaded "${file.name}" for simulated syllabus parsing.`);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    if (!subject.trim() && !topicsText.trim()) {
      setError('Please enter a subject name or syllabus unit topics to analyze.');
      return;
    }
    setError('');
    setIsAnalyzing(true);

    setTimeout(() => {
      const matchingPreset = PRESET_SYLLABI.find(
        (p) =>
          p.id === selectedPresetId &&
          p.rawText.trim() === topicsText.trim() &&
          p.subject.trim() === subject.trim()
      );
      if (matchingPreset) {
        setAnalysisResult(matchingPreset.units);
      } else {
        setAnalysisResult(analyzeCustomSyllabus(subject, topicsText, books));
      }
      setIsAnalyzing(false);
      showToast('Syllabus unit analysis complete (Demo).');
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[#B79555]/15 px-3 py-0.5 text-[11px] font-semibold text-[#8C6D32]">
            <Sparkles className="h-3.5 w-3.5" />
            Simulated Syllabus Analysis Demo
          </div>
          <h2 className="font-serif text-xl font-bold text-[#1E3557]">
            Course Syllabus Book Matcher
          </h2>
          <p className="mt-1 text-xs text-[#68737D]">
            Upload a course syllabus PDF or paste unit-wise topics to map textbooks to every unit.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_SYLLABI.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedPresetId === preset.id
                  ? 'bg-[#1E3557] text-white'
                  : 'border border-slate-200 bg-[#F5F6F4] text-[#263238] hover:border-[#365B7D]'
              }`}
            >
              {preset.code}: {preset.subject.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form + Upload Interface */}
      <form
        onSubmit={handleAnalyze}
        className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-5">
          <div>
            <label htmlFor="syl-subject" className="mb-1.5 block text-xs font-semibold text-[#263238]">
              Course Subject Name
            </label>
            <input
              id="syl-subject"
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setSelectedPresetId('custom');
              }}
              placeholder="e.g. Data Structures & Algorithms"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#263238]">
              Upload Syllabus PDF / TXT (Demo Parser)
            </span>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-[#F5F6F4]/70 px-4 py-6 text-center transition-colors hover:border-[#365B7D] hover:bg-white">
              <Upload className="h-7 w-7 text-[#365B7D]" />
              <span className="mt-2 text-xs font-semibold text-[#1E3557]">
                Click to upload syllabus PDF
              </span>
              <span className="mt-1 text-[11px] text-[#68737D]">
                Supports .pdf or .txt (simulated extraction)
              </span>
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {uploadedFileName && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#527C78]/30 bg-[#527C78]/10 px-3 py-2 text-xs text-[#263238]">
                <FileText className="h-4 w-4 text-[#527C78]" />
                <span className="truncate font-medium">{uploadedFileName}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
          <div>
            <label htmlFor="syl-topics" className="mb-1.5 block text-xs font-semibold text-[#263238]">
              Unit-Wise Syllabus Topics (One unit per line)
            </label>
            <textarea
              id="syl-topics"
              rows={7}
              value={topicsText}
              onChange={(e) => {
                setTopicsText(e.target.value);
                setSelectedPresetId('custom');
              }}
              placeholder="Unit 1: Recursion, Arrays, Linked Lists..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs leading-relaxed text-[#263238] outline-none focus:border-[#365B7D]"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#B79555]" />
              {isAnalyzing ? 'Analyzing Syllabus Units…' : 'Analyze Syllabus'}
            </button>
          </div>
        </div>
      </form>

      {/* Unit-wise Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold text-[#1E3557]">
            Unit-Wise Textbook Recommendations ({analysisResult.length} Units)
          </h3>
          <span className="text-xs text-[#68737D]">Subject: {subject || 'Custom Syllabus'}</span>
        </div>

        <div className="space-y-4">
          {analysisResult.map((unit) => (
            <div
              key={unit.unitNumber}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-block rounded bg-[#1E3557] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {unit.unitNumber}
                  </span>
                  <h4 className="mt-1.5 font-serif text-base font-bold text-[#1E3557]">
                    {unit.title}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {unit.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-slate-200 bg-[#F5F6F4] px-2.5 py-0.5 text-[11px] font-medium text-[#263238]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {unit.matchedBooks.map((match) => {
                  const book = books.find((b) => b.id === match.bookId);
                  if (!book) return null;
                  const available = book.availableCopies > 0;
                  return (
                    <div
                      key={book.id}
                      className="flex gap-3.5 rounded-lg border border-slate-200 bg-[#F5F6F4]/50 p-3.5"
                    >
                      <Link to={`/books/${book.id}`} className="shrink-0">
                        <img
                          src={getBookCoverUrl(book)}
                          alt={book.title}
                          className="h-24 w-18 rounded border border-slate-200 object-cover"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded bg-[#B79555]/20 px-2 py-0.5 text-[11px] font-bold text-[#8C6D32]">
                              <CheckCircle2 className="h-3 w-3" />
                              {match.matchPercent}% Match
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                available ? 'text-[#527C78]' : 'text-amber-700'
                              }`}
                            >
                              {available
                                ? `Available (${book.availableCopies})`
                                : 'Checked Out'}
                            </span>
                          </div>
                          <Link
                            to={`/books/${book.id}`}
                            className="mt-1 block truncate font-serif text-sm font-bold text-[#1E3557] hover:text-[#365B7D]"
                          >
                            {book.title}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-[#68737D]">{match.reason}</p>
                        </div>

                        <div className="mt-2 flex items-center gap-3 text-[11px]">
                          <Link
                            to={`/books/${book.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#365B7D] hover:text-[#1E3557]"
                          >
                            <BookOpen className="h-3 w-3" />
                            View Book
                          </Link>
                          <Link
                            to={`/qr-shelf-finder?bookId=${book.id}`}
                            className="inline-flex items-center gap-1 font-medium text-[#527C78] hover:text-[#1E3557]"
                          >
                            <MapPin className="h-3 w-3" />
                            {book.shelfLocation.block}, {book.shelfLocation.rack}
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
