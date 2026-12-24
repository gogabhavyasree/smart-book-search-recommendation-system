const CONCEPT_EXPANSIONS = {
  dsa: ['data structures', 'algorithms', 'trees', 'graphs', 'sorting', 'recursion', 'dynamic programming', 'complexity'],
  algorithm: ['algorithms', 'dsa', 'sorting', 'graphs', 'dynamic programming', 'searching'],
  algorithms: ['dsa', 'data structures', 'trees', 'graphs', 'complexity'],
  beginner: ['fundamentals', 'introduction', 'crash course', 'head first', 'basics', 'starter'],
  starter: ['beginner', 'fundamentals', 'introduction'],
  basics: ['beginner', 'fundamentals', 'introduction'],
  oop: ['object oriented', 'java', 'classes', 'inheritance', 'design patterns'],
  java: ['oop', 'object oriented', 'collections', 'threads', 'concurrency', 'generics'],
  python: ['scripting', 'pandas', 'numpy', 'automation', 'data analysis', 'django'],
  ml: ['machine learning', 'scikit-learn', 'tensorflow', 'regression', 'classification', 'bayesian'],
  ai: ['artificial intelligence', 'deep learning', 'neural networks', 'llm', 'transformers', 'nlp'],
  llm: ['large language model', 'transformers', 'attention', 'generative ai', 'nlp'],
  nlp: ['natural language processing', 'transformers', 'embeddings', 'text'],
  dbms: ['database', 'sql', 'relational', 'normalization', 'transactions', 'indexing', 'nosql'],
  database: ['dbms', 'sql', 'relational', 'normalization', 'acid', 'replication'],
  sql: ['dbms', 'database', 'relational', 'joins', 'queries'],
  web: ['web development', 'javascript', 'react', 'html', 'css', 'frontend', 'system design'],
  frontend: ['react', 'html', 'css', 'javascript', 'web development'],
  backend: ['system design', 'distributed', 'microservices', 'database', 'java', 'python'],
  math: ['mathematics', 'linear algebra', 'discrete', 'calculus', 'probability', 'matrices'],
  electronics: ['digital logic', 'circuits', 'microelectronic', 'mosfet', 'verilog', 'analog'],
  os: ['operating systems', 'processes', 'scheduling', 'memory', 'deadlocks'],
  network: ['computer networking', 'tcp/ip', 'http', 'routing'],
};

const STOP_WORDS = new Set([
  'i', 'am', 'a', 'an', 'the', 'to', 'want', 'learn', 'who', 'and', 'or', 'for', 'of',
  'with', 'in', 'on', 'about', 'looking', 'book', 'books', 'find', 'me', 'some', 'good',
  'best', 'that', 'eventually', 'master', 'understand', 'how', 'need', 'guide',
]);

export function tokenizeQuery(query) {
  return (query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s+.#-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

export function runSemanticSearch(books, query) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    return books.map((book) => ({
      ...book,
      relevanceScore: 80,
      matchReason: 'Catalog browse — sorted by selected criteria.',
    }));
  }

  const rawTokens = tokenizeQuery(cleanQuery);
  const expandedTerms = new Set(rawTokens);

  for (const token of rawTokens) {
    const synonyms = CONCEPT_EXPANSIONS[token];
    if (synonyms) {
      synonyms.forEach((syn) => expandedTerms.add(syn));
    }
  }

  const lowerQuery = cleanQuery.toLowerCase();
  const wantsBeginner =
    lowerQuery.includes('beginner') ||
    lowerQuery.includes('start') ||
    lowerQuery.includes('basic') ||
    lowerQuery.includes('intro');
  const wantsAdvanced =
    lowerQuery.includes('advanced') ||
    lowerQuery.includes('deep') ||
    lowerQuery.includes('master');

  const results = [];

  for (const book of books) {
    let score = 0;
    const matchedConcepts = new Set();

    const titleLower = book.title.toLowerCase();
    const authorLower = book.author.toLowerCase();
    const categoryLower = book.category.toLowerCase();
    const subjectsLower = book.subjects.map((s) => s.toLowerCase());
    const descLower = book.description.toLowerCase();
    const diffLower = book.difficulty.toLowerCase();

    // Direct phrase boost
    if (titleLower.includes(lowerQuery)) {
      score += 65;
      matchedConcepts.add(book.title);
    }
    if (authorLower.includes(lowerQuery)) {
      score += 55;
      matchedConcepts.add(book.author);
    }
    if (categoryLower === lowerQuery) {
      score += 50;
      matchedConcepts.add(book.category);
    }

    for (const term of expandedTerms) {
      const isDirect = rawTokens.includes(term);
      const weight = isDirect ? 1 : 0.65;

      if (titleLower.includes(term)) {
        score += 24 * weight;
        matchedConcepts.add(term);
      }
      if (categoryLower.includes(term)) {
        score += 20 * weight;
        matchedConcepts.add(book.category);
      }
      if (authorLower.includes(term)) {
        score += 18 * weight;
        matchedConcepts.add(book.author);
      }
      if (subjectsLower.some((s) => s.includes(term))) {
        score += 18 * weight;
        matchedConcepts.add(term);
      }
      if (descLower.includes(term)) {
        score += 10 * weight;
        matchedConcepts.add(term);
      }
      if (diffLower.includes(term)) {
        score += 12 * weight;
      }
    }

    if (wantsBeginner && book.difficulty === 'Beginner') score += 16;
    if (wantsAdvanced && book.difficulty === 'Advanced') score += 16;

    if (score > 0) {
      const normalized = Math.min(99, Math.max(58, Math.round(52 + Math.min(47, score * 0.65))));
      const conceptList = Array.from(matchedConcepts).slice(0, 4);
      const matchReason =
        conceptList.length > 0
          ? `Semantic intent match on ${conceptList.join(', ')} (${book.difficulty} level).`
          : `Relevant ${book.category} resource matching your query context.`;

      results.push({
        ...book,
        relevanceScore: normalized,
        matchReason,
      });
    }
  }

  return results.sort((a, b) => b.relevanceScore - a.relevanceScore || b.rating - a.rating);
}

export function getSimilarBooks(targetBook, allBooks, limit = 4) {
  if (!targetBook) return [];
  const targetSubjects = new Set(targetBook.subjects.map((s) => s.toLowerCase()));

  return allBooks
    .filter((b) => b.id !== targetBook.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.category === targetBook.category) score += 45;
      if (candidate.department === targetBook.department) score += 15;
      if (candidate.difficulty === targetBook.difficulty) score += 12;

      const sharedSubjects = candidate.subjects.filter((s) =>
        targetSubjects.has(s.toLowerCase())
      );
      score += sharedSubjects.length * 16;

      return {
        ...candidate,
        similarityScore: Math.min(98, Math.max(64, 58 + score)),
        similarityReason:
          sharedSubjects.length > 0
            ? `Shares ${sharedSubjects.slice(0, 2).join(' & ')} topics in ${candidate.category}.`
            : `Related ${candidate.category} title at ${candidate.difficulty} level.`,
      };
    })
    .sort((a, b) => b.similarityScore - a.similarityScore || b.rating - a.rating)
    .slice(0, limit);
}

export function getPersonalizedRecommendations(books, user, interests = []) {
  const dept = (user?.department || '').toLowerCase();
  const year = (user?.yearOfStudy || '').toLowerCase();
  const isFirstOrSecond = year.includes('1st') || year.includes('2nd');

  const deptKeywords = dept.split(/\s+/).filter((w) => w.length > 3);

  return books
    .map((book) => {
      let score = book.rating * 10;
      const reasons = [];

      const bookDept = (book.department || '').toLowerCase();
      if (deptKeywords.some((kw) => bookDept.includes(kw))) {
        score += 24;
        reasons.push(`aligned with ${user?.department || 'your department'}`);
      }

      if (isFirstOrSecond && book.difficulty === 'Beginner') {
        score += 14;
        reasons.push('suited to foundational year coursework');
      } else if (!isFirstOrSecond && book.difficulty !== 'Beginner') {
        score += 10;
        reasons.push('matches upper-level academic depth');
      }

      const matchedInterests = interests.filter(
        (tag) =>
          book.category.toLowerCase() === tag.toLowerCase() ||
          book.subjects.some((s) => s.toLowerCase().includes(tag.toLowerCase()))
      );
      if (matchedInterests.length > 0) {
        score += matchedInterests.length * 22;
        reasons.push(`matches your interest in ${matchedInterests.join(', ')}`);
      }

      if (book.isPopular) {
        score += 8;
      }

      const explanation =
        reasons.length > 0
          ? `Recommended because it is ${reasons.join(' and ')}.`
          : `High-rated (${book.rating}/5) academic reference in ${book.category}.`;

      return {
        ...book,
        matchPercent: Math.min(98, Math.max(72, Math.round(score))),
        explanation,
      };
    })
    .sort((a, b) => b.matchPercent - a.matchPercent || b.rating - a.rating);
}
