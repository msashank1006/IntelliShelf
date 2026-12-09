import type { Book, BookDifficulty, CoverMotif, SubjectCategory } from '@/types/library'
import resolvedCoversJson from './resolvedCovers.json'

interface ResolvedCoverRecord {
  coverUrl?: string
  isbn?: string
}

const RESOLVED_COVERS = resolvedCoversJson as Record<string, ResolvedCoverRecord>

interface BookSeed {
  title: string
  author: string
  subject: SubjectCategory
  difficulty: BookDifficulty
  topics: string[]
  description: string
  edition?: string
}

const BOOK_PALETTES: Array<{ accent: string; secondary: string }> = [
  { accent: '#1E3A8A', secondary: '#2563EB' },
  { accent: '#B45309', secondary: '#F59E0B' },
  { accent: '#5B21B6', secondary: '#8B5CF6' },
  { accent: '#0F766E', secondary: '#14B8A6' },
  { accent: '#C2410C', secondary: '#FB923C' },
  { accent: '#9D174D', secondary: '#EC4899' },
  { accent: '#0369A1', secondary: '#06B6D4' },
  { accent: '#3F6212', secondary: '#84CC16' },
  { accent: '#312E81', secondary: '#6366F1' },
  { accent: '#9F1239', secondary: '#F43F5E' },
  { accent: '#1E293B', secondary: '#0D9488' },
  { accent: '#065F46', secondary: '#10B981' },
]

const COVER_MOTIFS: CoverMotif[] = [
  'swiss-grid',
  'arch-frame',
  'diagonal-band',
  'split-monolith',
  'orbital-rings',
  'editorial-stripe',
]

const SUBJECT_VISUALS: Record<
  SubjectCategory,
  { accent: string; secondary: string; callPrefix: string }
> = {
  Programming: { accent: '#1E3A8A', secondary: '#2563EB', callPrefix: 'QA76.6' },
  Java: { accent: '#0F172A', secondary: '#0D9488', callPrefix: 'QA76.73.J' },
  Python: { accent: '#1D4ED8', secondary: '#06B6D4', callPrefix: 'QA76.73.P' },
  'Data Structures': { accent: '#0F766E', secondary: '#0284C7', callPrefix: 'QA76.9.D' },
  Algorithms: { accent: '#1E40AF', secondary: '#0D9488', callPrefix: 'QA76.9.A' },
  'Operating Systems': { accent: '#0F172A', secondary: '#2563EB', callPrefix: 'QA76.76.O' },
  DBMS: { accent: '#0369A1', secondary: '#0D9488', callPrefix: 'QA76.9.D3' },
  'Computer Networks': { accent: '#0E7490', secondary: '#2563EB', callPrefix: 'TK5105' },
  'Artificial Intelligence': { accent: '#1E3A8A', secondary: '#06B6D4', callPrefix: 'Q335' },
  'Machine Learning': { accent: '#0F766E', secondary: '#2563EB', callPrefix: 'Q325.5' },
  Cybersecurity: { accent: '#0F172A', secondary: '#0E7490', callPrefix: 'QA76.9.A25' },
  'Engineering Mathematics': { accent: '#1E293B', secondary: '#0284C7', callPrefix: 'TA330' },
  'Software Engineering': { accent: '#2563EB', secondary: '#0F766E', callPrefix: 'QA76.758' },
  'Web Development': { accent: '#0284C7', secondary: '#06B6D4', callPrefix: 'TK5105.888' },
  'Cloud Computing': { accent: '#0F766E', secondary: '#06B6D4', callPrefix: 'QA76.585' },
  Electronics: { accent: '#1E293B', secondary: '#0D9488', callPrefix: 'TK7815' },
  'General Reading': { accent: '#334155', secondary: '#0D9488', callPrefix: 'Z1001' },
}

const BOOK_SEEDS: BookSeed[] = [
  // Programming (6)
  {
    title: 'The Pragmatic Programmer',
    author: 'Andrew Hunt & David Thomas',
    subject: 'Programming',
    difficulty: 'Intermediate',
    topics: ['Software Craft', 'Debugging', 'Refactoring'],
    description:
      'Practical philosophy and timeless habits for writing adaptable, maintainable software.',
    edition: '20th Anniversary Edition',
  },
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    subject: 'Programming',
    difficulty: 'Intermediate',
    topics: ['Code Quality', 'Naming', 'Testing'],
    description:
      'Principles, patterns, and refactoring practices for crafting readable production code.',
  },
  {
    title: 'Structure and Interpretation of Computer Programs',
    author: 'Harold Abelson & Gerald Jay Sussman',
    subject: 'Programming',
    difficulty: 'Advanced',
    topics: ['Abstraction', 'Functional Programming', 'Interpreters'],
    description: 'Foundational computer science text exploring procedural and data abstraction.',
  },
  {
    title: 'Code Complete',
    author: 'Steve McConnell',
    subject: 'Programming',
    difficulty: 'Intermediate',
    topics: ['Construction', 'Design', 'Code Reviews'],
    description:
      'Comprehensive handbook covering software construction techniques and defensive programming.',
    edition: '2nd Edition',
  },
  {
    title: 'C Programming Language',
    author: 'Brian W. Kernighan & Dennis M. Ritchie',
    subject: 'Programming',
    difficulty: 'Beginner',
    topics: ['Pointers', 'Memory', 'Systems Basics'],
    description:
      'Concise foundational reference introducing C syntax, pointers, and standard libraries.',
    edition: '2nd Edition',
  },
  {
    title: 'Think Like a Programmer',
    author: 'V. Anton Spraul',
    subject: 'Programming',
    difficulty: 'Beginner',
    topics: ['Problem Solving', 'Recursion', 'Decomposition'],
    description:
      'Structured strategies for breaking down programming problems before writing code.',
  },

  // Java (6)
  {
    title: 'Effective Java',
    author: 'Joshua Bloch',
    subject: 'Java',
    difficulty: 'Intermediate',
    topics: ['Generics', 'Concurrency', 'API Design'],
    description: 'Essential best practices for designing robust, idiomatic Java applications.',
    edition: '3rd Edition',
  },
  {
    title: 'Head First Java',
    author: 'Kathy Sierra & Bert Bates',
    subject: 'Java',
    difficulty: 'Beginner',
    topics: ['OOP', 'Collections', 'Exceptions'],
    description: 'Visual, beginner-friendly introduction to object-oriented programming in Java.',
    edition: '3rd Edition',
  },
  {
    title: 'Java: The Complete Reference',
    author: 'Herbert Schildt',
    subject: 'Java',
    difficulty: 'Beginner',
    topics: ['Java Core', 'Streams', 'Modules'],
    description: 'Comprehensive guide covering Java language fundamentals and core standard APIs.',
  },
  {
    title: 'Java Concurrency in Practice',
    author: 'Brian Goetz',
    subject: 'Java',
    difficulty: 'Advanced',
    topics: ['Threads', 'Locks', 'Memory Model'],
    description:
      'Deep exploration of thread safety, executor frameworks, and concurrent design on the JVM.',
  },
  {
    title: 'Core Java Volume I: Fundamentals',
    author: 'Cay S. Horstmann',
    subject: 'Java',
    difficulty: 'Beginner',
    topics: ['Classes', 'Interfaces', 'Lambda Expressions'],
    description:
      'Step-by-step coverage of Java language mechanics for university and engineering courses.',
  },
  {
    title: 'Modern Java in Action',
    author: 'Raoul-Gabriel Urma, Mario Fusco & Alan Mycroft',
    subject: 'Java',
    difficulty: 'Intermediate',
    topics: ['Lambdas', 'Streams', 'Reactive Java'],
    description: 'Functional programming patterns, streams, and asynchronous APIs in modern Java.',
  },

  // Python (6)
  {
    title: 'Python Crash Course',
    author: 'Eric Matthes',
    subject: 'Python',
    difficulty: 'Beginner',
    topics: ['Syntax', 'Projects', 'Testing'],
    description:
      'Hands-on introduction to Python programming through practical projects and exercises.',
    edition: '3rd Edition',
  },
  {
    title: 'Fluent Python',
    author: 'Luciano Ramalho',
    subject: 'Python',
    difficulty: 'Advanced',
    topics: ['Data Model', 'Asyncio', 'Metaprogramming'],
    description: 'In-depth guide to writing clear, idiomatic, high-performance Python code.',
    edition: '2nd Edition',
  },
  {
    title: 'Automate the Boring Stuff with Python',
    author: 'Al Sweigart',
    subject: 'Python',
    difficulty: 'Beginner',
    topics: ['Scripting', 'Files', 'Automation'],
    description:
      'Practical automation workflows for organizing files, spreadsheets, and repetitive tasks.',
  },
  {
    title: 'Effective Python',
    author: 'Brett Slatkin',
    subject: 'Python',
    difficulty: 'Intermediate',
    topics: ['Pythonic Patterns', 'Comprehensions', 'Concurrency'],
    description: 'Actionable rules for writing clean, reliable, and maintainable Python programs.',
  },
  {
    title: 'Python for Data Analysis',
    author: 'Wes McKinney',
    subject: 'Python',
    difficulty: 'Intermediate',
    topics: ['Pandas', 'NumPy', 'Data Wrangling'],
    description:
      'Essential workflows for manipulating, cleaning, and analyzing structured datasets in Python.',
  },
  {
    title: 'Think Python',
    author: 'Allen B. Downey',
    subject: 'Python',
    difficulty: 'Beginner',
    topics: ['Functions', 'Data Structures', 'Algorithms'],
    description: 'Clear conceptual introduction to computer science fundamentals using Python.',
  },

  // Data Structures (6)
  {
    title: 'Data Structures and Algorithms in Java',
    author: 'Michael T. Goodrich, Roberto Tamassia & Michael H. Goldwasser',
    subject: 'Data Structures',
    difficulty: 'Intermediate',
    topics: ['Trees', 'Heaps', 'Graphs'],
    description:
      'Structured coverage of linked structures, balanced trees, priority queues, and graphs.',
  },
  {
    title: 'A Common-Sense Guide to Data Structures and Algorithms',
    author: 'Jay Wengrow',
    subject: 'Data Structures',
    difficulty: 'Beginner',
    topics: ['Big-O', 'Hash Tables', 'Recursion'],
    description: 'Intuitive introduction to complexity analysis and foundational data structures.',
  },
  {
    title: 'Data Structures and Algorithm Analysis in C++',
    author: 'Mark Allen Weiss',
    subject: 'Data Structures',
    difficulty: 'Intermediate',
    topics: ['AVL Trees', 'Hashing', 'Sorting'],
    description:
      'Rigorous treatment of algorithm analysis alongside practical C++ implementations.',
  },
  {
    title: 'Fundamentals of Data Structures in C',
    author: 'Ellis Horowitz, Sartaj Sahni & Susan Anderson-Freed',
    subject: 'Data Structures',
    difficulty: 'Intermediate',
    topics: ['Stacks', 'Queues', 'B-Trees'],
    description:
      'Classic engineering textbook detailing arrays, stacks, sparse matrices, and graph representations.',
  },
  {
    title: 'Open Data Structures',
    author: 'Pat Morin',
    subject: 'Data Structures',
    difficulty: 'Beginner',
    topics: ['Lists', 'Skip Lists', 'Binary Trees'],
    description:
      'Accessible introduction to array-based lists, skip lists, and balanced search trees.',
  },
  {
    title: 'Advanced Data Structures',
    author: 'Peter Brass',
    subject: 'Data Structures',
    difficulty: 'Advanced',
    topics: ['Segment Trees', 'Tries', 'Persistent Structures'],
    description:
      'Specialized data structures for geometric queries, string matching, and dynamic graphs.',
  },

  // Algorithms (6)
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest & Clifford Stein',
    subject: 'Algorithms',
    difficulty: 'Advanced',
    topics: ['Dynamic Programming', 'Graph Algorithms', 'NP-Completeness'],
    description:
      'Comprehensive reference covering design, correctness proofs, and asymptotic analysis.',
  },
  {
    title: 'Grokking Algorithms',
    author: 'Aditya Bhargava',
    subject: 'Algorithms',
    difficulty: 'Beginner',
    topics: ['Binary Search', 'BFS', 'Dijkstra'],
    description: 'Illustrated guide simplifying search, graph traversal, and dynamic programming.',
  },
  {
    title: 'Algorithm Design',
    author: 'Jon Kleinberg & Eva Tardos',
    subject: 'Algorithms',
    difficulty: 'Intermediate',
    topics: ['Greedy Algorithms', 'Network Flow', 'Divide and Conquer'],
    description:
      'Problem-driven exploration of algorithmic techniques and computational intractability.',
  },
  {
    title: 'The Algorithm Design Manual',
    author: 'Steven S. Skiena',
    subject: 'Algorithms',
    difficulty: 'Intermediate',
    topics: ['Heuristics', 'Graph Modeling', 'Combinatorics'],
    description:
      'Practical guide pairing algorithm design principles with real-world problem catalogs.',
  },
  {
    title: 'Algorithms',
    author: 'Robert Sedgewick & Kevin Wayne',
    subject: 'Algorithms',
    difficulty: 'Intermediate',
    topics: ['Sorting', 'Shortest Paths', 'String Algorithms'],
    description: 'Balanced blend of mathematical analysis and clean Java implementations.',
  },
  {
    title: 'Competitive Programming 4',
    author: 'Steven Halim, Felix Halim & Suhendry Effendy',
    subject: 'Algorithms',
    difficulty: 'Advanced',
    topics: ['Graph Theory', 'Range Queries', 'Bitmasks'],
    description:
      'Structured problem-solving patterns for algorithmic contests and technical interviews.',
  },

  // Operating Systems (6)
  {
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz, Peter Baer Galvin & Greg Gagne',
    subject: 'Operating Systems',
    difficulty: 'Intermediate',
    topics: ['Processes', 'Scheduling', 'Virtual Memory'],
    description:
      'Standard textbook detailing process synchronization, deadlocks, memory, and storage.',
  },
  {
    title: 'Operating Systems: Three Easy Pieces',
    author: 'Remzi H. Arpaci-Dusseau & Andrea C. Arpaci-Dusseau',
    subject: 'Operating Systems',
    difficulty: 'Beginner',
    topics: ['Virtualization', 'Concurrency', 'Persistence'],
    description:
      'Clear systems exploration structured around virtualization, concurrency, and persistence.',
  },
  {
    title: 'Modern Operating Systems',
    author: 'Andrew S. Tanenbaum & Herbert Bos',
    subject: 'Operating Systems',
    difficulty: 'Intermediate',
    topics: ['File Systems', 'Deadlocks', 'Security'],
    description: 'Architectural examination of kernels, memory management, and I/O subsystems.',
  },
  {
    title: 'Linux Kernel Development',
    author: 'Robert Love',
    subject: 'Operating Systems',
    difficulty: 'Advanced',
    topics: ['Kernel', 'Interrupts', 'System Calls'],
    description: 'Practical guide to the design and implementation of the Linux kernel internals.',
  },
  {
    title: 'The Linux Programming Interface',
    author: 'Michael Kerrisk',
    subject: 'Operating Systems',
    difficulty: 'Advanced',
    topics: ['POSIX', 'IPC', 'Sockets'],
    description: 'Authoritative reference on Linux and UNIX system programming APIs.',
  },
  {
    title: 'Operating Systems: Internals and Design Principles',
    author: 'William Stallings',
    subject: 'Operating Systems',
    difficulty: 'Intermediate',
    topics: ['Threads', 'Scheduling', 'Embedded OS'],
    description: 'Design principles covering multithreading, SMP scheduling, and virtual machines.',
  },

  // DBMS (6)
  {
    title: 'Database System Concepts',
    author: 'Abraham Silberschatz, Henry F. Korth & S. Sudarshan',
    subject: 'DBMS',
    difficulty: 'Intermediate',
    topics: ['Relational Model', 'SQL', 'Transactions'],
    description:
      'Comprehensive coverage of relational schemas, normalization, indexing, and recovery.',
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    subject: 'DBMS',
    difficulty: 'Advanced',
    topics: ['Replication', 'Partitioning', 'Distributed Consensus'],
    description:
      'Deep architectural principles behind reliable, scalable, and maintainable data systems.',
  },
  {
    title: 'Fundamentals of Database Systems',
    author: 'Ramez Elmasri & Shamkant B. Navathe',
    subject: 'DBMS',
    difficulty: 'Beginner',
    topics: ['ER Modeling', 'Normalization', 'Query Processing'],
    description: 'Foundational concepts of entity-relationship modeling, SQL, and database design.',
  },
  {
    title: 'Database Management Systems',
    author: 'Raghu Ramakrishnan & Johannes Gehrke',
    subject: 'DBMS',
    difficulty: 'Intermediate',
    topics: ['B+ Trees', 'Query Optimization', 'Concurrency Control'],
    description: 'Detailed analysis of storage engines, indexing, and transaction serializability.',
  },
  {
    title: 'Learning SQL',
    author: 'Alan Beaulieu',
    subject: 'DBMS',
    difficulty: 'Beginner',
    topics: ['Joins', 'Aggregations', 'Subqueries'],
    description: 'Step-by-step guide to querying and manipulating relational databases with SQL.',
  },
  {
    title: 'SQL Performance Explained',
    author: 'Markus Winand',
    subject: 'DBMS',
    difficulty: 'Intermediate',
    topics: ['Indexes', 'Execution Plans', 'Joins'],
    description:
      'Developer-focused guide to understanding database indexes and tuning SQL queries.',
  },

  // Computer Networks (6)
  {
    title: 'Computer Networking: A Top-Down Approach',
    author: 'James F. Kurose & Keith W. Ross',
    subject: 'Computer Networks',
    difficulty: 'Beginner',
    topics: ['HTTP', 'TCP/IP', 'Routing'],
    description:
      'Application-first journey through the internet protocol stack and network security.',
  },
  {
    title: 'Computer Networks',
    author: 'Andrew S. Tanenbaum & David J. Wetherall',
    subject: 'Computer Networks',
    difficulty: 'Intermediate',
    topics: ['Physical Layer', 'MAC', 'Transport Protocols'],
    description: 'Layered examination of wired, wireless, and optical networking protocols.',
  },
  {
    title: 'TCP/IP Illustrated, Volume 1',
    author: 'Kevin R. Fall & W. Richard Stevens',
    subject: 'Computer Networks',
    difficulty: 'Advanced',
    topics: ['Packets', 'Congestion Control', 'DNS'],
    description:
      'Packet-level inspection of core internet protocols in real operational environments.',
  },
  {
    title: 'Data Communications and Networking',
    author: 'Behrouz A. Forouzan',
    subject: 'Computer Networks',
    difficulty: 'Beginner',
    topics: ['Signals', 'Switching', 'Addressing'],
    description: 'Accessible textbook covering transmission media, framing, and IP addressing.',
  },
  {
    title: 'High Performance Browser Networking',
    author: 'Ilya Grigorik',
    subject: 'Computer Networks',
    difficulty: 'Intermediate',
    topics: ['TLS', 'HTTP/2', 'WebSockets'],
    description:
      'Practical guide to latency, transport behavior, and optimizing modern web protocols.',
  },
  {
    title: 'Network Warrior',
    author: 'Gary A. Donahue',
    subject: 'Computer Networks',
    difficulty: 'Intermediate',
    topics: ['Switching', 'VLANs', 'Firewalls'],
    description:
      'Operational networking practices for routers, switches, and enterprise topologies.',
  },

  // Artificial Intelligence (6)
  {
    title: 'Artificial Intelligence: A Modern Approach',
    author: 'Stuart Russell & Peter Norvig',
    subject: 'Artificial Intelligence',
    difficulty: 'Intermediate',
    topics: ['Search', 'Knowledge Representation', 'Planning'],
    description:
      'Foundational text spanning intelligent agents, search, logic, and probabilistic reasoning.',
  },
  {
    title: 'Artificial Intelligence for Humans: Fundamental Algorithms',
    author: 'Jeff Heaton',
    subject: 'Artificial Intelligence',
    difficulty: 'Beginner',
    topics: ['Distance Metrics', 'Clustering', 'Optimization'],
    description: 'Intuitive mathematical introduction to core artificial intelligence algorithms.',
  },
  {
    title: 'Reinforcement Learning: An Introduction',
    author: 'Richard S. Sutton & Andrew G. Barto',
    subject: 'Artificial Intelligence',
    difficulty: 'Advanced',
    topics: ['MDP', 'Q-Learning', 'Policy Gradients'],
    description: 'Authoritative textbook on sequential decision-making and reinforcement learning.',
  },
  {
    title: 'Probabilistic Robotics',
    author: 'Sebastian Thrun, Wolfram Burgard & Dieter Fox',
    subject: 'Artificial Intelligence',
    difficulty: 'Advanced',
    topics: ['SLAM', 'Kalman Filters', 'Localization'],
    description:
      'Probabilistic inference techniques for indoor navigation, mapping, and autonomous agents.',
  },
  {
    title: 'AI Engineering',
    author: 'Chip Huyen',
    subject: 'Artificial Intelligence',
    difficulty: 'Intermediate',
    topics: ['Foundation Models', 'RAG', 'Evaluation'],
    description:
      'Engineering practices for building, evaluating, and deploying applied AI applications.',
  },
  {
    title: 'Paradigms of Artificial Intelligence Programming',
    author: 'Peter Norvig',
    subject: 'Artificial Intelligence',
    difficulty: 'Advanced',
    topics: ['Symbolic AI', 'Search', 'Compilers'],
    description: 'Classic exploration of symbolic reasoning, rule systems, and search techniques.',
  },

  // Machine Learning (6)
  {
    title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
    author: 'Aurélien Géron',
    subject: 'Machine Learning',
    difficulty: 'Intermediate',
    topics: ['Classification', 'Neural Networks', 'Pipelines'],
    description:
      'Practical, code-first guide to supervised learning and deep neural architectures.',
  },
  {
    title: 'Pattern Recognition and Machine Learning',
    author: 'Christopher M. Bishop',
    subject: 'Machine Learning',
    difficulty: 'Advanced',
    topics: ['Bayesian Inference', 'Graphical Models', 'Kernels'],
    description: 'Mathematical foundation of statistical pattern recognition and machine learning.',
  },
  {
    title: 'The Hundred-Page Machine Learning Book',
    author: 'Andriy Burkov',
    subject: 'Machine Learning',
    difficulty: 'Beginner',
    topics: ['Supervised Learning', 'Trees', 'Regularization'],
    description:
      'Concise overview of core machine learning models, math intuition, and evaluation.',
  },
  {
    title: 'Deep Learning',
    author: 'Ian Goodfellow, Yoshua Bengio & Aaron Courville',
    subject: 'Machine Learning',
    difficulty: 'Advanced',
    topics: ['CNNs', 'Optimization', 'Representation Learning'],
    description:
      'Comprehensive theoretical reference for deep neural networks and generative models.',
  },
  {
    title: 'Machine Learning Yearning',
    author: 'Andrew Ng',
    subject: 'Machine Learning',
    difficulty: 'Beginner',
    topics: ['Error Analysis', 'Validation Splits', 'Bias-Variance'],
    description:
      'Practical guidance on structuring and diagnosing real-world machine learning projects.',
  },
  {
    title: 'Understanding Machine Learning: From Theory to Algorithms',
    author: 'Shai Shalev-Shwartz & Shai Ben-David',
    subject: 'Machine Learning',
    difficulty: 'Advanced',
    topics: ['PAC Learning', 'VC Dimension', 'Convex Optimization'],
    description: 'Theoretical foundations connecting statistical learning bounds to optimization.',
  },

  // Cybersecurity (6)
  {
    title: 'Computer Security: Principles and Practice',
    author: 'William Stallings & Lawrie Brown',
    subject: 'Cybersecurity',
    difficulty: 'Intermediate',
    topics: ['Authentication', 'Access Control', 'Cryptography'],
    description:
      'Balanced coverage of software security, network defense, and cryptographic mechanisms.',
  },
  {
    title: 'The Web Application Hacker’s Handbook',
    author: 'Dafydd Stuttard & Marcus Pinto',
    subject: 'Cybersecurity',
    difficulty: 'Intermediate',
    topics: ['OWASP', 'Input Validation', 'Session Security'],
    description:
      'Methodical analysis of common web vulnerabilities and defensive hardening strategies.',
  },
  {
    title: 'Serious Cryptography',
    author: 'Jean-Philippe Aumasson',
    subject: 'Cybersecurity',
    difficulty: 'Intermediate',
    topics: ['AES', 'TLS', 'Public-Key Crypto'],
    description:
      'Practical introduction to modern cryptographic primitives and common implementation pitfalls.',
  },
  {
    title: 'Security Engineering',
    author: 'Ross Anderson',
    subject: 'Cybersecurity',
    difficulty: 'Advanced',
    topics: ['Threat Modeling', 'Protocols', 'Resilience'],
    description:
      'Systems-level exploration of designing dependable, attack-resistant sociotechnical systems.',
  },
  {
    title: 'Hacking: The Art of Exploitation',
    author: 'Jon Erickson',
    subject: 'Cybersecurity',
    difficulty: 'Advanced',
    topics: ['Memory Safety', 'Assembly', 'Networking'],
    description:
      'Low-level examination of memory layout, stack discipline, and defensive security fundamentals.',
  },
  {
    title: 'Cybersecurity Essentials',
    author: 'Charles J. Brooks, Christopher Grow, Philip Craig & Donald Short',
    subject: 'Cybersecurity',
    difficulty: 'Beginner',
    topics: ['Risk Management', 'Network Defense', 'Identity'],
    description:
      'Introductory guide to security domains, asset protection, and operational defense.',
  },

  // Engineering Mathematics (6)
  {
    title: 'Advanced Engineering Mathematics',
    author: 'Erwin Kreyszig',
    subject: 'Engineering Mathematics',
    difficulty: 'Intermediate',
    topics: ['Differential Equations', 'Linear Algebra', 'Fourier Analysis'],
    description:
      'Comprehensive mathematical reference for engineering analysis and applied modeling.',
  },
  {
    title: 'Linear Algebra and Its Applications',
    author: 'Gilbert Strang',
    subject: 'Engineering Mathematics',
    difficulty: 'Beginner',
    topics: ['Vector Spaces', 'Eigenvalues', 'SVD'],
    description:
      'Intuitive and rigorous introduction to matrices, orthogonality, and linear transformations.',
  },
  {
    title: 'Discrete Mathematics and Its Applications',
    author: 'Kenneth H. Rosen',
    subject: 'Engineering Mathematics',
    difficulty: 'Beginner',
    topics: ['Logic', 'Combinatorics', 'Graph Theory'],
    description:
      'Core discrete structures, proofs, induction, and graph theory for computing students.',
  },
  {
    title: 'Introduction to Probability',
    author: 'Joseph K. Blitzstein & Jessica Hwang',
    subject: 'Engineering Mathematics',
    difficulty: 'Intermediate',
    topics: ['Random Variables', 'Bayes Theorem', 'Markov Chains'],
    description:
      'Story-driven development of probability distributions, expectation, and conditioning.',
  },
  {
    title: 'Concrete Mathematics',
    author: 'Ronald L. Graham, Donald E. Knuth & Oren Patashnik',
    subject: 'Engineering Mathematics',
    difficulty: 'Advanced',
    topics: ['Recurrences', 'Generating Functions', 'Asymptotics'],
    description: 'Mathematical foundations supporting algorithm analysis and combinatorics.',
  },
  {
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    subject: 'Engineering Mathematics',
    difficulty: 'Beginner',
    topics: ['Derivatives', 'Integrals', 'Multivariable'],
    description: 'Structured single- and multi-variable calculus with engineering applications.',
  },

  // Software Engineering (6)
  {
    title: 'Software Engineering',
    author: 'Ian Sommerville',
    subject: 'Software Engineering',
    difficulty: 'Beginner',
    topics: ['Requirements', 'Architecture', 'Verification'],
    description:
      'Broad lifecycle coverage from requirements engineering to software testing and maintenance.',
  },
  {
    title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
    author: 'Erich Gamma, Richard Helm, Ralph Johnson & John Vlissides',
    subject: 'Software Engineering',
    difficulty: 'Intermediate',
    topics: ['Creational', 'Structural', 'Behavioral Patterns'],
    description: 'Catalog of foundational object-oriented design patterns and trade-offs.',
  },
  {
    title: 'Fundamentals of Software Architecture',
    author: 'Mark Richards & Neal Ford',
    subject: 'Software Engineering',
    difficulty: 'Intermediate',
    topics: ['Modularity', 'Microservices', 'Trade-offs'],
    description:
      'Modern perspective on architectural styles, fitness functions, and system decomposition.',
  },
  {
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    subject: 'Software Engineering',
    difficulty: 'Intermediate',
    topics: ['Boundaries', 'Dependency Rule', 'Components'],
    description:
      'Guidance on separating business policies from frameworks, UI, and persistence layers.',
  },
  {
    title: 'Software Engineering at Google',
    author: 'Titus Winters, Tom Manshreck & Hyrum Wright',
    subject: 'Software Engineering',
    difficulty: 'Advanced',
    topics: ['Code Review', 'Testing', 'Sustainability'],
    description:
      'Lessons on scaling engineering culture, automated testing, and long-lived codebases.',
  },
  {
    title: 'Refactoring',
    author: 'Martin Fowler',
    subject: 'Software Engineering',
    difficulty: 'Intermediate',
    topics: ['Code Smells', 'Test Safety', 'Incremental Design'],
    description:
      'Catalog of safe transformations to improve existing software structure without altering behavior.',
  },

  // Web Development (6)
  {
    title: 'Eloquent JavaScript',
    author: 'Marijn Haverbeke',
    subject: 'Web Development',
    difficulty: 'Beginner',
    topics: ['JavaScript', 'DOM', 'Async Programming'],
    description:
      'Clear introduction to modern JavaScript, browser APIs, and asynchronous control flow.',
  },
  {
    title: 'Learning TypeScript',
    author: 'Josh Goldberg',
    subject: 'Web Development',
    difficulty: 'Beginner',
    topics: ['Type System', 'Generics', 'Interfaces'],
    description:
      'Practical guide to leveraging TypeScript type safety in frontend and full-stack projects.',
  },
  {
    title: 'Designing Web APIs',
    author: 'Brenda Jin, Saurabh Sahni & Amir Shevat',
    subject: 'Web Development',
    difficulty: 'Intermediate',
    topics: ['REST', 'Pagination', 'Developer Experience'],
    description: 'Patterns for building consistent, evolvable, and well-documented HTTP APIs.',
  },
  {
    title: 'Inclusive Design Patterns',
    author: 'Heydon Pickering',
    subject: 'Web Development',
    difficulty: 'Intermediate',
    topics: ['Accessibility', 'ARIA', 'Keyboard Navigation'],
    description: 'Practical approaches to crafting accessible, keyboard-friendly web interfaces.',
  },
  {
    title: 'CSS Secrets',
    author: 'Lea Verou',
    subject: 'Web Development',
    difficulty: 'Intermediate',
    topics: ['Layout', 'Typography', 'Visual Craft'],
    description:
      'Problem-solving techniques for clean, responsive, maintainable CSS design systems.',
  },
  {
    title: 'Fluent React',
    author: 'Tejas Kumar',
    subject: 'Web Development',
    difficulty: 'Advanced',
    topics: ['Reconciliation', 'Concurrency', 'Performance'],
    description:
      'Deep dive into React rendering internals, hooks architecture, and performance tuning.',
  },

  // Cloud Computing (6)
  {
    title: 'Cloud Native Patterns',
    author: 'Cornelia Davis',
    subject: 'Cloud Computing',
    difficulty: 'Intermediate',
    topics: ['Stateless Apps', 'Event Driven', 'Resilience'],
    description:
      'Architectural patterns for resilient distributed applications running in cloud environments.',
  },
  {
    title: 'Kubernetes in Action',
    author: 'Marko Luksa',
    subject: 'Cloud Computing',
    difficulty: 'Intermediate',
    topics: ['Containers', 'Pods', 'Orchestration'],
    description:
      'Thorough introduction to container orchestration, scheduling, and service discovery.',
  },
  {
    title: 'Site Reliability Engineering',
    author: 'Betsy Beyer, Chris Jones, Jennifer Petoff & Niall Richard Murphy',
    subject: 'Cloud Computing',
    difficulty: 'Advanced',
    topics: ['SLOs', 'Observability', 'Incident Response'],
    description:
      'Operational engineering principles for running reliable large-scale production systems.',
  },
  {
    title: 'Terraform: Up & Running',
    author: 'Yevgeniy Brikman',
    subject: 'Cloud Computing',
    difficulty: 'Beginner',
    topics: ['Infrastructure as Code', 'Modules', 'State'],
    description:
      'Hands-on guide to declarative infrastructure provisioning and environment management.',
  },
  {
    title: 'Distributed Systems',
    author: 'Maarten van Steen & Andrew S. Tanenbaum',
    subject: 'Cloud Computing',
    difficulty: 'Advanced',
    topics: ['Consistency', 'Fault Tolerance', 'Coordination'],
    description:
      'Core concepts of distributed architectures, clock synchronization, and consensus.',
  },
  {
    title: 'Cloud Computing: Concepts, Technology & Architecture',
    author: 'Thomas Erl, Ricardo Puttini & Zaigham Mahmood',
    subject: 'Cloud Computing',
    difficulty: 'Beginner',
    topics: ['IaaS', 'PaaS', 'Virtualization'],
    description: 'Foundational taxonomy of cloud service models, elasticity, and multi-tenancy.',
  },

  // Electronics (6)
  {
    title: 'The Art of Electronics',
    author: 'Paul Horowitz & Winfield Hill',
    subject: 'Electronics',
    difficulty: 'Intermediate',
    topics: ['Analog Circuits', 'Op-Amps', 'Microcontrollers'],
    description: 'Classic practical guide to designing analog and digital electronic circuits.',
  },
  {
    title: 'Digital Design',
    author: 'M. Morris Mano & Michael D. Ciletti',
    subject: 'Electronics',
    difficulty: 'Beginner',
    topics: ['Logic Gates', 'Sequential Circuits', 'HDL'],
    description:
      'Clear foundation in Boolean algebra, combinational logic, and finite state machines.',
  },
  {
    title: 'Microelectronic Circuits',
    author: 'Adel S. Sedra & Kenneth C. Smith',
    subject: 'Electronics',
    difficulty: 'Intermediate',
    topics: ['Semiconductors', 'MOSFETs', 'Amplifiers'],
    description:
      'Detailed engineering textbook on solid-state devices and integrated circuit analysis.',
  },
  {
    title: 'Making Embedded Systems',
    author: 'Elecia White',
    subject: 'Electronics',
    difficulty: 'Intermediate',
    topics: ['Firmware', 'RTOS', 'Hardware Interfaces'],
    description: 'Practical design patterns for resource-constrained microcontrollers and sensors.',
  },
  {
    title: 'Signals and Systems',
    author: 'Alan V. Oppenheim, Alan S. Willsky & S. Hamid Nawab',
    subject: 'Electronics',
    difficulty: 'Advanced',
    topics: ['Fourier Transform', 'Laplace', 'Sampling'],
    description: 'Mathematical foundations of continuous-time and discrete-time signal processing.',
  },
  {
    title: 'Practical Electronics for Inventors',
    author: 'Paul Scherz & Simon Monk',
    subject: 'Electronics',
    difficulty: 'Beginner',
    topics: ['Components', 'Sensors', 'Prototyping'],
    description: 'Accessible guide to electronic components, schematics, and hardware prototyping.',
  },

  // General Reading (6)
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    subject: 'General Reading',
    difficulty: 'Beginner',
    topics: ['Study Habits', 'Productivity', 'Focus'],
    description: 'Actionable framework for building consistent daily learning and focus habits.',
  },
  {
    title: 'Deep Work',
    author: 'Cal Newport',
    subject: 'General Reading',
    difficulty: 'Beginner',
    topics: ['Concentration', 'Academic Focus', 'Time Management'],
    description:
      'Strategies for cultivating distraction-free focus during demanding intellectual study.',
  },
  {
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    subject: 'General Reading',
    difficulty: 'Beginner',
    topics: ['Usability', 'Signifiers', 'Human-Centered Design'],
    description:
      'Foundational exploration of affordances, feedback, and intuitive spatial and product design.',
  },
  {
    title: 'Gödel, Escher, Bach: An Eternal Golden Braid',
    author: 'Douglas Hofstadter',
    subject: 'General Reading',
    difficulty: 'Advanced',
    topics: ['Recursion', 'Logic', 'Cognition'],
    description:
      'Interdisciplinary meditation on formal systems, symmetry, and emergent intelligence.',
  },
  {
    title: 'A Mind for Numbers',
    author: 'Barbara Oakley',
    subject: 'General Reading',
    difficulty: 'Beginner',
    topics: ['Learning Science', 'STEM Study', 'Memory'],
    description:
      'Evidence-based study techniques for mastering mathematics, science, and engineering.',
  },
  {
    title: 'The Innovators',
    author: 'Walter Isaacson',
    subject: 'General Reading',
    difficulty: 'Beginner',
    topics: ['Computing History', 'Collaboration', 'Engineering'],
    description:
      'Chronicle of the pioneers who built modern computing, software, and the internet.',
  },
]

export const ALL_SUBJECTS: SubjectCategory[] = Object.keys(SUBJECT_VISUALS) as SubjectCategory[]

export const INITIAL_BOOKS: Book[] = BOOK_SEEDS.map((seed, index) => {
  const visuals = SUBJECT_VISUALS[seed.subject]
  const palette = BOOK_PALETTES[(index * 5 + seed.subject.length) % BOOK_PALETTES.length]
  const motif = COVER_MOTIFS[(index + seed.title.length) % COVER_MOTIFS.length]
  const seq = String(index + 1).padStart(3, '0')
  const id = `book-${seq}`
  const resolved = RESOLVED_COVERS[id]
  return {
    id,
    title: seed.title,
    author: seed.author,
    description: seed.description,
    isbn: resolved?.isbn,
    coverUrl: resolved?.coverUrl,
    subject: seed.subject,
    category:
      seed.subject === 'General Reading'
        ? 'Study & Design'
        : seed.subject === 'Electronics' || seed.subject === 'Engineering Mathematics'
          ? 'Core Engineering'
          : 'Computer Science',
    difficulty: seed.difficulty,
    topics: seed.topics,
    edition: seed.edition,
    coverMotif: motif,
    coverAccent: palette.accent,
    coverSecondary: palette.secondary,
    callNumber: `${visuals.callPrefix}.${seq}`,
  }
})
