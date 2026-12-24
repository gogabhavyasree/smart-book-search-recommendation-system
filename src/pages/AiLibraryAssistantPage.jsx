import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Bot,
  User as UserIcon,
  Sparkles,
  Trash2,
  MapPin,
  Bookmark,
  BookmarkCheck,
  ArrowUpRight,
  Star,
  Info,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';
import { CHAT_SUGGESTED_QUESTIONS } from '../utils/aiAssistantEngine';
import { api } from '../services/api';

const CONVERSATION_ID_KEY = 'sbs_ai_conversation_id';

function createWelcomeMessage(user) {
  const firstName = user?.fullName?.split(' ')[0] || 'Reader';
  return {
    id: 'msg-welcome',
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: `Hello ${firstName}! Welcome to the **AI Library Assistant** powered by Google Gemini and your PostgreSQL library catalog. Ask me to recommend books by skill level, prepare for exams, compare titles, or check live shelf availability.`,
    bookIds: [],
    books: [],
  };
}

function renderFormattedText(text) {
  return text.split('\n').map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-semibold text-[#1E3557]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function AiLibraryAssistantPage() {
  const { user, books, isInReadingList, toggleReadingList, showToast } = useLibrary();

  const [conversationId, setConversationId] = useState(() => {
    try {
      return localStorage.getItem(CONVERSATION_ID_KEY) || '';
    } catch {
      return '';
    }
  });
  const [messages, setMessages] = useState([createWelcomeMessage(user)]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatError, setChatError] = useState('');
  const [failedPrompt, setFailedPrompt] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getChatHistory(conversationId || null);
        if (!active) return;
        if (res?.conversation_id) {
          setConversationId(res.conversation_id);
          localStorage.setItem(CONVERSATION_ID_KEY, res.conversation_id);
        }
        if (Array.isArray(res?.messages) && res.messages.length > 0) {
          setMessages([createWelcomeMessage(user), ...res.messages]);
        } else {
          setMessages([createWelcomeMessage(user)]);
        }
      } catch {
        if (active) {
          setMessages([createWelcomeMessage(user)]);
        }
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, chatError]);

  const sendMessage = async (rawText, isRetry = false) => {
    const trimmed = (rawText ?? input).trim();
    if (!trimmed || isTyping) return;

    setChatError('');
    setFailedPrompt('');

    if (!isRetry) {
      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: trimmed,
        bookIds: [],
        books: [],
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    setIsTyping(true);

    try {
      const res = await api.sendChatMessage(trimmed, conversationId || null);
      if (res.conversation_id) {
        setConversationId(res.conversation_id);
        localStorage.setItem(CONVERSATION_ID_KEY, res.conversation_id);
      }

      const aiMsg = res.assistant_message || {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: res.reply,
        bookIds: res.recommended_book_ids || [],
        books: res.recommended_books || [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg = err?.message || 'Unable to reach the AI Library Assistant. Please try again.';
      setChatError(errMsg);
      setFailedPrompt(trimmed);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleRetry = () => {
    if (!failedPrompt) return;
    sendMessage(failedPrompt, true);
  };

  const handleClearChat = async () => {
    try {
      await api.clearChatHistory(conversationId || null);
      localStorage.removeItem(CONVERSATION_ID_KEY);
      setConversationId('');
      setMessages([createWelcomeMessage(user)]);
      setChatError('');
      setFailedPrompt('');
      showToast('Conversation history cleared.', 'info');
    } catch (err) {
      showToast(err?.message || 'Could not clear conversation history.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#B79555]/45 bg-[#B79555]/15 px-3 py-0.5 text-[11px] font-semibold text-[#8C6D32]">
            <Sparkles className="h-3.5 w-3.5" />
            Google Gemini LLM • PostgreSQL Grounded Catalog
          </div>
          <h2 className="font-serif text-xl font-bold text-[#1E3557]">AI Library Assistant</h2>
          <p className="mt-0.5 text-xs text-[#68737D]">
            Multi-turn book discovery, exam preparation picks, side-by-side comparisons, and live
            shelf availability backed by PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          disabled={isTyping}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F6F4] px-3.5 py-2 text-xs font-semibold text-[#1E3557] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear History
        </button>
      </div>

      {/* Main Split Chat Container */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Sidebar: Suggested Questions & Grounding Notice */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="font-serif text-sm font-bold text-[#1E3557]">Suggested Questions</h3>
            <p className="mt-0.5 text-[11px] text-[#68737D]">
              Click any prompt to start a multi-turn Gemini conversation:
            </p>
            <div className="mt-3 space-y-2">
              {CHAT_SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={isTyping}
                  className="w-full rounded-lg border border-slate-200 bg-[#F5F6F4]/70 px-3 py-2 text-left text-xs font-medium text-[#1E3557] transition-colors hover:border-[#365B7D] hover:bg-white disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#B79555]/40 bg-[#B79555]/10 p-4 text-xs">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6D32]" />
              <div>
                <p className="font-semibold text-[#1E3557]">Factual Catalog Grounding</p>
                <p className="mt-1 leading-relaxed text-[#263238]">
                  Responses are generated by Google Gemini using live PostgreSQL book inventory and
                  shelf records. Book availability and shelf numbers are strictly verified against
                  the database.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Chat Workspace */}
        <section className="flex h-[620px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
          {/* Chat Thread */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F5F6F4]/45 p-4 sm:p-5">
            {isLoadingHistory ? (
              <div className="flex h-full items-center justify-center text-xs text-[#68737D]">
                Loading conversation history…
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const recommendedBooks =
                  Array.isArray(msg.books) && msg.books.length > 0
                    ? msg.books
                    : (msg.bookIds || [])
                        .map((id) => books.find((b) => b.id === id))
                        .filter(Boolean);

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isUser ? 'bg-[#1E3557] text-white' : 'bg-[#527C78] text-white'
                      }`}
                    >
                      {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>

                    <div className={`max-w-[85%] space-y-2.5 ${isUser ? 'items-end text-right' : ''}`}>
                      <div
                        className={`rounded-xl px-4 py-3 text-xs leading-relaxed shadow-xs sm:text-sm ${
                          isUser
                            ? 'bg-[#1E3557] text-white'
                            : 'border border-slate-200 bg-white text-[#263238]'
                        }`}
                      >
                        {isUser ? <p>{msg.text}</p> : renderFormattedText(msg.text)}
                        <span
                          className={`mt-1.5 block text-[10px] ${
                            isUser ? 'text-slate-300' : 'text-[#68737D]'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>

                      {/* Recommendation Cards inside Assistant Bubble */}
                      {recommendedBooks.length > 0 && (
                        <div className="space-y-2.5 text-left">
                          {recommendedBooks.map((book) => {
                            const saved = isInReadingList(book.id);
                            const available = book.availableCopies > 0;
                            return (
                              <div
                                key={book.id}
                                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center"
                              >
                                <div className="flex min-w-0 flex-1 gap-3">
                                  <Link to={`/books/${book.id}`} className="shrink-0">
                                    <img
                                      src={getBookCoverUrl(book)}
                                      alt={book.title}
                                      className="h-20 w-15 rounded border border-slate-200 object-cover"
                                    />
                                  </Link>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="rounded bg-[#1E3557]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1E3557]">
                                        {book.category}
                                      </span>
                                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#263238]">
                                        <Star className="h-3 w-3 fill-[#B79555] text-[#B79555]" />
                                        {book.rating.toFixed(1)}
                                      </span>
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                          available
                                            ? 'bg-[#527C78]/15 text-[#3B5E5A]'
                                            : 'border border-amber-200 bg-amber-50 text-amber-800'
                                        }`}
                                      >
                                        {available
                                          ? `Available (${book.availableCopies}/${book.totalCopies})`
                                          : 'Checked Out'}
                                      </span>
                                    </div>
                                    <p className="mt-1 truncate font-serif text-sm font-bold text-[#1E3557]">
                                      {book.title}
                                    </p>
                                    <p className="truncate text-[11px] text-[#68737D]">
                                      {book.author} • {book.difficulty}
                                    </p>
                                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#527C78]">
                                      <MapPin className="h-3 w-3 shrink-0" />
                                      {book.shelfLocation.floor}, {book.shelfLocation.block},{' '}
                                      {book.shelfLocation.rack}, {book.shelfLocation.shelf}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                                  <Link
                                    to={`/books/${book.id}`}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1E3557] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#365B7D]"
                                  >
                                    View Details
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => toggleReadingList(book.id)}
                                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                      saved
                                        ? 'bg-[#527C78] text-white'
                                        : 'border border-slate-300 bg-white text-[#1E3557] hover:border-[#365B7D]'
                                    }`}
                                  >
                                    {saved ? (
                                      <>
                                        <BookmarkCheck className="h-3.5 w-3.5" />
                                        Saved
                                      </>
                                    ) : (
                                      <>
                                        <Bookmark className="h-3.5 w-3.5" />
                                        Add to Reading List
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Typing / Loading Indicator */}
            {isTyping && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#527C78] text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#68737D] shadow-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#527C78]" />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-[#527C78]"
                      style={{ animationDelay: '120ms' }}
                    />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-[#527C78]"
                      style={{ animationDelay: '240ms' }}
                    />
                    <span className="ml-1 font-medium">Consulting Gemini &amp; library catalog…</span>
                  </span>
                </div>
              </div>
            )}

            {/* Error + Retry State */}
            {chatError && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">Assistant Request Failed</p>
                    <p className="mt-0.5 text-red-700">{chatError}</p>
                  </div>
                </div>
                {failedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isTyping}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Gemini for book recommendations, exam prep, comparisons, or shelf locations..."
              aria-label="Message AI Library Assistant"
              className="flex-1 rounded-lg border border-slate-300 bg-[#F5F6F4]/60 px-3.5 py-2.5 text-sm text-[#263238] outline-none focus:border-[#365B7D] focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
