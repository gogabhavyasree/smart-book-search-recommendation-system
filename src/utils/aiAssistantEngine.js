import { BOOKS_DATA } from '../data/booksData.js';
import { getSimilarBooks, runSemanticSearch } from './semanticSearch.js';

export const CHAT_SUGGESTED_QUESTIONS = [
  'Recommend beginner books for Java and Data Structures',
  'Suggest books for Machine Learning semester exam prep',
  'Compare Grokking Algorithms and Introduction to Algorithms',
  'Find books similar to Designing Data-Intensive Applications',
  'Where is Clean Code located and is it available?',
  'Which DBMS books should I study for SQL & normalization?',
];

function findMentionedBooks(query, books) {
  const lower = query.toLowerCase();
  const matches = [];

  for (const book of books) {
    const titleLower = book.title.toLowerCase();
    const shortTitle = titleLower.split(':')[0].trim();
    if (lower.includes(titleLower) || (shortTitle.length >= 6 && lower.includes(shortTitle))) {
      matches.push(book);
    } else if (lower.includes(book.bookCode.toLowerCase())) {
      matches.push(book);
    }
  }
  return matches;
}

function formatComparisonText(b1, b2) {
  const avail1 = b1.availableCopies > 0 ? `${b1.availableCopies}/${b1.totalCopies} available` : 'Checked out';
  const avail2 = b2.availableCopies > 0 ? `${b2.availableCopies}/${b2.totalCopies} available` : 'Checked out';

  return (
    `Here is a side-by-side comparison based on catalog metadata:\n\n` +
    `1. **${b1.title}** (${b1.difficulty} • ${b1.pages} pages • ${b1.rating}/5)\n` +
    `   • Focus: ${b1.subjects.slice(0, 4).join(', ')}\n` +
    `   • Status & Shelf: ${avail1} — ${b1.shelfLocation.floor}, ${b1.shelfLocation.block}, ${b1.shelfLocation.rack}\n\n` +
    `2. **${b2.title}** (${b2.difficulty} • ${b2.pages} pages • ${b2.rating}/5)\n` +
    `   • Focus: ${b2.subjects.slice(0, 4).join(', ')}\n` +
    `   • Status & Shelf: ${avail2} — ${b2.shelfLocation.floor}, ${b2.shelfLocation.block}, ${b2.shelfLocation.rack}\n\n` +
    `**Recommendation:** Choose *${b1.difficulty === 'Beginner' ? b1.title : b2.title}* if you prefer an approachable starting point, and *${b1.pages >= b2.pages ? b1.title : b2.title}* for deeper theoretical coverage.`
  );
}

export function generateAssistantReply(userText, conversationHistory = [], userProfile = null) {
  const query = (userText || '').trim();
  const lower = query.toLowerCase();

  // Retrieve previously mentioned books from recent assistant messages for multi-turn context
  const recentAssistantBooks = [];
  for (let i = conversationHistory.length - 1; i >= 0; i -= 1) {
    const msg = conversationHistory[i];
    if (msg.role === 'assistant' && Array.isArray(msg.bookIds) && msg.bookIds.length > 0) {
      for (const id of msg.bookIds) {
        const found = BOOKS_DATA.find((b) => b.id === id);
        if (found && !recentAssistantBooks.some((x) => x.id === found.id)) {
          recentAssistantBooks.push(found);
        }
      }
      break;
    }
  }

  const explicitlyMentioned = findMentionedBooks(query, BOOKS_DATA);

  // 1. Greeting / Help intent
  if (/^(hi|hello|hey|good morning|good afternoon|help)\b/i.test(lower) && query.length < 30) {
    const dept = userProfile?.department || 'Computer Science & Engineering';
    return {
      text: `Hello ${userProfile?.fullName?.split(' ')[0] || 'there'}! I am your **Frontend AI Library Assistant Demo**. Ask me to find textbooks, prepare for exams, compare two titles, check shelf availability, or discover similar books for ${dept}.`,
      books: [],
    };
  }

  // 2. Compare intent (supports explicit titles OR multi-turn "compare them / compare these")
  if (/(compare|difference|vs\b|versus|which is better)/i.test(lower)) {
    let pair = explicitlyMentioned.slice(0, 2);
    if (pair.length < 2 && recentAssistantBooks.length >= 2) {
      pair = recentAssistantBooks.slice(0, 2);
    } else if (pair.length === 1) {
      const similar = getSimilarBooks(pair[0], BOOKS_DATA, 1);
      if (similar[0]) pair.push(similar[0]);
    } else if (pair.length === 0) {
      const searched = runSemanticSearch(BOOKS_DATA, query).slice(0, 2);
      pair = searched;
    }

    if (pair.length >= 2) {
      return {
        text: formatComparisonText(pair[0], pair[1]),
        books: pair,
      };
    }
  }

  // 3. Similar books intent (supports explicit title OR multi-turn "similar to this/first one")
  if (/(similar|like |alternative|instead of|next book|follow[- ]?up)/i.test(lower)) {
    const anchor =
      explicitlyMentioned[0] ||
      recentAssistantBooks[0] ||
      runSemanticSearch(BOOKS_DATA, query)[0];

    if (anchor) {
      const similar = getSimilarBooks(anchor, BOOKS_DATA, 3);
      return {
        text: `Here are the top books semantically similar to **${anchor.title}** (${anchor.category}, ${anchor.difficulty} level):`,
        books: similar,
      };
    }
  }

  // 4. Shelf location / Availability follow-up intent
  if (/(where|shelf|rack|floor|block|locate|location|available|copies|copy|checked out)/i.test(lower)) {
    let targets = explicitlyMentioned;
    if (targets.length === 0 && /(first|1st|that|this|those|them|above)/i.test(lower)) {
      targets = recentAssistantBooks.slice(0, 2);
    }
    if (targets.length === 0) {
      targets = runSemanticSearch(BOOKS_DATA, query).slice(0, 3);
    }

    if (targets.length > 0) {
      const lines = targets.map((b) => {
        const status =
          b.availableCopies > 0
            ? `Available (${b.availableCopies}/${b.totalCopies} copies)`
            : `Currently checked out (0/${b.totalCopies} copies)`;
        return `• **${b.title}** (${b.bookCode}) — ${status}. Located on **${b.shelfLocation.floor}, ${b.shelfLocation.block}, ${b.shelfLocation.rack}, ${b.shelfLocation.shelf}** (Call No: ${b.shelfLocation.callNumber}).`;
      });
      return {
        text: `Here is the real-time demo shelf & availability status:\n\n${lines.join('\n')}`,
        books: targets,
      };
    }
  }

  // 5. Examination / Semester Prep intent
  if (/(exam|examination|semester|midterm|viva|interview|prep|revision|test|syllabus)/i.test(lower)) {
    const semanticHits = runSemanticSearch(BOOKS_DATA, query);
    const examPicks = (semanticHits.length > 0 ? semanticHits : BOOKS_DATA)
      .slice()
      .sort((a, b) => {
        const aBeginnerOrInt = a.difficulty !== 'Advanced' ? 1 : 0;
        const bBeginnerOrInt = b.difficulty !== 'Advanced' ? 1 : 0;
        return bBeginnerOrInt - aBeginnerOrInt || b.rating - a.rating;
      })
      .slice(0, 3);

    return {
      text: `For **examination & focused subject preparation**, I recommend starting with clear conceptual explanations before moving to reference volumes:\n\n• **Core Concept Guide:** ${examPicks[0].title} (${examPicks[0].difficulty})\n• **Practice & Depth:** ${examPicks[1]?.title || examPicks[0].title}\n\nCheck availability and shelf locations on the cards below:`,
      books: examPicks,
    };
  }

  // 6. General subject / book search & multi-turn fallback
  let matches = explicitlyMentioned.length > 0 ? explicitlyMentioned : runSemanticSearch(BOOKS_DATA, query);

  if (matches.length === 0 && recentAssistantBooks.length > 0) {
    matches = recentAssistantBooks;
    return {
      text: `Based on our ongoing conversation, here are the most relevant books in the catalog. You can also ask me to **compare them**, check **shelf locations**, or find **similar books**.`,
      books: matches.slice(0, 3),
    };
  }

  const topBooks = matches.slice(0, 3);
  if (topBooks.length === 0) {
    return {
      text: `I couldn't find an exact catalog match for "${query}". Try asking about **Java, Python, DSA, Machine Learning, AI, DBMS, Web Development, Mathematics, or Electronics**, or click one of the suggested questions.`,
      books: [],
    };
  }

  const availableCount = topBooks.filter((b) => b.availableCopies > 0).length;
  return {
    text: `I found **${topBooks.length} matching books** in the university catalog (${availableCount} currently available on shelves). You can inspect full details, check rack locations, or add them directly to your Reading List:`,
    books: topBooks,
  };
}
