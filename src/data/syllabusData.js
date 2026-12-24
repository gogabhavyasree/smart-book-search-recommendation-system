export const PRESET_SYLLABI = [
  {
    id: 'cs301-dsa',
    code: 'CS301',
    subject: 'Data Structures & Algorithms',
    department: 'Computer Science & Engineering',
    fileName: 'CS301_DSA_Syllabus_2026.pdf',
    rawText: `Unit 1: Asymptotic Complexity, Recursion, Arrays, Linked Lists, Stacks, and Queues
Unit 2: Trees, Binary Search Trees, AVL Rotations, Heaps, and Priority Queues
Unit 3: Hashing, Sorting Algorithms (Merge Sort, Quick Sort), and Divide & Conquer
Unit 4: Graph Representations, BFS, DFS, Shortest Path (Dijkstra), and Dynamic Programming`,
    units: [
      {
        unitNumber: 'Unit 1',
        title: 'Foundations, Recursion & Linear Data Structures',
        topics: ['Big-O Notation', 'Recursion', 'Linked Lists', 'Stacks & Queues'],
        matchedBooks: [
          { bookId: 'bk-02', matchPercent: 96, reason: 'Covers recursion, big-O, arrays, and beginner linear concepts visually.' },
          { bookId: 'bk-01', matchPercent: 91, reason: 'Formal analysis of recurrences, asymptotic bounds, and elementary structures.' },
        ],
      },
      {
        unitNumber: 'Unit 2',
        title: 'Hierarchical Structures: Trees, BST & Heaps',
        topics: ['Binary Trees', 'AVL Balancing', 'Heaps', 'Priority Queues'],
        matchedBooks: [
          { bookId: 'bk-03', matchPercent: 94, reason: 'Detailed Java implementations of binary search trees, AVL trees, and heaps.' },
          { bookId: 'bk-01', matchPercent: 92, reason: 'Complete mathematical proofs for red-black trees and binary heaps.' },
        ],
      },
      {
        unitNumber: 'Unit 3',
        title: 'Hashing, Sorting & Divide-and-Conquer',
        topics: ['Hash Tables', 'Collision Resolution', 'Merge Sort', 'Quick Sort'],
        matchedBooks: [
          { bookId: 'bk-01', matchPercent: 95, reason: 'Standard reference for quicksort, mergesort, and universal hashing.' },
          { bookId: 'bk-02', matchPercent: 88, reason: 'Step-by-step walkthrough of quicksort and hash table lookups.' },
        ],
      },
      {
        unitNumber: 'Unit 4',
        title: 'Graphs, Shortest Paths & Dynamic Programming',
        topics: ['BFS & DFS', 'Dijkstra Algorithm', 'Memoization', 'Dynamic Programming'],
        matchedBooks: [
          { bookId: 'bk-01', matchPercent: 97, reason: 'Covers BFS, DFS, shortest paths, and dynamic programming rigorously.' },
          { bookId: 'bk-02', matchPercent: 90, reason: 'Intuitive visual breakdown of Dijkstra and knapsack dynamic programming.' },
        ],
      },
    ],
  },
  {
    id: 'ai402-ml',
    code: 'AI402',
    subject: 'Machine Learning & Artificial Intelligence',
    department: 'Artificial Intelligence & Data Science',
    fileName: 'AI402_Machine_Learning_Syllabus.pdf',
    rawText: `Unit 1: Intelligent Agents, Heuristic Search, Linear Algebra & Probability Foundations
Unit 2: Supervised Learning: Linear Regression, Logistic Regression, SVM, Decision Trees
Unit 3: Neural Networks, Backpropagation, CNNs, and Deep Learning Optimization
Unit 4: Natural Language Processing, Transformers, and Large Language Models`,
    units: [
      {
        unitNumber: 'Unit 1',
        title: 'Foundations: Agents, Search & ML Mathematics',
        topics: ['Heuristic Search', 'Linear Algebra', 'Probability', 'Optimization'],
        matchedBooks: [
          { bookId: 'bk-10', matchPercent: 96, reason: 'Primary text for intelligent agents, A* search, and probabilistic reasoning.' },
          { bookId: 'bk-29', matchPercent: 93, reason: 'Covers linear algebra, calculus, and probability tailored for ML.' },
        ],
      },
      {
        unitNumber: 'Unit 2',
        title: 'Supervised Learning & Model Evaluation',
        topics: ['Linear & Logistic Regression', 'SVM', 'Random Forests', 'Cross-Validation'],
        matchedBooks: [
          { bookId: 'bk-14', matchPercent: 97, reason: 'Hands-on Scikit-Learn coverage of regression, SVMs, and ensembles.' },
          { bookId: 'bk-16', matchPercent: 89, reason: 'Concise theoretical reference for supervised learning fundamentals.' },
        ],
      },
      {
        unitNumber: 'Unit 3',
        title: 'Deep Neural Networks & Optimization',
        topics: ['Backpropagation', 'CNNs', 'Regularization', 'TensorFlow / PyTorch'],
        matchedBooks: [
          { bookId: 'bk-11', matchPercent: 95, reason: 'Deep mathematical grounding in backpropagation, CNNs, and regularization.' },
          { bookId: 'bk-14', matchPercent: 91, reason: 'Practical TensorFlow & Keras neural network engineering workflows.' },
        ],
      },
      {
        unitNumber: 'Unit 4',
        title: 'Transformers, NLP & Generative AI',
        topics: ['Attention Mechanism', 'Transformers', 'Embeddings', 'LLMs'],
        matchedBooks: [
          { bookId: 'bk-12', matchPercent: 95, reason: 'Step-by-step transformer and LLM architecture implementation.' },
          { bookId: 'bk-13', matchPercent: 92, reason: 'Applied NLP classification, embeddings, and transformer fine-tuning.' },
        ],
      },
    ],
  },
  {
    id: 'it204-dbms',
    code: 'IT204',
    subject: 'Database Management Systems',
    department: 'Information Technology',
    fileName: 'IT204_DBMS_Course_Outline.pdf',
    rawText: `Unit 1: ER Modeling, Relational Schema Design, and Relational Algebra
Unit 2: SQL Queries, Joins, Views, Indexing, and B+ Trees
Unit 3: Functional Dependencies, Normalization (1NF, 2NF, 3NF, BCNF)
Unit 4: Transaction Management, ACID Properties, Concurrency, and Distributed Data`,
    units: [
      {
        unitNumber: 'Unit 1',
        title: 'Conceptual ER Modeling & Relational Algebra',
        topics: ['ER Diagrams', 'Keys & Constraints', 'Relational Algebra'],
        matchedBooks: [
          { bookId: 'bk-19', matchPercent: 95, reason: 'Comprehensive ER modeling and relational schema conversion examples.' },
          { bookId: 'bk-17', matchPercent: 93, reason: 'Formal relational algebra operators and schema design rules.' },
        ],
      },
      {
        unitNumber: 'Unit 2',
        title: 'SQL, Query Processing & B+ Tree Indexing',
        topics: ['SQL Joins', 'Subqueries', 'B+ Trees', 'Query Optimization'],
        matchedBooks: [
          { bookId: 'bk-17', matchPercent: 96, reason: 'In-depth SQL reference alongside storage and B+ tree indexing.' },
          { bookId: 'bk-19', matchPercent: 89, reason: 'Clear worked SQL examples and physical file indexing chapters.' },
        ],
      },
      {
        unitNumber: 'Unit 3',
        title: 'Normalization & Functional Dependencies',
        topics: ['1NF, 2NF, 3NF', 'BCNF', 'Lossless Decomposition'],
        matchedBooks: [
          { bookId: 'bk-17', matchPercent: 94, reason: 'Formal algorithms for canonical cover, 3NF, and BCNF decomposition.' },
          { bookId: 'bk-19', matchPercent: 91, reason: 'Step-by-step student exercises on functional dependencies.' },
        ],
      },
      {
        unitNumber: 'Unit 4',
        title: 'Transactions, ACID & Distributed Storage',
        topics: ['ACID', 'Two-Phase Locking', 'Replication', 'Partitioning'],
        matchedBooks: [
          { bookId: 'bk-18', matchPercent: 95, reason: 'Modern deep dive into replication, consensus, transactions, and sharding.' },
          { bookId: 'bk-17', matchPercent: 92, reason: 'Foundational concurrency control and crash recovery protocols.' },
        ],
      },
    ],
  },
];

export function analyzeCustomSyllabus(subject, rawText, books) {
  const lines = (rawText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const unitBlocks = lines.length > 0 ? lines : [subject || 'General Curriculum Topics'];

  return unitBlocks.slice(0, 6).map((line, index) => {
    const cleanLine = line.replace(/^unit\s*\d+\s*[:.-]?\s*/i, '');
    const tokens = `${subject} ${cleanLine}`
      .toLowerCase()
      .replace(/[^a-z0-9\s+]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    const scored = books
      .map((book) => {
        const haystack = `${book.title} ${book.category} ${book.subjects.join(' ')} ${book.description}`.toLowerCase();
        let hits = 0;
        const matchedTerms = [];
        for (const token of tokens) {
          if (haystack.includes(token)) {
            hits += 1;
            if (!matchedTerms.includes(token)) matchedTerms.push(token);
          }
        }
        const categoryBoost =
          subject && haystack.includes(subject.toLowerCase().split(' ')[0]) ? 2 : 0;
        const score = hits * 12 + categoryBoost * 8;
        return { book, score, matchedTerms };
      })
      .sort((a, b) => b.score - a.score);

    const topTwo = scored.slice(0, 2).map((item, idx) => ({
      bookId: item.book.id,
      matchPercent: Math.min(97, Math.max(74, 88 - idx * 5 + Math.min(9, item.score / 8))),
      reason:
        item.matchedTerms.length > 0
          ? `Matches syllabus concepts: ${item.matchedTerms.slice(0, 4).join(', ')}.`
          : `Aligned with ${item.book.category} curriculum fundamentals (${item.book.difficulty}).`,
    }));

    const topicChips = cleanLine
      .split(/[,;&]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);

    return {
      unitNumber: `Unit ${index + 1}`,
      title: cleanLine.length > 68 ? `${cleanLine.slice(0, 65)}...` : cleanLine,
      topics: topicChips.length > 0 ? topicChips : ['Core Concepts'],
      matchedBooks: topTwo,
    };
  });
}
