/* ==========================================================================
   Ryan's Interactive Computing & AI Learning Portal -- Offline Engine
   Pure Vanilla JS | Zero CDN / External Dependencies | Works over file://
   ========================================================================== */

(function () {
  "use strict";

  // ------------------------------------------------------------------------
  // Safe Storage Helpers (works even under strict file:// browser settings)
  // ------------------------------------------------------------------------
  const STORAGE_PROGRESS_KEY = "ryans_handbook_completed_chapters_v1";
  const STORAGE_THEME_KEY = "ryans_handbook_theme_v1";

  function safeStorageGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      // Ignore storage quota / file:// privacy blocks silently
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ------------------------------------------------------------------------
  // DATA: All 38 Handbook Chapters (Exact Relative Paths from portal/)
  // ------------------------------------------------------------------------
  const TRACK_META = {
    0: { name: "Track 0: Start Here & Orientation", color: "#6366f1" },
    1: { name: "Track 1: Applied Computing Foundations", color: "#0d9488" },
    2: { name: "Track 2: Software Engineering & Craft", color: "#d97706" },
    3: { name: "Track 3: Artificial Intelligence & Machine Learning", color: "#7c3aed" },
  };

  const CURRICULUM = [
    // Track 0 -- 00-start-here (4 chapters)
    { id: "00-01", track: 0, part: "Part 00", title: "The Big Map of Computing & AI", mins: 10, blurb: "Your bird's-eye map connecting hardware, software, networks, and modern AI.", path: "../00-start-here/01-the-big-map.md" },
    { id: "00-02", track: 0, part: "Part 00", title: "How to Learn Without Overwhelm", mins: 8, blurb: "Practical habits for pacing yourself, building mental models, and having fun.", path: "../00-start-here/02-how-to-learn-without-overwhelm.md" },
    { id: "00-03", track: 0, part: "Part 00", title: "Plain-English Glossary", mins: 15, blurb: "Quick zero-jargon definitions for 100+ essential computing and AI terms.", path: "../00-start-here/03-plain-english-glossary.md" },
    { id: "00-04", track: 0, part: "Part 00", title: "12-Month Builder Roadmap", mins: 12, blurb: "Month-by-month project milestones to turn reading into real creations.", path: "../00-start-here/04-12-month-builder-roadmap.md" },

    // Track 1 -- 01-inside-the-machine (4 chapters)
    { id: "01-01", track: 1, part: "Part 01", title: "Electricity, Binary, and Data", mins: 15, blurb: "How ON/OFF voltage signals represent numbers, text (ASCII), pixels, and sound.", path: "../01-inside-the-machine/01-electricity-binary-and-data.md" },
    { id: "01-02", track: 1, part: "Part 01", title: "Logic Gates and Boolean Magic", mins: 15, blurb: "Building NOT, AND, OR, XOR, and real arithmetic circuits from tiny switches.", path: "../01-inside-the-machine/02-logic-gates-and-boolean-magic.md" },
    { id: "01-03", track: 1, part: "Part 01", title: "CPU, Memory, Storage, and GPU", mins: 16, blurb: "The fetch-decode-execute cycle, RAM vs. SSDs, and why GPUs power AI.", path: "../01-inside-the-machine/03-cpu-memory-storage-and-gpu.md" },
    { id: "01-04", track: 1, part: "Part 01", title: "Operating Systems and the Command Line", mins: 15, blurb: "How Windows/Linux/macOS juggle apps, files, processes, and terminal commands.", path: "../01-inside-the-machine/04-operating-systems-and-command-line.md" },

    // Track 1 -- 02-programming-and-algorithms (3 chapters)
    { id: "02-01", track: 1, part: "Part 02", title: "Programming Languages and Core Concepts", mins: 16, blurb: "Variables, loops, functions, compilers vs. interpreters, and thinking in code.", path: "../02-programming-and-algorithms/01-programming-languages-and-core-concepts.md" },
    { id: "02-02", track: 1, part: "Part 02", title: "Data Structures: Organizing Information", mins: 18, blurb: "Arrays, hash maps, stacks, queues, trees, and graphs -- picking the right container.", path: "../02-programming-and-algorithms/02-data-structures-organizing-information.md" },
    { id: "02-03", track: 1, part: "Part 02", title: "Algorithms and Big-O Intuition", mins: 18, blurb: "Searching, sorting, recursion, and why scaling speed matters on big data.", path: "../02-programming-and-algorithms/03-algorithms-and-big-o-intuition.md" },

    // Track 1 -- 03-networks-data-cloud-security (4 chapters)
    { id: "03-01", track: 1, part: "Part 03", title: "How the Internet Works", mins: 16, blurb: "DNS, IP addresses, TCP packets, HTTP/HTTPS, and how a webpage reaches your screen.", path: "../03-networks-data-cloud-security/01-how-the-internet-works.md" },
    { id: "03-02", track: 1, part: "Part 03", title: "Databases: SQL and NoSQL", mins: 15, blurb: "Storing, indexing, and querying structured tables vs. flexible documents.", path: "../03-networks-data-cloud-security/02-databases-sql-and-nosql.md" },
    { id: "03-03", track: 1, part: "Part 03", title: "Cloud, Containers, and Distributed Systems", mins: 16, blurb: "Data centers, Docker containers, load balancers, and staying online 24/7.", path: "../03-networks-data-cloud-security/03-cloud-containers-and-distributed-systems.md" },
    { id: "03-04", track: 1, part: "Part 03", title: "Cybersecurity and Cryptography", mins: 18, blurb: "Hashing, encryption, public/private keys, HTTPS locks, and staying safe online.", path: "../03-networks-data-cloud-security/04-cybersecurity-and-cryptography.md" },

    // Track 2 -- 04-software-engineering-core (4 chapters)
    { id: "04-01", track: 2, part: "Part 04", title: "Software Lifecycle and Agile", mins: 14, blurb: "Turning a fuzzy idea into requirements, sprints, releases, and real user feedback.", path: "../04-software-engineering-core/01-software-lifecycle-and-agile.md" },
    { id: "04-02", track: 2, part: "Part 04", title: "Clean Code, Modularity, and Refactoring", mins: 16, blurb: "Writing readable code for humans, breaking up mega-functions, and avoiding tech debt.", path: "../04-software-engineering-core/02-clean-code-modularity-and-refactoring.md" },
    { id: "04-03", track: 2, part: "Part 04", title: "Software Architecture and Design Patterns", mins: 18, blurb: "APIs, layered architecture, MVC, events, and reusable blueprints for big apps.", path: "../04-software-engineering-core/03-software-architecture-and-design-patterns.md" },
    { id: "04-04", track: 2, part: "Part 04", title: "System Design at Real Scale", mins: 18, blurb: "Caching, queues, CDNs, sharding, and how apps serve millions of users smoothly.", path: "../04-software-engineering-core/04-system-design-at-real-scale.md" },

    // Track 2 -- 05-engineering-craft-and-devops (4 chapters)
    { id: "05-01", track: 2, part: "Part 05", title: "Git, GitHub, and Team Workflow", mins: 15, blurb: "Commits, branches, pull requests, code reviews, and never losing your work.", path: "../05-engineering-craft-and-devops/01-git-github-and-team-workflow.md" },
    { id: "05-02", track: 2, part: "Part 05", title: "Testing, Debugging, and Observability", mins: 16, blurb: "Unit tests, systematic bug-hunting, logs, metrics, and catching issues early.", path: "../05-engineering-craft-and-devops/02-testing-debugging-and-observability.md" },
    { id: "05-03", track: 2, part: "Part 05", title: "DevOps, CI/CD, and Production Ops", mins: 15, blurb: "Automated build pipelines, safe deployments, rollbacks, and reliability engineering.", path: "../05-engineering-craft-and-devops/03-devops-cicd-and-production-ops.md" },
    { id: "05-04", track: 2, part: "Part 05", title: "UX, Accessibility, and Engineering Ethics", mins: 14, blurb: "Designing joyful apps for everyone -- including privacy, fairness, and accessibility.", path: "../05-engineering-craft-and-devops/04-ux-accessibility-and-engineering-ethics.md" },

    // Track 3 -- 06-ai-and-math-intuition (2 chapters)
    { id: "06-01", track: 3, part: "Part 06", title: "What AI Is: Search, Rules vs. Learning", mins: 14, blurb: "Separating sci-fi hype from reality: game-tree search, expert rules, and ML.", path: "../06-ai-and-math-intuition/01-what-ai-is-search-rules-vs-learning.md" },
    { id: "06-02", track: 3, part: "Part 06", title: "Friendly Math for AI", mins: 18, blurb: "Visual intuition for vectors, dot products, slopes (derivatives), and probability.", path: "../06-ai-and-math-intuition/02-friendly-math-for-ai.md" },

    // Track 3 -- 07-classical-machine-learning (5 chapters)
    { id: "07-01", track: 3, part: "Part 07", title: "How Machines Learn from Data", mins: 16, blurb: "Features, labels, loss functions, gradient descent, and the training loop.", path: "../07-classical-machine-learning/01-how-machines-learn-from-data.md" },
    { id: "07-02", track: 3, part: "Part 07", title: "Supervised Learning", mins: 16, blurb: "Linear regression, k-NN, decision trees, and random forests for prediction.", path: "../07-classical-machine-learning/02-supervised-learning.md" },
    { id: "07-03", track: 3, part: "Part 07", title: "Unsupervised Learning and Recommenders", mins: 15, blurb: "Clustering patterns without labels and how streaming apps recommend favorites.", path: "../07-classical-machine-learning/03-unsupervised-learning-and-recommenders.md" },
    { id: "07-04", track: 3, part: "Part 07", title: "Reinforcement Learning", mins: 15, blurb: "Agents, rewards, exploration vs. exploitation, and learning games by trial and error.", path: "../07-classical-machine-learning/04-reinforcement-learning.md" },
    { id: "07-05", track: 3, part: "Part 07", title: "Evaluating Models Without Getting Fooled", mins: 16, blurb: "Train/test splits, overfitting, confusion matrices, precision, recall, and F1.", path: "../07-classical-machine-learning/05-evaluating-models-without-getting-fooled.md" },

    // Track 3 -- 08-deep-learning (3 chapters)
    { id: "08-01", track: 3, part: "Part 08", title: "Neural Networks and Backpropagation", mins: 18, blurb: "Multi-layer networks, activation functions, and how errors flow backwards to teach weights.", path: "../08-deep-learning/01-neural-networks-and-backpropagation.md" },
    { id: "08-02", track: 3, part: "Part 08", title: "Computer Vision and CNNs", mins: 16, blurb: "How filters scan pixels for edges, shapes, and objects inside Convolutional Neural Nets.", path: "../08-deep-learning/02-computer-vision-and-cnns.md" },
    { id: "08-03", track: 3, part: "Part 08", title: "Sequences, Embeddings, and Language Before Transformers", mins: 16, blurb: "Turning words into meaning coordinates (embeddings) and how RNNs processed text.", path: "../08-deep-learning/03-sequences-embeddings-and-language-before-transformers.md" },

    // Track 3 -- 09-modern-ai-llms-agents (5 chapters)
    { id: "09-01", track: 3, part: "Part 09", title: "Transformers and Self-Attention", mins: 20, blurb: "Queries, Keys, Values, and why parallel Self-Attention sparked the modern AI boom.", path: "../09-modern-ai-llms-agents/01-transformers-and-self-attention.md" },
    { id: "09-02", track: 3, part: "Part 09", title: "Large Language Models and Alignment", mins: 18, blurb: "Tokenization, pre-training on next-token prediction, fine-tuning, and RLHF.", path: "../09-modern-ai-llms-agents/02-large-language-models-and-alignment.md" },
    { id: "09-03", track: 3, part: "Part 09", title: "Diffusion, Multimodal, and Audio AI", mins: 16, blurb: "Sculpting images out of pure noise, vision-language models, and speech synthesis.", path: "../09-modern-ai-llms-agents/03-diffusion-multimodal-and-audio-ai.md" },
    { id: "09-04", track: 3, part: "Part 09", title: "Applied AI: RAG, Tools, and Agents", mins: 18, blurb: "Giving models live search (RAG), function calling, memory, and multi-step planning.", path: "../09-modern-ai-llms-agents/04-applied-ai-rag-tools-and-agents.md" },
    { id: "09-05", track: 3, part: "Part 09", title: "MLOps, AI Safety, and Your Future", mins: 15, blurb: "Deploying models reliably, spotting hallucinations and bias, and building responsibly.", path: "../09-modern-ai-llms-agents/05-mlops-ai-safety-and-your-future.md" },
  ];

  // ------------------------------------------------------------------------
  // DATA: The 10-Layer Computing Stack
  // ------------------------------------------------------------------------
  const STACK_LAYERS = [
    {
      num: 1,
      title: "Electricity, Transistors & Binary",
      short: "Billions of microscopic ON/OFF voltage switches",
      track: "Track 1: Hardware",
      color: "#0f766e",
      summary: "At the very bottom, computers know nothing about emojis, videos, or AI -- only low voltage (0) and high voltage (1). Billions of microscopic transistors flip between 0 and 1 billions of times per second to encode every number, letter, color, and sound.",
      analogy: "Think of a giant stadium of lightbulbs where every bulb can only be ON or OFF. By agreeing on a code (like ASCII for letters or RGB for colors), patterns of ON/OFF bulbs can spell messages or paint pictures!",
      breaks: "Without reliable binary switches, electricity is just raw power with no memory and no way to represent digital information.",
      chapters: [
        { label: "01.1 Electricity, Binary & Data", path: "../01-inside-the-machine/01-electricity-binary-and-data.md" },
      ],
      lab: { label: "Lab 01: Binary, Logic Gates & 4-Bit Adder", path: "../labs/01_binary_and_logic_gates.py" },
    },
    {
      num: 2,
      title: "Logic Gates & Boolean Circuits",
      short: "AND, OR, NOT, XOR & Adders made from transistors",
      track: "Track 1: Hardware",
      color: "#0d9488",
      summary: "Combine just a handful of transistors and you get logic gates (NAND, NOT, AND, OR, XOR). Wire logic gates together and electricity can suddenly make decisions, add binary numbers, and remember bits inside flip-flop circuits!",
      analogy: "Logic gates are like smart water valves or LEGO bricks of thought: a single NAND brick seems tiny, yet snapping enough of them together builds an entire calculator.",
      breaks: "You could hold raw 0s and 1s, but the machine could never compare values, add 2 + 2, or make an if/else decision.",
      chapters: [
        { label: "01.2 Logic Gates & Boolean Magic", path: "../01-inside-the-machine/02-logic-gates-and-boolean-magic.md" },
      ],
      lab: { label: "Lab 01: Build a 4-Bit Adder from NAND", path: "../labs/01_binary_and_logic_gates.py" },
    },
    {
      num: 3,
      title: "CPU, Memory (RAM), Storage & GPU",
      short: "Fetch-decode-execute engines & parallel AI accelerators",
      track: "Track 1: Hardware",
      color: "#0284c7",
      summary: "Millions of logic circuits unite into computer architecture: the CPU fetches and runs instructions one step at a time, RAM acts as super-fast short-term workspace, SSDs keep files safe when power turns off, and GPUs crunch thousands of math ops in parallel for games and AI.",
      analogy: "The CPU is a lightning-fast chef, RAM is the kitchen countertop holding ingredients right now, the SSD is the pantry cupboard, and the GPU is a team of 5,000 sous-chefs chopping vegetables simultaneously!",
      breaks: "Logic gates alone would need to be manually rewired for every new task -- a CPU lets ONE piece of hardware run any program ever written.",
      chapters: [
        { label: "01.3 CPU, Memory, Storage & GPU", path: "../01-inside-the-machine/03-cpu-memory-storage-and-gpu.md" },
      ],
      lab: null,
    },
    {
      num: 4,
      title: "Operating Systems & Command Line",
      short: "Windows, Linux, macOS managing apps, memory & files",
      track: "Track 1: Systems",
      color: "#2563eb",
      summary: "The Operating System (OS) is the traffic controller sitting between raw hardware and your apps. It hands out CPU time fairly so music, games, and browsers run together without crashing into each other's memory, and manages files, Wi-Fi, and keyboards.",
      analogy: "An OS is like an air-traffic controller and hotel manager combined: every app gets its own safe room (memory), clean hallway access (files), and scheduled runway slots (CPU time).",
      breaks: "Every single game or app would have to include its own code to talk directly to your exact keyboard, screen, SSD, and Wi-Fi chip -- and only one program could run at a time!",
      chapters: [
        { label: "01.4 Operating Systems & Command Line", path: "../01-inside-the-machine/04-operating-systems-and-command-line.md" },
      ],
      lab: null,
    },
    {
      num: 5,
      title: "Programming, Data Structures & Algorithms",
      short: "Human-readable code, smart containers & Big-O speed",
      track: "Track 1: Software",
      color: "#4f46e5",
      summary: "Programming languages like Python let humans write clear recipes instead of raw binary. Choosing the right data structure (like a hash map vs. a list) and algorithm (like Binary Search vs. Linear Search) can make code thousands of times faster!",
      analogy: "Data structures are how you organize a library (alphabetical shelves vs. random pile on the floor); algorithms are the strategy you use to find a book in 15 seconds instead of 5 hours.",
      breaks: "Hardware sits idle waiting for instructions -- and sloppy algorithms turn tasks that should take 1 millisecond into programs that freeze for hours.",
      chapters: [
        { label: "02.1 Programming Languages & Core Concepts", path: "../02-programming-and-algorithms/01-programming-languages-and-core-concepts.md" },
        { label: "02.2 Data Structures", path: "../02-programming-and-algorithms/02-data-structures-organizing-information.md" },
        { label: "02.3 Algorithms & Big-O Intuition", path: "../02-programming-and-algorithms/03-algorithms-and-big-o-intuition.md" },
      ],
      lab: { label: "Lab 02: The Algorithms Race (Search & Sort)", path: "../labs/02_algorithms_race.py" },
    },
    {
      num: 6,
      title: "The Internet, Databases & Security",
      short: "DNS, TCP/IP packets, SQL/NoSQL & encryption",
      track: "Track 1: Networks",
      color: "#6366f1",
      summary: "Computers link into a global network using DNS (phonebook), IP addresses, and numbered packets that route around broken cables. Databases remember billions of records reliably, while cryptography (SHA-256, RSA, TLS) locks messages from eavesdroppers.",
      analogy: "Sending data online is like mailing a book by ripping it into numbered postcards (packets), locking each postcard in a tamper-proof box (HTTPS), and letting the post office (routers) find the fastest paths.",
      breaks: "Every computer becomes an isolated island -- no websites, no multiplayer games, no online accounts, and no safe way to send private passwords.",
      chapters: [
        { label: "03.1 How the Internet Works", path: "../03-networks-data-cloud-security/01-how-the-internet-works.md" },
        { label: "03.2 Databases: SQL & NoSQL", path: "../03-networks-data-cloud-security/02-databases-sql-and-nosql.md" },
        { label: "03.4 Cybersecurity & Cryptography", path: "../03-networks-data-cloud-security/04-cybersecurity-and-cryptography.md" },
      ],
      lab: { label: "Lab 03: DNS, Packets, SHA-256 & Toy RSA", path: "../labs/03_internet_and_crypto_toy.py" },
    },
    {
      num: 7,
      title: "Cloud, Containers & Distributed Systems",
      short: "Global fleets of servers acting like one reliable machine",
      track: "Track 1: Cloud",
      color: "#7c3aed",
      summary: "When millions of people open an app at the exact same second, one computer melts. Cloud computing rents elastic fleets of machines worldwide, packages apps cleanly in containers (like Docker), and spreads traffic with load balancers so one crashed server never takes down the app.",
      analogy: "Containers are standardized shipping crates that fit on any truck or ship anywhere in the world; cloud load balancers are theme-park staff guiding guests to the shortest open line.",
      breaks: "Popular games, video streams, and AI chatbots would crash whenever a sudden crowd showed up -- or whenever a single server hard drive wore out.",
      chapters: [
        { label: "03.3 Cloud, Containers & Distributed Systems", path: "../03-networks-data-cloud-security/03-cloud-containers-and-distributed-systems.md" },
        { label: "04.4 System Design at Real Scale", path: "../04-software-engineering-core/04-system-design-at-real-scale.md" },
      ],
      lab: null,
    },
    {
      num: 8,
      title: "Software Engineering, Architecture & DevOps",
      short: "Clean code, Git teamwork, automated tests & CI/CD",
      track: "Track 2: Engineering",
      color: "#d97706",
      summary: "Real apps are built by teams over years, not one person in a weekend. Software engineering uses clean modular design, Git version control, automated tests, CI/CD pipelines, and thoughtful UX/ethics so huge codebases stay joyful to evolve without breaking users.",
      analogy: "Coding is hammering nails; Software Engineering is civil architecture, blueprints, safety inspections, and teamwork so a skyscraper stands tall during earthquakes.",
      breaks: "Projects collapse into 'spaghetti code' where fixing one tiny bug accidentally creates three new bugs elsewhere.",
      chapters: [
        { label: "04.2 Clean Code & Refactoring", path: "../04-software-engineering-core/02-clean-code-modularity-and-refactoring.md" },
        { label: "04.3 Architecture & Patterns", path: "../04-software-engineering-core/03-software-architecture-and-design-patterns.md" },
        { label: "05.1 Git & Team Workflow", path: "../05-engineering-craft-and-devops/01-git-github-and-team-workflow.md" },
        { label: "05.2 Testing & Debugging", path: "../05-engineering-craft-and-devops/02-testing-debugging-and-observability.md" },
      ],
      lab: { label: "Lab 04: Clean Code Refactor & Unit Tests", path: "../labs/04_clean_code_and_tests.py" },
    },
    {
      num: 9,
      title: "Classical Machine Learning & Deep Learning",
      short: "Gradient descent, k-NN, neural nets & backpropagation",
      track: "Track 3: AI & ML",
      color: "#db2777",
      summary: "Instead of writing rigid `if/else` rules by hand, Machine Learning shows computers examples and uses math (loss functions + gradient descent) to automatically tune weights. Stacking layers of artificial neurons creates Deep Learning, capable of recognizing faces, speech, and complex patterns!",
      analogy: "Traditional coding is handing someone an exact recipe; Machine Learning is letting them taste 10,000 soups and adjust the spices after every spoonful until their soup wins first place.",
      breaks: "Computers would stay hopeless at fuzzy real-world perception tasks like spotting a cat in a photo, filtering clever spam, or predicting medical risks.",
      chapters: [
        { label: "06.1 What AI Is", path: "../06-ai-and-math-intuition/01-what-ai-is-search-rules-vs-learning.md" },
        { label: "07.1 How Machines Learn from Data", path: "../07-classical-machine-learning/01-how-machines-learn-from-data.md" },
        { label: "08.1 Neural Networks & Backpropagation", path: "../08-deep-learning/01-neural-networks-and-backpropagation.md" },
      ],
      lab: { label: "Lab 05: Classical ML From Scratch", path: "../labs/05_classical_ml_from_scratch.py" },
    },
    {
      num: 10,
      title: "Transformers, LLMs, Multimodal & AI Agents",
      short: "Self-attention, generative AI, RAG, tools & safety",
      track: "Track 3: Modern AI",
      color: "#9333ea",
      summary: "At the summit of modern computing, Transformer architectures use Self-Attention to understand rich context across entire pages of text, images, and audio simultaneously. Combined with alignment, live search (RAG), and tool-calling loops, AI systems become helpful reasoning agents!",
      analogy: "Self-Attention is like reading a mystery novel with neon highlighters that instantly connect every pronoun and clue to the exact suspect mentioned three paragraphs earlier.",
      breaks: "AI stays trapped in narrow single-purpose models instead of general assistants that can read, write, code, see, and collaborate with humans across domains.",
      chapters: [
        { label: "09.1 Transformers & Self-Attention", path: "../09-modern-ai-llms-agents/01-transformers-and-self-attention.md" },
        { label: "09.2 LLMs & Alignment", path: "../09-modern-ai-llms-agents/02-large-language-models-and-alignment.md" },
        { label: "09.4 RAG, Tools & Agents", path: "../09-modern-ai-llms-agents/04-applied-ai-rag-tools-and-agents.md" },
        { label: "09.5 MLOps & AI Safety", path: "../09-modern-ai-llms-agents/05-mlops-ai-safety-and-your-future.md" },
      ],
      lab: { label: "Lab 06: XOR Neural Net & Self-Attention", path: "../labs/06_neural_net_and_attention.py" },
    },
  ];

  // ------------------------------------------------------------------------
  // DATA: 15-Question Multi-Track Interactive Quiz
  // ------------------------------------------------------------------------
  const QUIZ_QUESTIONS = [
    // Track 1: Computing (5)
    {
      id: "q1",
      track: 1,
      prompt: "What decimal number does the 8-bit binary pattern 00101010 represent?",
      options: ["26", "42", "54", "84"],
      correct: 1,
      explanation: "Add the active powers of two: 32 + 8 + 2 = 42! Try toggling bits 32, 8, and 2 in Tab 3 to verify!",
      chapterLabel: "01.1 Electricity, Binary & Data",
      chapterPath: "../01-inside-the-machine/01-electricity-binary-and-data.md",
    },
    {
      id: "q2",
      track: 1,
      prompt: "Which logic gate outputs 1 ONLY when its two inputs are DIFFERENT (one is 1 and the other is 0)?",
      options: ["AND", "OR", "XOR", "NAND"],
      correct: 2,
      explanation: "XOR ('Exclusive OR') outputs 1 when A != B, which makes it the core building block for computing the sum bit in binary adders!",
      chapterLabel: "01.2 Logic Gates & Boolean Magic",
      chapterPath: "../01-inside-the-machine/02-logic-gates-and-boolean-magic.md",
    },
    {
      id: "q3",
      track: 1,
      prompt: "Why are GPUs so much faster than CPUs at training large neural networks?",
      options: [
        "GPUs store files permanently without electricity",
        "GPUs have thousands of smaller cores doing matrix math in parallel",
        "GPUs skip using binary numbers altogether",
        "GPUs connect directly to DNS servers",
      ],
      correct: 1,
      explanation: "CPUs excel at complex sequential tasks with a few super-fast cores, while GPUs pack thousands of parallel cores built to multiply huge grids of numbers at once.",
      chapterLabel: "01.3 CPU, Memory, Storage & GPU",
      chapterPath: "../01-inside-the-machine/03-cpu-memory-storage-and-gpu.md",
    },
    {
      id: "q4",
      track: 1,
      prompt: "You have a SORTED list of 1,000,000 numbers. Roughly how many guesses does Binary Search need in the worst case?",
      options: ["About 20 guesses", "About 1,000 guesses", "About 500,000 guesses", "1,000,000 guesses"],
      correct: 0,
      explanation: "Binary Search cuts the list in half every step! Since 2^20 = 1,048,576, it only takes ~20 comparisons to narrow down 1 million sorted items!",
      chapterLabel: "02.3 Algorithms & Big-O Intuition",
      chapterPath: "../02-programming-and-algorithms/03-algorithms-and-big-o-intuition.md",
    },
    {
      id: "q5",
      track: 1,
      prompt: "What happens if you change just ONE letter in a file before taking its SHA-256 cryptographic hash?",
      options: [
        "Only the last character of the hash changes",
        "The hash stays the same unless you change a whole word",
        "Roughly 50% of the hash bits flip completely (the avalanche effect)",
        "The file gets automatically encrypted with RSA",
      ],
      correct: 2,
      explanation: "Cryptographic hashes like SHA-256 exhibit the avalanche effect -- even a tiny 1-bit change scrambles roughly half of all 256 output bits!",
      chapterLabel: "03.4 Cybersecurity & Cryptography",
      chapterPath: "../03-networks-data-cloud-security/04-cybersecurity-and-cryptography.md",
    },

    // Track 2: Software Engineering (4)
    {
      id: "q6",
      track: 2,
      prompt: "Why do software engineers refactor one giant 300-line function into smaller single-purpose functions?",
      options: [
        "Because Python refuses to run functions longer than 50 lines",
        "To make code easier to read, reuse, debug, and unit-test safely",
        "To double the amount of RAM the program uses",
        "Because smaller functions automatically skip Big-O limits",
      ],
      correct: 1,
      explanation: "Small, clearly named functions with one responsibility are far easier for humans to reason about, modify safely, and verify with automated unit tests!",
      chapterLabel: "04.2 Clean Code & Refactoring",
      chapterPath: "../04-software-engineering-core/02-clean-code-modularity-and-refactoring.md",
    },
    {
      id: "q7",
      track: 2,
      prompt: "In Git, why do developers create a separate 'branch' before building a new feature?",
      options: [
        "To isolate experimental work so the main branch stays stable and working",
        "To delete old commits permanently",
        "Because Git only lets one developer edit a repository per day",
        "To compress image files into smaller sizes",
      ],
      correct: 0,
      explanation: "Branches act like safe parallel timelines: you can experiment, test, and open a Pull Request for review without ever breaking the stable `main` branch!",
      chapterLabel: "05.1 Git, GitHub & Team Workflow",
      chapterPath: "../05-engineering-craft-and-devops/01-git-github-and-team-workflow.md",
    },
    {
      id: "q8",
      track: 2,
      prompt: "What is the biggest superpower of writing automated unit tests (like Python's unittest)?",
      options: [
        "They write new features for you automatically",
        "They catch accidental regressions instantly whenever you change code later",
        "They eliminate the need to ever read error messages",
        "They make network packets travel faster than light",
      ],
      correct: 1,
      explanation: "Automated tests act as a safety net: the second a refactor accidentally breaks an edge case (like an empty list), your test suite flags it in milliseconds!",
      chapterLabel: "05.2 Testing, Debugging & Observability",
      chapterPath: "../05-engineering-craft-and-devops/02-testing-debugging-and-observability.md",
    },
    {
      id: "q9",
      track: 2,
      prompt: "When a popular web app suddenly gets 10x more visitors, what does a Load Balancer do?",
      options: [
        "Rewrites the app in binary",
        "Distributes incoming user requests smoothly across multiple healthy servers",
        "Blocks 90% of users randomly",
        "Replaces the database with a text file",
      ],
      correct: 1,
      explanation: "A load balancer sits in front of a fleet of servers and spreads traffic evenly -- and stops sending traffic to any server that crashes!",
      chapterLabel: "04.4 System Design at Real Scale",
      chapterPath: "../04-software-engineering-core/04-system-design-at-real-scale.md",
    },

    // Track 3: AI & ML (6)
    {
      id: "q10",
      track: 3,
      prompt: "In Gradient Descent, what happens if you set the Learning Rate MUCH too high?",
      options: [
        "The model reaches the exact minimum in 0 steps",
        "The steps overshoot across the valley and can bounce out of control (diverge!)",
        "The training dataset doubles in size",
        "The loss function turns into a straight horizontal line",
      ],
      correct: 1,
      explanation: "Try setting Learning Rate to 1.08 in Tab 5! Huge steps jump right past the valley floor to an even higher slope on the opposite side, causing loss to explode.",
      chapterLabel: "07.1 How Machines Learn from Data",
      chapterPath: "../07-classical-machine-learning/01-how-machines-learn-from-data.md",
    },
    {
      id: "q11",
      track: 3,
      prompt: "A spam filter runs on 990 safe emails and 10 spam emails. It lazily predicts 'Safe' for EVERY email and gets 99% accuracy! Which metric immediately exposes the problem?",
      options: ["Training speed", "Recall on the Spam class (0%!)", "Number of layers", "Learning rate"],
      correct: 1,
      explanation: "Accuracy can be deeply misleading on imbalanced data! Recall measures what fraction of REAL spam was caught -- here 0 out of 10 = 0% Recall and 0% F1!",
      chapterLabel: "07.5 Evaluating Models Without Getting Fooled",
      chapterPath: "../07-classical-machine-learning/05-evaluating-models-without-getting-fooled.md",
    },
    {
      id: "q12",
      track: 3,
      prompt: "Why do neural networks need non-linear activation functions like ReLU or Sigmoid between layers?",
      options: [
        "Without non-linearity, stacking linear layers still behaves like a single straight line (and cannot solve XOR!)",
        "Activation functions encrypt the training data",
        "They reduce the number of inputs to 1",
        "They are only needed for printing text to the terminal",
      ],
      correct: 0,
      explanation: "A linear function of a linear function is STILL just a flat straight line! Non-linear activations like ReLU and Sigmoid let neural nets bend space to learn rich, curved patterns.",
      chapterLabel: "08.1 Neural Networks & Backpropagation",
      chapterPath: "../08-deep-learning/01-neural-networks-and-backpropagation.md",
    },
    {
      id: "q13",
      track: 3,
      prompt: "In a Transformer's Self-Attention mechanism, what do Queries (Q) and Keys (K) do together?",
      options: [
        "They compress PNG images into JPEGs",
        "Their dot product measures how relevant every other word is to the current word",
        "They sort the words alphabetically",
        "They delete punctuation before reading",
      ],
      correct: 1,
      explanation: "Each word sends out a Query ('what context am I looking for?') and compares it via dot product against every word's Key ('what information do I hold?'), then Softmax turns those scores into attention weights!",
      chapterLabel: "09.1 Transformers & Self-Attention",
      chapterPath: "../09-modern-ai-llms-agents/01-transformers-and-self-attention.md",
    },
    {
      id: "q14",
      track: 3,
      prompt: "What does RAG (Retrieval-Augmented Generation) give an AI assistant?",
      options: [
        "A faster GPU fan",
        "The ability to look up fresh, grounded facts from external documents before answering",
        "Unlimited offline storage in browser cookies",
        "A way to skip tokenization completely",
      ],
      correct: 1,
      explanation: "Instead of relying solely on frozen training memory, RAG searches trusted documents/notes first and injects the relevant snippets into the prompt so the LLM answers accurately with fewer hallucinations!",
      chapterLabel: "09.4 Applied AI: RAG, Tools & Agents",
      chapterPath: "../09-modern-ai-llms-agents/04-applied-ai-rag-tools-and-agents.md",
    },
    {
      id: "q15",
      track: 3,
      prompt: "When an AI model memorizes the exact training examples (99% train accuracy) yet performs poorly on brand-new unseen test data (58% test accuracy), what happened?",
      options: ["Underfitting", "Overfitting", "Load balancing", "Packet fragmentation"],
      correct: 1,
      explanation: "That's classic Overfitting -- like memorizing last year's exact practice quiz answers without learning the underlying concepts, then getting tripped up on new questions!",
      chapterLabel: "07.5 Evaluating Models Without Getting Fooled",
      chapterPath: "../07-classical-machine-learning/05-evaluating-models-without-getting-fooled.md",
    },
  ];

  // ========================================================================
  // 1. THEME TOGGLE & TAB NAVIGATION
  // ========================================================================
  function initTheme() {
    const saved = safeStorageGet(STORAGE_THEME_KEY, "light");
    applyTheme(saved === "dark" ? "dark" : "light");

    const toggleBtn = document.getElementById("theme-toggle");
    toggleBtn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      safeStorageSet(STORAGE_THEME_KEY, next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const label = document.getElementById("theme-label");
    const icon = document.getElementById("theme-icon");
    if (theme === "dark") {
      label.textContent = "Light Mode";
      icon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
    } else {
      label.textContent = "Dark Mode";
      icon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }
  }

  function initTabs() {
    const tabBtns = document.querySelectorAll(".tab-btn");
    const panels = document.querySelectorAll(".tab-panel");

    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-tab");
        tabBtns.forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        panels.forEach(function (p) {
          p.classList.toggle("active", p.id === "panel-" + target);
        });
        // Re-render attention arcs cleanly when Tab 6 becomes visible
        if (target === "attention") {
          renderAttentionArcs();
        }
      });
    });
  }

  // ========================================================================
  // 2. TAB 1: THE 10-LAYER COMPUTING STACK EXPLORER
  // ========================================================================
  let selectedLayerNum = 10;

  function initStackExplorer() {
    const listEl = document.getElementById("stack-list");
    // Render top-down: Layer 10 (AI) at the top down to Layer 1 (Electricity) at the bottom
    const orderedTopDown = STACK_LAYERS.slice().reverse();

    listEl.innerHTML = orderedTopDown
      .map(function (layer) {
        return (
          '<button type="button" class="stack-layer-btn" role="option" data-layer="' +
          layer.num +
          '">' +
          '<span class="layer-num-chip" style="background:' +
          layer.color +
          '">L' +
          layer.num +
          "</span>" +
          '<span class="layer-btn-text">' +
          '<span class="layer-btn-title">' +
          escapeHtml(layer.title) +
          "</span>" +
          '<span class="layer-btn-sub">' +
          escapeHtml(layer.short) +
          "</span>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    listEl.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".stack-layer-btn");
      if (!btn) return;
      selectStackLayer(Number(btn.getAttribute("data-layer")));
    });

    document.getElementById("stack-up-btn").addEventListener("click", function () {
      if (selectedLayerNum < 10) selectStackLayer(selectedLayerNum + 1);
    });

    document.getElementById("stack-down-btn").addEventListener("click", function () {
      if (selectedLayerNum > 1) selectStackLayer(selectedLayerNum - 1);
    });

    selectStackLayer(1);
  }

  function selectStackLayer(num) {
    selectedLayerNum = num;
    const layer = STACK_LAYERS.find(function (l) {
      return l.num === num;
    });
    if (!layer) return;

    document.querySelectorAll(".stack-layer-btn").forEach(function (btn) {
      const isActive = Number(btn.getAttribute("data-layer")) === num;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    document.getElementById("stack-detail-layer-num").textContent = "Layer " + layer.num + " of 10";
    document.getElementById("stack-detail-track").textContent = layer.track;
    document.getElementById("stack-detail-title").textContent = layer.title;
    document.getElementById("stack-detail-summary").textContent = layer.summary;
    document.getElementById("stack-detail-analogy").textContent = layer.analogy;
    document.getElementById("stack-detail-breaks").textContent = layer.breaks;

    const chaptersEl = document.getElementById("stack-detail-chapters");
    chaptersEl.innerHTML = layer.chapters
      .map(function (c) {
        return (
          '<a class="chapter-link-chip" href="' +
          escapeHtml(c.path) +
          '">' +
          escapeHtml(c.label) +
          " &rarr;</a>"
        );
      })
      .join("");

    const labWrap = document.getElementById("stack-detail-lab-wrap");
    const labEl = document.getElementById("stack-detail-lab");
    if (layer.lab) {
      labWrap.classList.remove("hidden");
      labEl.innerHTML =
        '<a class="chapter-link-chip" href="' +
        escapeHtml(layer.lab.path) +
        '">' +
        escapeHtml(layer.lab.label) +
        " &rarr;</a>";
    } else {
      labWrap.classList.add("hidden");
      labEl.innerHTML = "";
    }

    document.getElementById("stack-up-btn").disabled = num >= 10;
    document.getElementById("stack-down-btn").disabled = num <= 1;
  }

  // ========================================================================
  // 3. TAB 2: 38-CHAPTER CURRICULUM CHECKLIST & LOCALSTORAGE TRACKER
  // ========================================================================
  let completedSet = new Set();
  let activeTrackFilter = "all";
  let chapterSearchQuery = "";

  function loadCompletedChapters() {
    const raw = safeStorageGet(STORAGE_PROGRESS_KEY, "[]");
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        completedSet = new Set(arr);
      }
    } catch (_err) {
      completedSet = new Set();
    }
  }

  function saveCompletedChapters() {
    safeStorageSet(STORAGE_PROGRESS_KEY, JSON.stringify(Array.from(completedSet)));
  }

  function initCurriculumTracker() {
    loadCompletedChapters();

    document.getElementById("track-filter-pills").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".pill-btn");
      if (!btn) return;
      activeTrackFilter = btn.getAttribute("data-track");
      document.querySelectorAll("#track-filter-pills .pill-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      renderCurriculumList();
    });

    document.getElementById("chapter-search-input").addEventListener("input", function (ev) {
      chapterSearchQuery = ev.target.value.trim().toLowerCase();
      renderCurriculumList();
    });

    const resetBtn = document.getElementById("reset-progress-btn");
    const confirmGroup = document.getElementById("reset-confirm-group");
    resetBtn.addEventListener("click", function () {
      resetBtn.classList.add("hidden");
      confirmGroup.classList.remove("hidden");
    });

    document.getElementById("confirm-reset-no").addEventListener("click", function () {
      confirmGroup.classList.add("hidden");
      resetBtn.classList.remove("hidden");
    });

    document.getElementById("confirm-reset-yes").addEventListener("click", function () {
      completedSet.clear();
      saveCompletedChapters();
      confirmGroup.classList.add("hidden");
      resetBtn.classList.remove("hidden");
      updateProgressStats();
      renderCurriculumList();
    });

    document.getElementById("curriculum-container").addEventListener("change", function (ev) {
      if (!ev.target.classList.contains("chapter-checkbox")) return;
      const chapId = ev.target.getAttribute("data-chapter-id");
      if (ev.target.checked) {
        completedSet.add(chapId);
      } else {
        completedSet.delete(chapId);
      }
      saveCompletedChapters();
      updateProgressStats();
      renderCurriculumList();
    });

    updateProgressStats();
    renderCurriculumList();
  }

  function updateProgressStats() {
    const total = CURRICULUM.length;
    const done = CURRICULUM.filter(function (c) {
      return completedSet.has(c.id);
    }).length;
    const pct = Math.round((done / total) * 100);

    const remainingMins = CURRICULUM.reduce(function (sum, c) {
      return completedSet.has(c.id) ? sum : sum + c.mins;
    }, 0);

    document.getElementById("header-progress-text").textContent = done + " / " + total + " chapters";
    document.getElementById("tracker-done-count").textContent = String(done);
    document.getElementById("tracker-percent").textContent = String(pct);
    document.getElementById("tracker-progress-fill").style.width = pct + "%";
    document.getElementById("tracker-progress-aria").setAttribute("aria-valuenow", String(pct));

    const timeEl = document.getElementById("tracker-time-remaining");
    if (remainingMins === 0) {
      timeEl.textContent = "All 38 chapters finished!";
    } else if (remainingMins < 60) {
      timeEl.textContent = "~" + remainingMins + " mins";
    } else {
      const hrs = (remainingMins / 60).toFixed(1);
      timeEl.textContent = "~" + hrs + " hrs (" + remainingMins + " mins)";
    }
  }

  function renderCurriculumList() {
    const container = document.getElementById("curriculum-container");
    const tracksToShow = activeTrackFilter === "all" ? [0, 1, 2, 3] : [Number(activeTrackFilter)];

    let html = "";
    let totalMatches = 0;

    tracksToShow.forEach(function (trackNum) {
      const allInTrack = CURRICULUM.filter(function (c) {
        return c.track === trackNum;
      });
      const filtered = allInTrack.filter(function (c) {
        if (!chapterSearchQuery) return true;
        const hay = (c.id + " " + c.part + " " + c.title + " " + c.blurb).toLowerCase();
        return hay.indexOf(chapterSearchQuery) !== -1;
      });

      if (filtered.length === 0) return;
      totalMatches += filtered.length;

      const trackDone = allInTrack.filter(function (c) {
        return completedSet.has(c.id);
      }).length;
      const trackPct = Math.round((trackDone / allInTrack.length) * 100);

      html +=
        '<div class="track-group-card">' +
        '<div class="track-group-head">' +
        '<h3 class="track-group-title">' +
        escapeHtml(TRACK_META[trackNum].name) +
        "</h3>" +
        '<div style="display:flex;align-items:center;gap:10px;">' +
        '<span class="muted-text small-text">' +
        trackDone +
        " / " +
        allInTrack.length +
        " done</span>" +
        '<div class="track-mini-bar"><div class="track-mini-fill" style="width:' +
        trackPct +
        '%"></div></div>' +
        "</div>" +
        "</div>" +
        '<div class="chapter-list">';

      filtered.forEach(function (chap) {
        const isDone = completedSet.has(chap.id);
        html +=
          '<div class="chapter-row' +
          (isDone ? " done" : "") +
          '">' +
          '<label class="chapter-check-label">' +
          '<input type="checkbox" class="chapter-checkbox" data-chapter-id="' +
          chap.id +
          '"' +
          (isDone ? " checked" : "") +
          ">" +
          '<span class="chapter-info">' +
          '<span class="chapter-name"><span class="mono" style="opacity:0.7;margin-right:6px;">' +
          escapeHtml(chap.id) +
          "</span>" +
          escapeHtml(chap.title) +
          "</span>" +
          '<span class="chapter-blurb">' +
          escapeHtml(chap.blurb) +
          "</span>" +
          "</span>" +
          "</label>" +
          '<div class="chapter-row-right">' +
          '<span class="time-tag">~' +
          chap.mins +
          " min</span>" +
          '<a class="btn btn-outline btn-xs" href="' +
          escapeHtml(chap.path) +
          '">Open &rarr;</a>' +
          "</div>" +
          "</div>";
      });

      html += "</div></div>";
    });

    if (totalMatches === 0) {
      html =
        '<div class="card empty-search-msg">No chapters match "<strong>' +
        escapeHtml(chapterSearchQuery) +
        '</strong>". Try another keyword like <em>Binary</em>, <em>Git</em>, or <em>Transformers</em>.</div>';
    }

    container.innerHTML = html;
  }

  // ========================================================================
  // 4. TAB 3: BINARY, RGB & LOGIC GATE SANDBOX
  // ========================================================================
  const BIT_PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
  let byteValue = 82; // 'R' for Ryan!
  let gateA = 1;
  let gateB = 0;
  let activeGate = "AND";

  const ASCII_CONTROL_NAMES = {
    0: "NUL (Null)",
    9: "TAB",
    10: "LF (Newline)",
    13: "CR (Return)",
    27: "ESC (Escape)",
    32: "SPACE",
    127: "DEL (Delete)",
  };

  function describeAscii(code) {
    if (code === 32) return "' ' (Space)";
    if (code >= 33 && code <= 126) return "'" + String.fromCharCode(code) + "'";
    if (ASCII_CONTROL_NAMES[code]) return ASCII_CONTROL_NAMES[code];
    if (code < 32) return "Control (" + code + ")";
    return "Extended (" + code + ")";
  }

  function to8BitStr(num) {
    return num.toString(2).padStart(8, "0");
  }

  function initBinaryAndGates() {
    const switchesEl = document.getElementById("bit-switches");
    switchesEl.innerHTML = BIT_PLACES.map(function (place, idx) {
      return (
        '<button type="button" class="bit-btn" data-bit-index="' +
        idx +
        '" aria-pressed="false">' +
        '<span class="bit-place">' +
        place +
        "</span>" +
        '<span class="bit-digit">0</span>' +
        '<span class="bit-state">OFF</span>' +
        "</button>"
      );
    }).join("");

    switchesEl.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".bit-btn");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-bit-index"));
      const mask = BIT_PLACES[idx];
      byteValue = byteValue ^ mask;
      renderByteSwitchboard();
    });

    document.querySelectorAll("[data-byte-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        byteValue = Number(btn.getAttribute("data-byte-preset"));
        renderByteSwitchboard();
      });
    });

    document.getElementById("byte-random-btn").addEventListener("click", function () {
      byteValue = Math.floor(Math.random() * 256);
      renderByteSwitchboard();
    });

    // RGB controls
    const rSlider = document.getElementById("rgb-r");
    const gSlider = document.getElementById("rgb-g");
    const bSlider = document.getElementById("rgb-b");

    [rSlider, gSlider, bSlider].forEach(function (sl) {
      sl.addEventListener("input", renderRgbMixer);
    });

    document.getElementById("send-byte-r").addEventListener("click", function () {
      rSlider.value = String(byteValue);
      renderRgbMixer();
    });
    document.getElementById("send-byte-g").addEventListener("click", function () {
      gSlider.value = String(byteValue);
      renderRgbMixer();
    });
    document.getElementById("send-byte-b").addEventListener("click", function () {
      bSlider.value = String(byteValue);
      renderRgbMixer();
    });

    // Logic Gate controls
    document.getElementById("gate-toggle-a").addEventListener("click", function () {
      gateA = gateA === 1 ? 0 : 1;
      renderLogicGate();
    });

    document.getElementById("gate-toggle-b").addEventListener("click", function () {
      gateB = gateB === 1 ? 0 : 1;
      renderLogicGate();
    });

    document.getElementById("gate-selector").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".pill-btn");
      if (!btn) return;
      activeGate = btn.getAttribute("data-gate");
      document.querySelectorAll("#gate-selector .pill-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      renderLogicGate();
    });

    renderByteSwitchboard();
    renderRgbMixer();
    renderLogicGate();
  }

  function renderByteSwitchboard() {
    const bitsStr = to8BitStr(byteValue);
    const activePlaces = [];

    document.querySelectorAll("#bit-switches .bit-btn").forEach(function (btn, idx) {
      const isOn = bitsStr[idx] === "1";
      btn.classList.toggle("on", isOn);
      btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      btn.querySelector(".bit-digit").textContent = isOn ? "1" : "0";
      btn.querySelector(".bit-state").textContent = isOn ? "ON" : "OFF";
      if (isOn) activePlaces.push(String(BIT_PLACES[idx]));
    });

    const eqText =
      activePlaces.length > 0
        ? activePlaces.join(" + ") + " = " + byteValue
        : "All switches OFF = 0";

    document.getElementById("binary-breakdown").textContent = eqText;
    document.getElementById("bin-out-binary").textContent = bitsStr;
    document.getElementById("bin-out-decimal").textContent = String(byteValue);
    document.getElementById("bin-out-hex").textContent =
      "0x" + byteValue.toString(16).toUpperCase().padStart(2, "0");
    document.getElementById("bin-out-ascii").textContent = describeAscii(byteValue);
  }

  function renderRgbMixer() {
    const r = Number(document.getElementById("rgb-r").value);
    const g = Number(document.getElementById("rgb-g").value);
    const b = Number(document.getElementById("rgb-b").value);

    const hex =
      "#" +
      r.toString(16).padStart(2, "0").toUpperCase() +
      g.toString(16).padStart(2, "0").toUpperCase() +
      b.toString(16).padStart(2, "0").toUpperCase();

    const rBin = to8BitStr(r);
    const gBin = to8BitStr(g);
    const bBin = to8BitStr(b);

    document.getElementById("rgb-r-val").textContent = String(r);
    document.getElementById("rgb-g-val").textContent = String(g);
    document.getElementById("rgb-b-val").textContent = String(b);
    document.getElementById("rgb-r-bin").textContent = rBin;
    document.getElementById("rgb-g-bin").textContent = gBin;
    document.getElementById("rgb-b-bin").textContent = bBin;
    document.getElementById("rgb-24bit-str").textContent =
      "24-bit pixel: " + rBin + " " + gBin + " " + bBin;

    const swatch = document.getElementById("rgb-swatch");
    swatch.style.backgroundColor = hex;
    // Choose high-contrast text color based on perceived brightness
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    swatch.style.color = luminance > 0.58 ? "#0f172a" : "#ffffff";

    document.getElementById("rgb-swatch-hex").textContent = hex;
    document.getElementById("rgb-swatch-dec").textContent =
      "rgb(" + r + ", " + g + ", " + b + ")";
  }

  function evalGate(gate, a, b) {
    switch (gate) {
      case "AND":
        return a & b;
      case "OR":
        return a | b;
      case "XOR":
        return a ^ b;
      case "NAND":
        return a & b ? 0 : 1;
      case "NOR":
        return a | b ? 0 : 1;
      case "NOT":
        return a ? 0 : 1;
      default:
        return 0;
    }
  }

  const GATE_RULES = {
    AND: "AND outputs 1 ONLY when BOTH Input A and Input B are 1.",
    OR: "OR outputs 1 whenever AT LEAST ONE input is 1.",
    XOR: "XOR (Exclusive OR) outputs 1 when the two inputs are DIFFERENT.",
    NAND: "NAND ('NOT AND') is the universal gate -- it outputs 0 ONLY when both inputs are 1!",
    NOR: "NOR ('NOT OR') outputs 1 ONLY when BOTH inputs are 0.",
    NOT: "NOT (Inverter) flips Input A: 0 becomes 1, and 1 becomes 0! (Input B is ignored.)",
  };

  function renderLogicGate() {
    const out = evalGate(activeGate, gateA, gateB);
    const isUnary = activeGate === "NOT";

    const btnA = document.getElementById("gate-toggle-a");
    const btnB = document.getElementById("gate-toggle-b");
    btnA.classList.toggle("on", gateA === 1);
    document.getElementById("gate-val-a").textContent = String(gateA);

    btnB.classList.toggle("on", !isUnary && gateB === 1);
    btnB.disabled = isUnary;
    btnB.style.opacity = isUnary ? "0.45" : "1";
    document.getElementById("gate-val-b").textContent = isUnary ? "--" : String(gateB);

    document.getElementById("gate-explanation").textContent = GATE_RULES[activeGate];

    // Draw dynamic SVG gate diagram
    const wireOff = "#94a3b8";
    const wireOn = "#0d9488";
    const colA = gateA ? wireOn : wireOff;
    const colB = gateB ? wireOn : wireOff;
    const colOut = out ? wireOn : wireOff;

    let gateShape = "";
    if (isUnary) {
      gateShape =
        '<polygon points="155,42 155,108 232,75" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></polygon>' +
        '<circle cx="242" cy="75" r="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></circle>' +
        '<text x="184" y="80" text-anchor="middle" font-size="14" font-weight="800" fill="var(--text)">NOT</text>';
    } else {
      const hasBubble = activeGate === "NAND" || activeGate === "NOR";
      const isCurved = activeGate === "OR" || activeGate === "NOR" || activeGate === "XOR";
      const body = isCurved
        ? '<path d="M150,36 Q180,75 150,114 L200,114 Q238,114 252,75 Q238,36 200,36 Z" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></path>' +
          (activeGate === "XOR"
            ? '<path d="M138,38 Q166,75 138,112" fill="none" stroke="var(--accent)" stroke-width="3"></path>'
            : "")
        : '<path d="M155,36 L205,36 A39,39 0 0 1 205,114 L155,114 Z" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></path>';
      const bubble = hasBubble
        ? '<circle cx="261" cy="75" r="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></circle>'
        : "";
      gateShape =
        body +
        bubble +
        '<text x="200" y="80" text-anchor="middle" font-size="15" font-weight="800" fill="var(--text)">' +
        activeGate +
        "</text>";
    }

    const inputWires = isUnary
      ? '<line x1="65" y1="75" x2="155" y2="75" stroke="' + colA + '" stroke-width="5" stroke-linecap="round"></line>' +
        '<circle cx="48" cy="75" r="18" fill="' + colA + '"></circle>' +
        '<text x="48" y="80" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">A=' + gateA + "</text>"
      : '<line x1="65" y1="54" x2="155" y2="54" stroke="' + colA + '" stroke-width="5" stroke-linecap="round"></line>' +
        '<line x1="65" y1="96" x2="155" y2="96" stroke="' + colB + '" stroke-width="5" stroke-linecap="round"></line>' +
        '<circle cx="48" cy="54" r="18" fill="' + colA + '"></circle>' +
        '<text x="48" y="59" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">A=' + gateA + "</text>" +
        '<circle cx="48" cy="96" r="18" fill="' + colB + '"></circle>' +
        '<text x="48" y="101" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">B=' + gateB + "</text>";

    const outStartX = activeGate === "NAND" || activeGate === "NOR" ? 269 : isUnary ? 250 : 250;
    const outputWire =
      '<line x1="' + outStartX + '" y1="75" x2="344" y2="75" stroke="' + colOut + '" stroke-width="5" stroke-linecap="round"></line>' +
      '<circle cx="368" cy="75" r="24" fill="' + colOut + '"></circle>' +
      '<text x="368" y="81" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">' + out + "</text>" +
      '<text x="368" y="116" text-anchor="middle" fill="var(--text-soft)" font-size="11" font-weight="700">' + (out ? "ON (1)" : "OFF (0)") + "</text>";

    document.getElementById("gate-svg").innerHTML = inputWires + outputWire + gateShape;

    // Render Truth Table
    const headEl = document.getElementById("truth-table-head");
    const bodyEl = document.getElementById("truth-table-body");
    if (isUnary) {
      headEl.innerHTML = "<th>A</th><th>NOT A</th>";
      bodyEl.innerHTML = [0, 1]
        .map(function (aVal) {
          const res = evalGate("NOT", aVal, 0);
          const cls = aVal === gateA ? ' class="active-row"' : "";
          return "<tr" + cls + "><td>" + aVal + "</td><td>" + res + "</td></tr>";
        })
        .join("");
    } else {
      headEl.innerHTML = "<th>A</th><th>B</th><th>" + activeGate + "</th>";
      const rows = [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ];
      bodyEl.innerHTML = rows
        .map(function (pair) {
          const res = evalGate(activeGate, pair[0], pair[1]);
          const cls = pair[0] === gateA && pair[1] === gateB ? ' class="active-row"' : "";
          return "<tr" + cls + "><td>" + pair[0] + "</td><td>" + pair[1] + "</td><td>" + res + "</td></tr>";
        })
        .join("");
    }

    // Mini all-gates summary
    const allGates = ["AND", "OR", "XOR", "NAND", "NOR", "NOT"];
    document.getElementById("all-gates-summary").innerHTML = allGates
      .map(function (gName) {
        const val = evalGate(gName, gateA, gateB);
        return (
          '<div class="gate-chip' +
          (val === 1 ? " hi" : "") +
          '"><span>' +
          gName +
          "</span><span>" +
          val +
          "</span></div>"
        );
      })
      .join("");
  }

  // ========================================================================
  // 5. TAB 4: BIG-O ALGORITHM SPEED VISUALIZER
  // ========================================================================
  let bigON = 25;
  let bigOLogScale = false;

  const BIGO_CURVES = [
    {
      key: "o1",
      label: "O(1)",
      name: "Constant",
      example: "Array index lookup",
      color: "#059669",
      fn: function (_n) {
        return 1;
      },
    },
    {
      key: "ologn",
      label: "O(log n)",
      name: "Logarithmic",
      example: "Binary Search",
      color: "#0284c7",
      fn: function (n) {
        return Math.max(1, Math.log2(n));
      },
    },
    {
      key: "on",
      label: "O(n)",
      name: "Linear",
      example: "Linear Search",
      color: "#4f46e5",
      fn: function (n) {
        return n;
      },
    },
    {
      key: "onlogn",
      label: "O(n log n)",
      name: "Linearithmic",
      example: "Merge Sort",
      color: "#d97706",
      fn: function (n) {
        return n <= 1 ? 1 : n * Math.log2(n);
      },
    },
    {
      key: "on2",
      label: "O(n^2)",
      name: "Quadratic",
      example: "Bubble Sort",
      color: "#e11d48",
      fn: function (n) {
        return n * n;
      },
    },
  ];

  function initBigOVisualizer() {
    const slider = document.getElementById("bigo-n-slider");
    slider.addEventListener("input", function () {
      bigON = Number(slider.value);
      renderBigO();
    });

    document.querySelectorAll("[data-bigo-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        bigON = Number(btn.getAttribute("data-bigo-preset"));
        slider.value = String(bigON);
        renderBigO();
      });
    });

    const scaleBtn = document.getElementById("bigo-scale-toggle");
    scaleBtn.addEventListener("click", function () {
      bigOLogScale = !bigOLogScale;
      scaleBtn.textContent = bigOLogScale ? "Switch to Linear Y-Axis" : "Switch to Log Y-Axis";
      renderBigO();
    });

    renderBigO();
  }

  function renderBigO() {
    document.getElementById("bigo-n-value").textContent = String(bigON);

    // SVG plot area
    const W = 700;
    const H = 340;
    const padL = 62;
    const padR = 24;
    const padT = 22;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxN = 100;
    const maxY = 10000; // 100^2

    function xPos(n) {
      return padL + ((n - 1) / (maxN - 1)) * plotW;
    }

    function yPos(ops) {
      if (bigOLogScale) {
        const logMax = Math.log10(1 + maxY);
        const norm = Math.log10(1 + Math.max(0, ops)) / logMax;
        return padT + plotH * (1 - norm);
      }
      const clamped = Math.min(maxY, Math.max(0, ops));
      return padT + plotH * (1 - clamped / maxY);
    }

    let svg = "";

    // Horizontal gridlines & Y ticks
    const yTicks = bigOLogScale ? [1, 10, 100, 1000, 10000] : [0, 2500, 5000, 7500, 10000];
    yTicks.forEach(function (tick) {
      const y = yPos(tick);
      svg +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-dasharray="4 4"></line>' +
        '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--text-soft)" class="mono">' +
        tick.toLocaleString() +
        "</text>";
    });

    // Vertical gridlines & X ticks
    [1, 25, 50, 75, 100].forEach(function (nTick) {
      const x = xPos(nTick);
      svg +=
        '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--border)" stroke-dasharray="3 4"></line>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - padB + 18) + '" text-anchor="middle" font-size="11" fill="var(--text-soft)" class="mono">N=' +
        nTick +
        "</text>";
    });

    // Axes
    svg +=
      '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (H - padB) + '" stroke="var(--border-strong)" stroke-width="1.5"></line>' +
      '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--border-strong)" stroke-width="1.5"></line>' +
      '<text x="' + (padL + plotW / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-muted)">Input Size (N)</text>';

    // Curves
    BIGO_CURVES.forEach(function (curve) {
      const pts = [];
      for (let n = 1; n <= maxN; n++) {
        pts.push((n === 1 ? "M" : "L") + xPos(n).toFixed(1) + "," + yPos(curve.fn(n)).toFixed(1));
      }
      svg +=
        '<path d="' +
        pts.join(" ") +
        '" fill="none" stroke="' +
        curve.color +
        '" stroke-width="3" stroke-linecap="round"></path>';
    });

    // Vertical cursor at active N
    const curX = xPos(bigON);
    svg +=
      '<line x1="' + curX.toFixed(1) + '" y1="' + padT + '" x2="' + curX.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"></line>';

    // Dots on each curve at active N
    BIGO_CURVES.forEach(function (curve) {
      const ops = curve.fn(bigON);
      const cy = yPos(ops);
      svg +=
        '<circle cx="' + curX.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="5.5" fill="' + curve.color + '" stroke="var(--surface)" stroke-width="2"></circle>';
    });

    // Legend box top-left
    svg += '<g transform="translate(' + (padL + 12) + ',' + (padT + 8) + ')">';
    BIGO_CURVES.forEach(function (curve, idx) {
      const lx = (idx % 3) * 112;
      const ly = Math.floor(idx / 3) * 18;
      svg +=
        '<rect x="' + lx + '" y="' + ly + '" width="11" height="11" rx="3" fill="' + curve.color + '"></rect>' +
        '<text x="' + (lx + 16) + '" y="' + (ly + 10) + '" font-size="11" font-weight="700" fill="var(--text)">' + curve.label + "</text>";
    });
    svg += "</g>";

    document.getElementById("bigo-svg").innerHTML = svg;

    // Operation count cards
    document.getElementById("bigo-cards").innerHTML = BIGO_CURVES.map(function (curve) {
      const ops = Math.round(curve.fn(bigON));
      return (
        '<div class="bigo-stat-card" style="border-top-color:' +
        curve.color +
        '">' +
        '<div class="bigo-formula" style="color:' +
        curve.color +
        '">' +
        curve.label +
        "</div>" +
        '<div class="bigo-ops">' +
        ops.toLocaleString() +
        " ops</div>" +
        '<div class="bigo-example">' +
        curve.name +
        " &bull; " +
        curve.example +
        "</div>" +
        "</div>"
      );
    }).join("");

    // Real-world million comparison
    const ratio = Math.round((bigON * bigON) / Math.max(1, Math.log2(bigON)));
    document.getElementById("bigo-million-text").innerHTML =
      "Right now at <strong>N = " +
      bigON +
      "</strong>, O(n&sup2;) already does <strong>" +
      ratio.toLocaleString() +
      "x</strong> more work than O(log n). At <strong>N = 1,000,000</strong> items (assuming 1,000,000 steps per second): " +
      "<strong>O(log n)</strong> Binary Search finishes in <strong>0.00002 seconds</strong> (~20 steps), " +
      "<strong>O(n log n)</strong> Merge Sort takes <strong>~20 seconds</strong> (~20 million steps), while " +
      "<strong>O(n&sup2;)</strong> Bubble Sort would take <strong>11.5 DAYS</strong> (1 trillion steps)!";
  }

  // ========================================================================
  // 6. TAB 5: GRADIENT DESCENT & ARTIFICIAL NEURON PLAYGROUND
  // ========================================================================
  const GD_TARGET_W = 3.0;
  let gdW = -2.0;
  let gdStepCount = 0;
  let gdHistory = [-2.0];
  let gdTimer = null;

  function gdLoss(w) {
    return (w - GD_TARGET_W) * (w - GD_TARGET_W) + 1.0;
  }

  function gdGrad(w) {
    return 2.0 * (w - GD_TARGET_W);
  }

  function initGradientDescent() {
    const lrSlider = document.getElementById("gd-lr-slider");
    const startSlider = document.getElementById("gd-start-slider");

    lrSlider.addEventListener("input", function () {
      updateLrHint();
    });

    document.querySelectorAll("[data-gd-lr]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        lrSlider.value = btn.getAttribute("data-gd-lr");
        updateLrHint();
      });
    });

    startSlider.addEventListener("input", function () {
      document.getElementById("gd-start-value").textContent = Number(startSlider.value).toFixed(1);
      resetGradientDescent();
    });

    document.getElementById("gd-step-btn").addEventListener("click", function () {
      performGdStep();
    });

    document.getElementById("gd-auto-btn").addEventListener("click", function () {
      if (gdTimer !== null) {
        stopGdAuto();
      } else {
        startGdAuto();
      }
    });

    document.getElementById("gd-reset-btn").addEventListener("click", function () {
      resetGradientDescent();
    });

    updateLrHint();
    resetGradientDescent();
  }

  function updateLrHint() {
    const lr = Number(document.getElementById("gd-lr-slider").value);
    document.getElementById("gd-lr-value").textContent = lr.toFixed(2);
    const hint = document.getElementById("gd-lr-hint");
    if (lr <= 0.08) {
      hint.textContent = "Very cautious -- tiny baby steps";
    } else if (lr <= 0.45) {
      hint.textContent = "Sweet spot -- smooth descent!";
    } else if (lr < 1.0) {
      hint.textContent = "Aggressive -- zig-zags across the valley!";
    } else {
      hint.textContent = "Too high (> 1.0) -- will overshoot & explode!";
    }
  }

  function stopGdAuto() {
    if (gdTimer !== null) {
      window.clearInterval(gdTimer);
      gdTimer = null;
    }
    document.getElementById("gd-auto-btn").textContent = "Auto-Train";
  }

  function startGdAuto() {
    stopGdAuto();
    // If already converged or diverged, reset first so clicking Auto-Train always runs freshly!
    if (Math.abs(gdW - GD_TARGET_W) < 0.015 || Math.abs(gdW - GD_TARGET_W) > 15) {
      resetGradientDescent();
    }
    document.getElementById("gd-auto-btn").textContent = "Pause";
    gdTimer = window.setInterval(function () {
      const keepGoing = performGdStep();
      if (!keepGoing) {
        stopGdAuto();
      }
    }, 340);
  }

  function resetGradientDescent() {
    stopGdAuto();
    gdW = Number(document.getElementById("gd-start-slider").value);
    gdStepCount = 0;
    gdHistory = [gdW];
    renderGradientDescent("Ready", "pill-accent");
  }

  function performGdStep() {
    const lr = Number(document.getElementById("gd-lr-slider").value);
    if (Math.abs(gdW - GD_TARGET_W) > 25) {
      renderGradientDescent("Diverged! Lower Learning Rate", "pill-danger");
      return false;
    }

    const g = gdGrad(gdW);
    const prevDist = Math.abs(gdW - GD_TARGET_W);
    gdW = gdW - lr * g;
    gdStepCount += 1;
    gdHistory.push(gdW);
    if (gdHistory.length > 35) gdHistory.shift();

    const newDist = Math.abs(gdW - GD_TARGET_W);

    if (newDist < 0.015) {
      renderGradientDescent("Converged at the Valley!", "pill-success");
      return false;
    }
    if (newDist > 15) {
      renderGradientDescent("Diverged! Lower Learning Rate", "pill-danger");
      return false;
    }
    if (newDist > prevDist + 0.001) {
      renderGradientDescent("Overshooting Uphill!", "pill-danger");
      return true;
    }
    if (lr > 0.55) {
      renderGradientDescent("Bouncing Across Valley", "pill-warn");
      return true;
    }
    renderGradientDescent("Learning Downhill...", "pill-accent");
    return true;
  }

  function renderGradientDescent(statusText, badgeClass) {
    const badge = document.getElementById("gd-status-badge");
    badge.textContent = statusText;
    badge.className = "pill " + badgeClass;

    const loss = gdLoss(gdW);
    const grad = gdGrad(gdW);

    document.getElementById("gd-stat-step").textContent = String(gdStepCount);
    document.getElementById("gd-stat-w").textContent = gdW.toFixed(2);
    document.getElementById("gd-stat-loss").textContent = loss < 1000 ? loss.toFixed(2) : ">999";
    document.getElementById("gd-stat-grad").textContent = grad.toFixed(2);

    // SVG mapping: w in [-3.5, 9.5], Loss in [0, 44]
    const W = 560;
    const H = 280;
    const padL = 46;
    const padR = 20;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const wMin = -3.5;
    const wMax = 9.5;
    const lMax = 44;

    function xOfW(w) {
      return padL + ((w - wMin) / (wMax - wMin)) * plotW;
    }

    function yOfL(l) {
      return padT + plotH * (1 - l / lMax);
    }

    let svg = "";

    // Grid & axes
    [0, 10, 20, 30, 40].forEach(function (lt) {
      const y = yOfL(lt);
      svg +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-dasharray="3 4"></line>' +
        '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--text-soft)" class="mono">' + lt + "</text>";
    });

    [-3, 0, 3, 6, 9].forEach(function (wt) {
      const x = xOfW(wt);
      svg +=
        '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--border)" stroke-dasharray="3 4"></line>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="10" fill="var(--text-soft)" class="mono">w=' + wt + "</text>";
    });

    // Parabola curve
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const wSample = wMin + (i / 120) * (wMax - wMin);
      const lSample = gdLoss(wSample);
      if (lSample <= lMax) {
        pts.push((pts.length === 0 ? "M" : "L") + xOfW(wSample).toFixed(1) + "," + yOfL(lSample).toFixed(1));
      }
    }
    svg += '<path d="' + pts.join(" ") + '" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round"></path>';

    // Minimum goal marker at w = 3, L = 1
    const gx = xOfW(GD_TARGET_W);
    const gy = yOfL(1);
    svg +=
      '<circle cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" r="6" fill="var(--emerald)"></circle>' +
      '<text x="' + gx.toFixed(1) + '" y="' + (gy - 11).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="800" fill="var(--emerald)">Goal (w=3)</text>';

    // Trail connecting previous steps
    if (gdHistory.length > 1) {
      const trailPts = gdHistory
        .map(function (hw, idx) {
          const cw = Math.max(wMin, Math.min(wMax, hw));
          const cl = Math.min(lMax, gdLoss(cw));
          return (idx === 0 ? "M" : "L") + xOfW(cw).toFixed(1) + "," + yOfL(cl).toFixed(1);
        })
        .join(" ");
      svg += '<path d="' + trailPts + '" fill="none" stroke="var(--amber)" stroke-width="2" stroke-dasharray="5 4"></path>';
    }

    // Past dots
    gdHistory.slice(0, -1).forEach(function (hw) {
      if (hw >= wMin && hw <= wMax && gdLoss(hw) <= lMax) {
        svg += '<circle cx="' + xOfW(hw).toFixed(1) + '" cy="' + yOfL(gdLoss(hw)).toFixed(1) + '" r="3.5" fill="var(--amber)" opacity="0.7"></circle>';
      }
    });

    // Current ball + tangent slope line
    const clampedW = Math.max(wMin, Math.min(wMax, gdW));
    const clampedL = Math.min(lMax, gdLoss(clampedW));
    const bx = xOfW(clampedW);
    const by = yOfL(clampedL);
    const isOffChart = gdW < wMin || gdW > wMax || loss > lMax;

    if (!isOffChart) {
      // Draw short tangent segment at (gdW, loss)
      const dw = 0.85;
      const tX1 = xOfW(gdW - dw);
      const tY1 = yOfL(Math.max(0, Math.min(lMax, loss - grad * dw)));
      const tX2 = xOfW(gdW + dw);
      const tY2 = yOfL(Math.max(0, Math.min(lMax, loss + grad * dw)));
      svg += '<line x1="' + tX1.toFixed(1) + '" y1="' + tY1.toFixed(1) + '" x2="' + tX2.toFixed(1) + '" y2="' + tY2.toFixed(1) + '" stroke="var(--rose)" stroke-width="2.5"></line>';
    }

    svg +=
      '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="9" fill="' + (isOffChart ? "var(--rose)" : "var(--teal)") + '" stroke="#ffffff" stroke-width="2.5"></circle>';

    if (isOffChart) {
      svg += '<text x="' + (W / 2) + '" y="44" text-anchor="middle" font-size="13" font-weight="800" fill="var(--rose)">Ball flew off the hill! Click Reset and lower Learning Rate.</text>';
    }

    document.getElementById("gd-svg").innerHTML = svg;
  }

  // --- Artificial Neuron Playground ---
  let neuronActivation = "relu";

  function initNeuronPlayground() {
    const ids = ["n-x1", "n-w1", "n-x2", "n-w2", "n-bias"];
    ids.forEach(function (id) {
      document.getElementById(id).addEventListener("input", renderNeuron);
    });

    document.getElementById("neuron-act-toggle").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".pill-btn");
      if (!btn) return;
      neuronActivation = btn.getAttribute("data-act");
      document.querySelectorAll("#neuron-act-toggle .pill-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      renderNeuron();
    });

    document.querySelectorAll("[data-neuron-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const preset = btn.getAttribute("data-neuron-preset");
        if (preset === "and") {
          setNeuronSliders(1.0, 2.0, 1.0, 2.0, -3.0);
          setNeuronAct("sigmoid");
        } else if (preset === "or") {
          setNeuronSliders(1.0, 2.0, 0.0, 2.0, -1.0);
          setNeuronAct("sigmoid");
        } else if (preset === "invert") {
          setNeuronSliders(1.0, -2.5, 0.0, 0.0, 1.2);
          setNeuronAct("sigmoid");
        } else {
          setNeuronSliders(1.0, 1.5, 1.0, 1.5, -2.0);
          setNeuronAct("relu");
        }
        renderNeuron();
      });
    });

    renderNeuron();
  }

  function setNeuronSliders(x1, w1, x2, w2, b) {
    document.getElementById("n-x1").value = String(x1);
    document.getElementById("n-w1").value = String(w1);
    document.getElementById("n-x2").value = String(x2);
    document.getElementById("n-w2").value = String(w2);
    document.getElementById("n-bias").value = String(b);
  }

  function setNeuronAct(act) {
    neuronActivation = act;
    document.querySelectorAll("#neuron-act-toggle .pill-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-act") === act);
    });
  }

  function renderNeuron() {
    const x1 = Number(document.getElementById("n-x1").value);
    const w1 = Number(document.getElementById("n-w1").value);
    const x2 = Number(document.getElementById("n-x2").value);
    const w2 = Number(document.getElementById("n-w2").value);
    const b = Number(document.getElementById("n-bias").value);

    document.getElementById("n-x1-val").textContent = x1.toFixed(1);
    document.getElementById("n-w1-val").textContent = w1.toFixed(1);
    document.getElementById("n-x2-val").textContent = x2.toFixed(1);
    document.getElementById("n-w2-val").textContent = w2.toFixed(1);
    document.getElementById("n-bias-val").textContent = b.toFixed(1);

    const z = w1 * x1 + w2 * x2 + b;
    const y = neuronActivation === "relu" ? Math.max(0, z) : 1 / (1 + Math.exp(-z));
    const actName = neuronActivation === "relu" ? "ReLU" : "Sigmoid";

    document.getElementById("neuron-formula").innerHTML =
      "<strong>Step 1 (Weighted Sum):</strong> z = (" +
      w1.toFixed(1) + " &times; " + x1.toFixed(1) + ") + (" +
      w2.toFixed(1) + " &times; " + x2.toFixed(1) + ") + (" +
      b.toFixed(1) + ") = <strong>" + z.toFixed(2) + "</strong><br>" +
      "<strong>Step 2 (" + actName + " Activation):</strong> y = " + actName + "(" + z.toFixed(2) + ") = <strong>" + y.toFixed(3) + "</strong>";

    const col1 = w1 >= 0 ? "#059669" : "#e11d48";
    const col2 = w2 >= 0 ? "#059669" : "#e11d48";
    const stroke1 = 1.8 + Math.abs(w1) * 2.0;
    const stroke2 = 1.8 + Math.abs(w2) * 2.0;
    const outActive = neuronActivation === "relu" ? y > 0.05 : y >= 0.5;
    const outColor = outActive ? "#0d9488" : "#64748b";

    const svg =
      // Wires
      '<line x1="90" y1="55" x2="250" y2="108" stroke="' + col1 + '" stroke-width="' + stroke1.toFixed(1) + '" stroke-linecap="round"></line>' +
      '<line x1="90" y1="160" x2="250" y2="108" stroke="' + col2 + '" stroke-width="' + stroke2.toFixed(1) + '" stroke-linecap="round"></line>' +
      '<line x1="250" y1="36" x2="250" y2="68" stroke="var(--amber)" stroke-width="3" stroke-dasharray="4 3"></line>' +
      '<line x1="294" y1="108" x2="416" y2="108" stroke="' + outColor + '" stroke-width="5" stroke-linecap="round"></line>' +
      // Weight badges
      '<rect x="135" y="54" width="60" height="21" rx="6" fill="var(--surface)" stroke="' + col1 + '" stroke-width="1.5"></rect>' +
      '<text x="165" y="69" text-anchor="middle" font-size="11" font-weight="800" fill="' + col1 + '" class="mono">w1=' + w1.toFixed(1) + "</text>" +
      '<rect x="135" y="138" width="60" height="21" rx="6" fill="var(--surface)" stroke="' + col2 + '" stroke-width="1.5"></rect>' +
      '<text x="165" y="153" text-anchor="middle" font-size="11" font-weight="800" fill="' + col2 + '" class="mono">w2=' + w2.toFixed(1) + "</text>" +
      // Input nodes
      '<circle cx="65" cy="55" r="28" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5"></circle>' +
      '<text x="65" y="51" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-soft)">x1</text>' +
      '<text x="65" y="66" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text)" class="mono">' + x1.toFixed(1) + "</text>" +
      '<circle cx="65" cy="160" r="28" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5"></circle>' +
      '<text x="65" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-soft)">x2</text>' +
      '<text x="65" y="171" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text)" class="mono">' + x2.toFixed(1) + "</text>" +
      // Bias pill
      '<rect x="210" y="10" width="80" height="24" rx="12" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="1.5"></rect>' +
      '<text x="250" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="var(--amber)" class="mono">b = ' + b.toFixed(1) + "</text>" +
      // Central Neuron Body
      '<circle cx="250" cy="108" r="44" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"></circle>' +
      '<text x="250" y="102" text-anchor="middle" font-size="12" font-weight="800" fill="var(--accent)">' + actName + "</text>" +
      '<text x="250" y="121" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-muted)" class="mono">z=' + z.toFixed(2) + "</text>" +
      // Output Node
      '<circle cx="448" cy="108" r="34" fill="' + outColor + '"></circle>' +
      '<text x="448" y="102" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff" opacity="0.88">Output y</text>' +
      '<text x="448" y="120" text-anchor="middle" font-size="14" font-weight="800" fill="#ffffff" class="mono">' + y.toFixed(2) + "</text>";

    document.getElementById("neuron-svg").innerHTML = svg;
  }

  // ========================================================================
  // 7. TAB 6A: TRANSFORMER SELF-ATTENTION EXPLORER
  // ========================================================================
  // Interpretable 5D semantic vectors:
  // [subject_object, container_or_place, action_verb, pronoun_slot, adjective_clue]
  const ATTENTION_SCENARIOS = [
    {
      tokens: ["The", "trophy", "did", "not", "fit", "in", "the", "suitcase", "because", "it", "was", "too", "big"],
      defaultIndex: 9, // "it"
      // Scaled dot-product keys (5D)
      keys: [
        [0.0, 0.0, 0.0, 0.0, 0.0], // The
        [3.6, 0.2, 0.3, 0.3, 1.4], // trophy
        [0.0, 0.0, 1.0, 0.0, 0.0], // did
        [0.0, 0.0, 1.2, 0.0, 0.2], // not
        [1.5, 1.5, 3.0, 0.2, 0.8], // fit
        [0.2, 1.0, 0.6, 0.0, 0.0], // in
        [0.0, 0.0, 0.0, 0.0, 0.0], // the
        [0.2, 3.6, 0.3, 0.3, 0.2], // suitcase
        [0.1, 0.1, 0.4, 0.3, 0.4], // because
        [0.6, 0.2, 0.1, 1.2, 0.6], // it
        [0.1, 0.1, 0.8, 0.2, 0.3], // was
        [0.3, 0.1, 0.1, 0.2, 1.6], // too
        [1.8, 0.1, 0.2, 0.4, 3.2], // big
      ],
      queries: [
        [1.8, 0.1, 0.0, 0.0, 0.0], // The -> trophy
        [1.5, 0.8, 1.6, 0.2, 1.2], // trophy -> fit, big, trophy
        [0.1, 0.1, 2.2, 0.0, 0.0], // did -> fit
        [0.1, 0.1, 2.2, 0.0, 0.2], // not -> fit
        [2.0, 2.0, 1.2, 0.2, 0.6], // fit -> trophy & suitcase!
        [0.2, 2.2, 0.8, 0.0, 0.0], // in -> suitcase
        [0.1, 1.8, 0.0, 0.0, 0.0], // the -> suitcase
        [0.8, 1.5, 1.5, 0.2, 0.2], // suitcase -> fit, suitcase
        [0.2, 0.2, 1.8, 0.4, 1.6], // because -> fit, big
        [2.8, 0.1, 0.1, 0.3, 0.9], // it -> TROPHY (because it was too big!)
        [0.4, 0.1, 0.4, 1.2, 2.0], // was -> big, it
        [0.4, 0.0, 0.1, 0.2, 2.4], // too -> big
        [2.4, 0.1, 0.2, 0.8, 1.2], // big -> trophy & it
      ],
      notes: {
        9: 'Because the sentence ends with <strong>"too big"</strong>, Self-Attention links <strong>"it"</strong> most strongly to <strong>"trophy"</strong> (an object that is too big to fit inside a container)! Switch to the "too small" sentence to watch the spotlight jump!',
        4: 'The action verb <strong>"fit"</strong> pays strong attention to BOTH <strong>"trophy"</strong> and <strong>"suitcase"</strong> to understand what is trying to fit inside what.',
        12: 'The clue word <strong>"big"</strong> attends strongly back to <strong>"trophy"</strong> and <strong>"it"</strong>, revealing which noun is oversized.',
      },
    },
    {
      tokens: ["The", "trophy", "did", "not", "fit", "in", "the", "suitcase", "because", "it", "was", "too", "small"],
      defaultIndex: 9, // "it"
      keys: [
        [0.0, 0.0, 0.0, 0.0, 0.0], // The
        [3.6, 0.2, 0.3, 0.3, 0.2], // trophy
        [0.0, 0.0, 1.0, 0.0, 0.0], // did
        [0.0, 0.0, 1.2, 0.0, 0.2], // not
        [1.5, 1.5, 3.0, 0.2, 0.8], // fit
        [0.2, 1.0, 0.6, 0.0, 0.0], // in
        [0.0, 0.0, 0.0, 0.0, 0.0], // the
        [0.2, 3.6, 0.3, 0.3, 1.4], // suitcase
        [0.1, 0.1, 0.4, 0.3, 0.4], // because
        [0.2, 0.6, 0.1, 1.2, 0.6], // it
        [0.1, 0.1, 0.8, 0.2, 0.3], // was
        [0.1, 0.3, 0.1, 0.2, 1.6], // too
        [0.1, 1.8, 0.2, 0.4, 3.2], // small
      ],
      queries: [
        [1.8, 0.1, 0.0, 0.0, 0.0], // The
        [1.5, 0.8, 1.6, 0.2, 0.2], // trophy
        [0.1, 0.1, 2.2, 0.0, 0.0], // did
        [0.1, 0.1, 2.2, 0.0, 0.2], // not
        [2.0, 2.0, 1.2, 0.2, 0.6], // fit
        [0.2, 2.2, 0.8, 0.0, 0.0], // in
        [0.1, 1.8, 0.0, 0.0, 0.0], // the
        [0.8, 1.5, 1.5, 0.2, 1.2], // suitcase
        [0.2, 0.2, 1.8, 0.4, 1.6], // because
        [0.1, 2.8, 0.1, 0.3, 0.9], // it -> SUITCASE (because it was too small!)
        [0.1, 0.4, 0.4, 1.2, 2.0], // was
        [0.0, 0.4, 0.1, 0.2, 2.4], // too
        [0.1, 2.4, 0.2, 0.8, 1.2], // small -> suitcase & it
      ],
      notes: {
        9: 'Only ONE word changed at the end ("big" &rarr; <strong>"small"</strong>), and Self-Attention immediately shifts <strong>"it"</strong> onto <strong>"suitcase"</strong>! That context-awareness is why Transformers understand language so well.',
        4: 'The verb <strong>"fit"</strong> still connects <strong>"trophy"</strong> and <strong>"suitcase"</strong> together to model the spatial relationship.',
        12: 'The clue word <strong>"small"</strong> attends strongly to <strong>"suitcase"</strong> and <strong>"it"</strong>.',
      },
    },
    {
      tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "tired"],
      defaultIndex: 7, // "it"
      keys: [
        [0.0, 0.0, 0.0, 0.0, 0.0], // The
        [3.7, 0.1, 0.3, 0.3, 1.3], // animal
        [0.1, 0.0, 1.1, 0.0, 0.2], // didn't
        [1.2, 1.4, 3.0, 0.2, 0.4], // cross
        [0.0, 0.0, 0.0, 0.0, 0.0], // the
        [0.1, 3.7, 0.3, 0.2, 0.1], // street
        [0.1, 0.1, 0.4, 0.3, 0.4], // because
        [0.6, 0.2, 0.1, 1.2, 0.6], // it
        [0.1, 0.1, 0.8, 0.2, 0.3], // was
        [1.8, 0.0, 0.2, 0.5, 3.2], // tired
      ],
      queries: [
        [1.8, 0.0, 0.0, 0.0, 0.0], // The
        [1.4, 0.4, 1.6, 0.2, 1.3], // animal
        [0.2, 0.1, 2.2, 0.0, 0.2], // didn't
        [1.8, 1.9, 1.2, 0.2, 0.4], // cross -> animal & street
        [0.0, 1.8, 0.0, 0.0, 0.0], // the
        [0.5, 1.5, 1.6, 0.1, 0.1], // street
        [0.3, 0.1, 1.7, 0.4, 1.6], // because
        [2.8, 0.1, 0.1, 0.3, 0.9], // it -> ANIMAL (because it was tired!)
        [0.4, 0.0, 0.4, 1.1, 2.0], // was
        [2.5, 0.0, 0.2, 0.7, 1.2], // tired -> animal & it
      ],
      notes: {
        7: 'Streets cannot get tired -- living creatures do! Scaled dot-product Self-Attention locks <strong>"it"</strong> squarely onto <strong>"animal"</strong> (with supporting focus on <strong>"tired"</strong>).',
        3: 'The action verb <strong>"cross"</strong> links the actor (<strong>"animal"</strong>) to the place (<strong>"street"</strong>).',
        9: 'The state word <strong>"tired"</strong> attends strongly back to <strong>"animal"</strong> and <strong>"it"</strong>.',
      },
    },
  ];

  let activeSentenceIdx = 0;
  let activeTokenIdx = ATTENTION_SCENARIOS[0].defaultIndex;

  function computeAttentionWeights(scenario, qIdx) {
    const q = scenario.queries[qIdx];
    const scale = Math.sqrt(q.length);
    const scores = scenario.keys.map(function (k) {
      let dot = 0;
      for (let i = 0; i < q.length; i++) dot += q[i] * k[i];
      return dot / scale;
    });
    const maxScore = Math.max.apply(null, scores);
    const exps = scores.map(function (s) {
      return Math.exp(s - maxScore);
    });
    const sumExp = exps.reduce(function (acc, v) {
      return acc + v;
    }, 0);
    return exps.map(function (e) {
      return e / sumExp;
    });
  }

  function initAttentionExplorer() {
    document.getElementById("attention-sentence-tabs").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".pill-btn");
      if (!btn) return;
      activeSentenceIdx = Number(btn.getAttribute("data-sentence"));
      activeTokenIdx = ATTENTION_SCENARIOS[activeSentenceIdx].defaultIndex;
      document.querySelectorAll("#attention-sentence-tabs .pill-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      renderAttentionExplorer();
    });

    document.getElementById("attention-tokens").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".token-pill");
      if (!btn) return;
      activeTokenIdx = Number(btn.getAttribute("data-token-idx"));
      renderAttentionExplorer();
    });

    renderAttentionExplorer();
  }

  function renderAttentionExplorer() {
    const scenario = ATTENTION_SCENARIOS[activeSentenceIdx];
    const weights = computeAttentionWeights(scenario, activeTokenIdx);

    const tokensEl = document.getElementById("attention-tokens");
    tokensEl.style.gridTemplateColumns = "repeat(" + scenario.tokens.length + ", minmax(0, 1fr))";

    let topIdx = 0;
    let topW = -1;
    weights.forEach(function (w, i) {
      if (w > topW) {
        topW = w;
        topIdx = i;
      }
    });

    tokensEl.innerHTML = scenario.tokens
      .map(function (word, idx) {
        const isSel = idx === activeTokenIdx;
        const isStrong = !isSel && weights[idx] >= 0.18;
        const cls = "token-pill" + (isSel ? " selected" : isStrong ? " attended-strong" : "");
        return (
          '<button type="button" class="' +
          cls +
          '" data-token-idx="' +
          idx +
          '">' +
          escapeHtml(word) +
          "</button>"
        );
      })
      .join("");

    // Explanation box
    const customNote = scenario.notes[activeTokenIdx];
    const queryWord = scenario.tokens[activeTokenIdx];
    const topWord = scenario.tokens[topIdx];
    const fallbackNote =
      'Querying <strong>"' +
      escapeHtml(queryWord) +
      '"</strong>: the highest attention weight points to <strong>"' +
      escapeHtml(topWord) +
      '"</strong> (' +
      (topW * 100).toFixed(1) +
      '%). Try clicking <strong>"it"</strong> to see pronoun resolution in action!';

    document.getElementById("attention-explanation").innerHTML = customNote || fallbackNote;

    // Sorted attention bars
    const ranked = scenario.tokens
      .map(function (word, idx) {
        return { word: word, idx: idx, weight: weights[idx] };
      })
      .sort(function (a, b) {
        return b.weight - a.weight;
      });

    document.getElementById("attention-bars").innerHTML = ranked
      .map(function (item) {
        const pct = (item.weight * 100).toFixed(1);
        return (
          '<div class="attn-bar-row">' +
          '<span class="attn-bar-word">' +
          escapeHtml(item.word) +
          "</span>" +
          '<div class="attn-bar-track"><div class="attn-bar-fill" style="width:' +
          pct +
          '%"></div></div>' +
          '<span class="attn-bar-pct">' +
          pct +
          "%</span>" +
          "</div>"
        );
      })
      .join("");

    renderAttentionArcs();
  }

  function renderAttentionArcs() {
    const scenario = ATTENTION_SCENARIOS[activeSentenceIdx];
    const weights = computeAttentionWeights(scenario, activeTokenIdx);
    const n = scenario.tokens.length;
    const W = 840;
    const H = 130;

    function tokenCenterX(i) {
      return ((i + 0.5) / n) * W;
    }

    const fromX = tokenCenterX(activeTokenIdx);
    let svg = "";

    weights.forEach(function (w, idx) {
      if (w < 0.025) return;
      const toX = tokenCenterX(idx);
      const opacity = Math.min(1, 0.16 + w * 1.35);
      const strokeW = Math.max(1.4, w * 12);

      if (idx === activeTokenIdx) {
        // Self-attention loop above the selected word
        svg +=
          '<path d="M ' + (fromX - 10).toFixed(1) + "," + (H - 4) +
          " C " + (fromX - 24).toFixed(1) + "," + (H - 44) +
          " " + (fromX + 24).toFixed(1) + "," + (H - 44) +
          " " + (fromX + 10).toFixed(1) + "," + (H - 4) +
          '" fill="none" stroke="var(--accent)" stroke-width="' + strokeW.toFixed(1) + '" opacity="' + opacity.toFixed(2) + '"></path>';
      } else {
        const midX = (fromX + toX) / 2;
        const dist = Math.abs(toX - fromX);
        const arcTop = Math.max(12, H - 24 - dist * 0.22);
        const color = w >= 0.25 ? "var(--teal)" : "var(--accent)";
        svg +=
          '<path d="M ' + fromX.toFixed(1) + "," + (H - 4) +
          " Q " + midX.toFixed(1) + "," + arcTop.toFixed(1) +
          " " + toX.toFixed(1) + "," + (H - 4) +
          '" fill="none" stroke="' + color + '" stroke-width="' + strokeW.toFixed(1) + '" stroke-linecap="round" opacity="' + opacity.toFixed(2) + '"></path>';

        if (w >= 0.12) {
          const labelY = Math.max(16, (H - 4 + arcTop) / 2 - 4);
          svg +=
            '<text x="' + midX.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="' + color + '" class="mono">' +
            Math.round(w * 100) + "%</text>";
        }
      }
    });

    // Anchor dot at selected query word
    svg += '<circle cx="' + fromX.toFixed(1) + '" cy="' + (H - 4) + '" r="5" fill="var(--accent)"></circle>';

    document.getElementById("attention-arcs-svg").innerHTML = svg;
  }

  // ========================================================================
  // 8. TAB 6B: 15-QUESTION MULTI-TRACK INTERACTIVE QUIZ
  // ========================================================================
  let quizTrackFilter = "all";
  let quizCurrentIdx = 0;
  let quizAnswers = {}; // { questionId: chosenOptionIndex }

  function getFilteredQuestions() {
    if (quizTrackFilter === "all") return QUIZ_QUESTIONS;
    const t = Number(quizTrackFilter);
    return QUIZ_QUESTIONS.filter(function (q) {
      return q.track === t;
    });
  }

  function initQuiz() {
    document.getElementById("quiz-filter-pills").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".pill-btn");
      if (!btn) return;
      quizTrackFilter = btn.getAttribute("data-quiz-track");
      quizCurrentIdx = 0;
      document.querySelectorAll("#quiz-filter-pills .pill-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      renderQuiz();
    });

    document.getElementById("quiz-dots").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".quiz-dot-btn");
      if (!btn) return;
      quizCurrentIdx = Number(btn.getAttribute("data-q-index"));
      renderQuiz();
    });

    document.getElementById("quiz-options").addEventListener("click", function (ev) {
      const btn = ev.target.closest(".quiz-opt-btn");
      if (!btn || btn.disabled) return;
      const list = getFilteredQuestions();
      const q = list[quizCurrentIdx];
      if (!q || quizAnswers[q.id] !== undefined) return;
      quizAnswers[q.id] = Number(btn.getAttribute("data-opt-idx"));
      renderQuiz();
    });

    document.getElementById("quiz-prev-btn").addEventListener("click", function () {
      if (quizCurrentIdx > 0) {
        quizCurrentIdx -= 1;
        renderQuiz();
      }
    });

    document.getElementById("quiz-next-btn").addEventListener("click", function () {
      const list = getFilteredQuestions();
      if (quizCurrentIdx < list.length - 1) {
        quizCurrentIdx += 1;
        renderQuiz();
      }
    });

    document.getElementById("quiz-restart-btn").addEventListener("click", function () {
      quizAnswers = {};
      quizCurrentIdx = 0;
      renderQuiz();
    });

    renderQuiz();
  }

  function renderQuiz() {
    const list = getFilteredQuestions();
    if (quizCurrentIdx >= list.length) quizCurrentIdx = 0;
    const q = list[quizCurrentIdx];

    // Global score within current filter
    let answered = 0;
    let correct = 0;
    list.forEach(function (item) {
      if (quizAnswers[item.id] !== undefined) {
        answered += 1;
        if (quizAnswers[item.id] === item.correct) correct += 1;
      }
    });
    document.getElementById("quiz-score-pill").textContent =
      "Score: " + correct + " / " + answered + (answered < list.length ? " answered" : " complete!");

    // Navigator dots
    document.getElementById("quiz-dots").innerHTML = list
      .map(function (item, idx) {
        const chosen = quizAnswers[item.id];
        let cls = "quiz-dot-btn";
        if (idx === quizCurrentIdx) cls += " current";
        if (chosen !== undefined) {
          cls += chosen === item.correct ? " correct" : " wrong";
        }
        return (
          '<button type="button" class="' +
          cls +
          '" data-q-index="' +
          idx +
          '">' +
          (idx + 1) +
          "</button>"
        );
      })
      .join("");

    // Current question
    const trackNames = { 1: "Track 1: Computing", 2: "Track 2: Software Eng", 3: "Track 3: AI & ML" };
    document.getElementById("quiz-q-counter").textContent =
      "Question " + (quizCurrentIdx + 1) + " of " + list.length;
    document.getElementById("quiz-q-track-tag").textContent = trackNames[q.track];
    document.getElementById("quiz-q-prompt").textContent = q.prompt;

    const chosen = quizAnswers[q.id];
    const isAnswered = chosen !== undefined;
    const letters = ["A", "B", "C", "D"];

    document.getElementById("quiz-options").innerHTML = q.options
      .map(function (optText, idx) {
        let cls = "quiz-opt-btn";
        if (isAnswered) {
          if (idx === q.correct) cls += " opt-correct";
          else if (idx === chosen) cls += " opt-wrong";
        }
        return (
          '<button type="button" class="' +
          cls +
          '" data-opt-idx="' +
          idx +
          '"' +
          (isAnswered ? " disabled" : "") +
          ">" +
          '<span class="quiz-opt-letter">' +
          letters[idx] +
          "</span>" +
          "<span>" +
          escapeHtml(optText) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    const feedbackEl = document.getElementById("quiz-feedback");
    if (isAnswered) {
      const gotItRight = chosen === q.correct;
      feedbackEl.className = "quiz-feedback " + (gotItRight ? "ok" : "nope");
      feedbackEl.innerHTML =
        "<strong>" +
        (gotItRight ? "Spot on!" : "Good try -- here's the key idea:") +
        "</strong> " +
        escapeHtml(q.explanation) +
        ' <a href="' +
        escapeHtml(q.chapterPath) +
        '" style="font-weight:700;margin-left:6px;">Read ' +
        escapeHtml(q.chapterLabel) +
        " &rarr;</a>";
    } else {
      feedbackEl.className = "quiz-feedback hidden";
      feedbackEl.innerHTML = "";
    }

    document.getElementById("quiz-prev-btn").disabled = quizCurrentIdx === 0;
    document.getElementById("quiz-next-btn").disabled = quizCurrentIdx === list.length - 1;

    // Completion celebration banner
    const banner = document.getElementById("quiz-complete-banner");
    if (answered === list.length && list.length > 0) {
      const pct = Math.round((correct / list.length) * 100);
      const cheer =
        pct >= 90
          ? "Outstanding mastery, Ryan! You're thinking like a true computer scientist & AI engineer!"
          : pct >= 70
          ? "Awesome work, Ryan! Click any red dot above to review the tricky questions."
          : "Great warm-up! Check out the linked chapters and playgrounds, then try Restart Quiz!";
      banner.textContent =
        "Finished! You scored " + correct + " / " + list.length + " (" + pct + "%). " + cheer;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  // ========================================================================
  // BOOTSTRAP ALL MODULES ON DOM READY
  // ========================================================================
  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initTabs();
    initStackExplorer();
    initCurriculumTracker();
    initBinaryAndGates();
    initBigOVisualizer();
    initGradientDescent();
    initNeuronPlayground();
    initAttentionExplorer();
    initQuiz();
  });
})();
