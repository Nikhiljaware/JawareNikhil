import { PortfolioData } from '../types/portfolio';

export const DEFAULT_PORTFOLIO: PortfolioData = {
  name: 'Nikhil Deepak Jaware',
  role: 'Full Stack Java Developer | Software Engineer | DevOps Enthusiast',
  gradYear: 'B.E. CS (2022–2026) · MBA (2026–2028)',
  location: 'Roha, Raigad, Maharashtra, India',
  phone: '+91-9923234172',
  headline: 'DRIVEN BY CODE. BUILT TO CREATE.',
  bio: "I'm Nikhil Deepak Jaware, a Full Stack Java Developer, Software Engineer, and DevOps Enthusiast with hands-on experience in Java, Spring Boot, React.js, JavaScript, REST APIs, MySQL, AWS, and Cloud Engineering.",
  homeParagraphs: [
    "I'm Nikhil Deepak Jaware, a Full Stack Java Developer and Software Engineer with hands-on experience building full-stack applications using Java, Spring Boot, React.js, JavaScript, REST APIs, and MySQL.",
    'I enjoy architecting scalable backend services, writing clean reusable code, and working with AWS, Cloud Engineering, Docker, Kubernetes, and DevOps practices.',
    'From backend REST API design to cloud deployment, I focus on turning practical ideas into reliable software products.',
  ],
  aboutParagraphs: [
    "I'm Nikhil Deepak Jaware, a Software Engineer and Full Stack Java Developer passionate about backend engineering, Cloud Engineering, and DevOps. I have hands-on experience with Java, Spring Boot, React.js, JavaScript, REST APIs, and MySQL.",
    'I specialize in developing scalable web applications, designing modular RESTful services, and deploying database-driven systems using AWS, Git, Docker, Kubernetes, and CI/CD DevOps workflows.',
    'My engineering background includes internships at SETTribe LLP, Zenzor, and AI Ally, shipped full-stack projects, and national hackathon achievements.',
  ],
  educationSummary: 'B.E. Computer Science (2022–2026) | MBA (2026–2028)',
  heroImage: '/src/assets/images/hero_fresher_workspace_1797057171704.jpg',
  email: 'nikhiljaware831@gmail.com',
  githubUrl: 'https://github.com/Nikhiljaware',
  linkedinUrl: 'https://in.linkedin.com/in/nikhil-jaware',
  portfolioUrl: 'https://nikhiljaware.in',
  resumePdfUrl: '/assets/aistudio/Resume__1__7630e259.pdf',
  availability:
    'Open to Full Stack Java Developer, Backend & Cloud Engineering roles · Roha, Raigad, Maharashtra, India (+91-9923234172).',
  metrics: [
    {
      value: '05',
      label: 'Shipped Projects',
      context: 'StrataFlow AI, GayaanSetu, Supply Chain, CampusGig & Student Portal',
    },
    {
      value: '12 Mo',
      label: 'Internship Experience',
      context: 'SETTribe LLP, Zenzor & AI Ally (3 internships)',
    },
    {
      value: '7.94',
      label: 'B.E. CSE',
      context: 'Matoshri College of Engineering (SPPU), Nashik',
    },
    {
      value: '2x',
      label: 'Hackathon Podiums',
      context: '2nd Runner-up PU Code & 3rd Runner-up Hack-a-Loud',
    },
  ],
  capabilities: [
    {
      id: 'languages',
      label: 'Programming Languages',
      headline: '01. Programming Languages',
      description:
        'Core systems, object-oriented, and scripting languages powering full-stack applications, automation, and algorithmic problem solving.',
      deliverables: [
        'Enterprise Java & C# backend architectures',
        'TypeScript & JavaScript full-stack engineering',
        'Python automation and C/C++ foundations',
      ],
      tooling: ['Java', 'Python', 'C', 'C++', 'JavaScript', 'TypeScript', 'C#', 'Ruby'],
      proofSnippetTitle: 'Spring Boot REST Controller Pattern (Java)',
      proofSnippet: `@RestController
@RequestMapping("/api/v1/products")
public class ProductController {
  @GetMapping("/{id}")
  public ResponseEntity<ProductDto> getById(@PathVariable Long id) {
    return ResponseEntity.ok(service.findProductTrace(id));
  }
}`,
      proofMetricLabel: 'Core Stack',
      proofMetricValue: '8 Languages',
    },
    {
      id: 'frontend',
      label: 'Frontend Development',
      headline: '02. Frontend Development',
      description:
        'Interactive, responsive user interfaces, component state management, and node-based visual workflows.',
      deliverables: [
        'React.js, Angular.js & React Flow visual interfaces',
        'Tailwind CSS & Bootstrap responsive UI/UX systems',
        'Redux & Zustand predictable client state management',
      ],
      tooling: [
        'HTML5',
        'CSS3',
        'React.js',
        'Angular.js',
        'Bootstrap',
        'Tailwind CSS',
        'React Hooks',
        'React Router',
        'Redux',
        'Zustand',
        'React Flow (@xyflow/react)',
        'Vite',
        'Responsive Web Design',
        'UI/UX Development',
      ],
      proofSnippetTitle: 'React Flow + Zustand Node State Hook',
      proofSnippet: `const onNodesChange = useCallback(
  (changes: NodeChange[]) =>
    set((state) => ({ nodes: applyNodeChanges(changes, state.nodes) })),
  []
);`,
      proofMetricLabel: 'UI Ecosystem',
      proofMetricValue: '14 Skills',
    },
    {
      id: 'backend',
      label: 'Backend Development',
      headline: '03. Backend Development',
      description:
        'Scalable RESTful APIs, Spring ecosystems, Node.js/Express services, Python web frameworks, and real-time socket servers.',
      deliverables: [
        'Spring Boot, Spring MVC, Spring Data JPA & Hibernate services',
        'Node.js, Express.js, Django & Flask API backends',
        'Microservices architecture, Socket.IO & WebSockets',
      ],
      tooling: [
        'Spring Boot',
        'Spring MVC',
        'Spring Data JPA',
        'Hibernate',
        'Node.js',
        'Express.js',
        'Django',
        'Flask',
        'RESTful API Development',
        'API Integration',
        'Microservices Architecture',
        'Socket.IO',
        'WebSockets',
      ],
      proofSnippetTitle: 'Express.js + Socket.IO Collaboration Server',
      proofSnippet: `io.on('connection', (socket) => {
  socket.on('workflow:join', (roomId) => socket.join(roomId));
  socket.on('workflow:sync', (roomId, update) => {
    socket.to(roomId).emit('workflow:sync', update);
  });
});`,
      proofMetricLabel: 'API & Server',
      proofMetricValue: '13 Skills',
    },
    {
      id: 'databases',
      label: 'Database Management',
      headline: '04. Database Management',
      description:
        'Relational SQL modeling and cloud-native NoSQL document stores for reliable CRUD workflows and schema design.',
      deliverables: [
        'MySQL relational database design & SQL queries',
        'MongoDB, MongoDB Atlas & Mongoose ODM modeling',
        'Firebase real-time document synchronization',
      ],
      tooling: [
        'MySQL',
        'MongoDB',
        'MongoDB Atlas',
        'Firebase',
        'Mongoose',
        'SQL',
        'NoSQL',
        'Database Design',
        'CRUD Operations',
        'Database Management',
      ],
      proofSnippetTitle: 'MySQL Supply Chain Traceability Query',
      proofSnippet: `SELECT b.batch_code, s.checkpoint, s.verified_tx_hash, s.updated_at
FROM supply_batches b
JOIN batch_stages s ON s.batch_id = b.id
WHERE b.product_id = ? ORDER BY s.updated_at ASC;`,
      proofMetricLabel: 'Data Layer',
      proofMetricValue: '10 Skills',
    },
    {
      id: 'cloud',
      label: 'Cloud & DevOps',
      headline: '05. Cloud & DevOps',
      description:
        'Containerized deployments, cloud infrastructure, version control, Linux environments, and automated CI/CD workflows.',
      deliverables: [
        'Amazon Web Services (AWS), S3 & EC2 infrastructure',
        'Docker containerization, Kubernetes & OpenShift',
        'Git, GitHub, CI/CD pipelines & build automation',
      ],
      tooling: [
        'Amazon Web Services (AWS)',
        'AWS S3',
        'AWS EC2',
        'Docker',
        'Kubernetes',
        'OpenShift',
        'Linux',
        'Git',
        'GitHub',
        'CI/CD Pipelines',
        'Cloud Deployment',
        'Containerization',
        'DevOps Practices',
        'Build Automation',
      ],
      proofSnippetTitle: 'Multi-Stage Java Spring Boot Dockerfile',
      proofSnippet: `FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY . .
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre-alpine
COPY --from=build /app/target/*.jar app.jar
ENTRYPOINT ["java", "-jar", "/app.jar"]`,
      proofMetricLabel: 'Infra & CI/CD',
      proofMetricValue: '14 Skills',
    },
    {
      id: 'ai-ml',
      label: 'AI & Machine Learning',
      headline: '06. AI & Machine Learning',
      description:
        'Integrating generative AI models, Azure machine learning workflows, prompt engineering, and intelligent automation.',
      deliverables: [
        'Google Gemini API & Google AI Studio integrations',
        'Azure AI Studio & Azure Machine Learning pipelines',
        'Prompt engineering & AI workflow integration',
      ],
      tooling: [
        'Google Gemini API',
        'Google AI Studio',
        'Azure AI Studio',
        'Azure Machine Learning',
        'Generative AI Integration',
        'AI-powered Application Development',
        'Prompt Engineering',
        'Machine Learning Fundamentals',
        'AI Workflow Integration',
      ],
      proofSnippetTitle: 'Google Gemini Workflow Generation Request',
      proofSnippet: `const result = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: \`Generate workflow nodes and edges for: \${prompt}\`,
});`,
      proofMetricLabel: 'AI Engineering',
      proofMetricValue: '9 Skills',
    },
    {
      id: 'software-engineering',
      label: 'Software Engineering',
      headline: '07. Software Engineering',
      description:
        'Clean code architecture, object-oriented principles, data structures, design patterns, testing, and Agile delivery.',
      deliverables: [
        'OOP, Data Structures & Algorithms, and Design Patterns',
        'Clean, reusable & modular code with debugging rigor',
        'SDLC, Software Testing, Agile & System Design fundamentals',
      ],
      tooling: [
        'Object-Oriented Programming (OOP)',
        'Data Structures & Algorithms',
        'Clean Code Principles',
        'Reusable & Modular Code',
        'Debugging & Troubleshooting',
        'Problem Solving',
        'Software Development Life Cycle (SDLC)',
        'Software Testing',
        'Agile Methodology',
        'Design Patterns',
        'System Design Fundamentals',
      ],
      proofSnippetTitle: 'Service Interface & Strategy Pattern',
      proofSnippet: `public interface TraceVerificationStrategy {
  VerificationResult verifyBatch(String batchId, String txHash);
}`,
      proofMetricLabel: 'Core Craft',
      proofMetricValue: '11 Skills',
    },
    {
      id: 'api-realtime',
      label: 'API & Real-Time',
      headline: '08. API & Real-Time Technologies',
      description:
        'End-to-end HTTP communication, client-server data transport, API validation, and CRDT real-time multi-user sync.',
      deliverables: [
        'REST APIs, JSON, Axios, Fetch API, HTTP/HTTPS & CORS',
        'Automated endpoint testing & collections in Postman',
        'Conflict-free CRDT state synchronization with Yjs',
      ],
      tooling: [
        'REST APIs',
        'JSON',
        'Axios',
        'Fetch API',
        'HTTP / HTTPS',
        'CORS',
        'Postman',
        'Yjs',
        'Real-Time Collaboration',
      ],
      proofSnippetTitle: 'Yjs Shared Map + Axios Persistence Sync',
      proofSnippet: `const yNodes = ydoc.getArray('workflow-nodes');
yNodes.observe(() => setNodes(yNodes.toArray()));
await axios.put(\`/api/workflows/\${workflowId}\`, { nodes: yNodes.toArray() });`,
      proofMetricLabel: 'Transport & Sync',
      proofMetricValue: '9 Skills',
    },
    {
      id: 'blockchain',
      label: 'Blockchain & Web3',
      headline: '09. Blockchain & Web3',
      description:
        'Wallet-authenticated decentralized verification, smart contract interactions, and supply chain provenance.',
      deliverables: [
        'MetaMask wallet connection & transaction signing',
        'Smart contract interaction & transaction verification',
        'Tamper-evident supply chain traceability',
      ],
      tooling: [
        'Blockchain Fundamentals',
        'MetaMask',
        'Web3 Integration',
        'Smart Contract Interaction',
        'Transaction Verification',
        'Supply Chain Traceability',
      ],
      proofSnippetTitle: 'MetaMask Supply Chain Checkpoint Signing',
      proofSnippet: `const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
const txHash = await contract.methods
  .recordCheckpoint(batchId, stageLocation)
  .send({ from: accounts[0] });`,
      proofMetricLabel: 'Web3 Stack',
      proofMetricValue: '6 Skills',
    },
    {
      id: 'tools',
      label: 'Tools & Platforms',
      headline: '10. Tools & Platforms',
      description:
        'Daily developer IDEs, package tooling, cloud consoles, and Microsoft Power Platform low-code analytics.',
      deliverables: [
        'Visual Studio Code, IntelliJ IDEA, Eclipse & npm',
        'Microsoft Power Apps, Power Pages & Power BI',
        'Firebase Console administration & monitoring',
      ],
      tooling: [
        'Visual Studio Code',
        'IntelliJ IDEA',
        'Eclipse',
        'npm',
        'Power Apps',
        'Power Pages',
        'Power BI',
        'Firebase Console',
      ],
      proofSnippetTitle: 'Power Platform + Cloud Telemetry Workflow',
      proofSnippet: `// Power Apps -> REST Connector -> Azure / Firebase Analytics
npm run build && firebase deploy --only hosting`,
      proofMetricLabel: 'Productivity',
      proofMetricValue: '8 Skills',
    },
  ],
  projects: [
    {
      id: 'strataflow-ai',
      title: 'StrataFlow AI',
      subtitle:
        'AI-powered collaborative workflow builder featuring interactive node-based visualizations, real-time collaboration, and intelligent workflow generation using Google Gemini.',
      year: '2026',
      category: 'Full-Stack / AI-Powered',
      stack: [
        'React.js',
        'TypeScript',
        'Tailwind CSS',
        'Node.js',
        'Express.js',
        'MongoDB',
        'Socket.IO',
        'React Flow',
        'Zustand',
        'Google Gemini API',
        'Yjs',
      ],
      image: '/src/assets/images/hero_fresher_workspace_1797057171704.jpg',
      featured: true,
      summary:
        'Developed an AI-powered collaborative workflow builder that enables users to visually design workflows using interactive nodes, collaborate in real time, and leverage Google Gemini for intelligent workflow assistance.',
      problem:
        'Designing and managing complex workflows can be difficult when teams rely on disconnected tools, manual processes, and limited collaboration capabilities.',
      architecture:
        'Built an interactive React.js and TypeScript frontend using React Flow for node-based workflow visualization. Integrated Node.js and Express.js backend services with MongoDB for data management, Socket.IO and Yjs for real-time collaboration, and Google Gemini API for AI-powered functionality.',
      outcome:
        'Enabled real-time collaborative node-based workflow creation with Google Gemini AI workflow assistance, Zustand state management, and MongoDB persistence.',
      highlights: [
        'Interactive node-based workflow creation.',
        'AI-powered workflow assistance using Google Gemini.',
        'Real-time collaboration using Socket.IO and Yjs.',
        'State management using Zustand.',
        'REST API integration and MongoDB data management.',
        'Responsive interface with Tailwind CSS.',
      ],
      techRoles: [
        { name: 'React.js', role: 'Frontend' },
        { name: 'Node.js / Express.js', role: 'Backend' },
        { name: 'MongoDB', role: 'Database' },
        { name: 'Google Gemini API', role: 'AI Integration' },
        { name: 'Socket.IO / Yjs', role: 'Real-Time Collaboration' },
        { name: 'React Flow', role: 'Workflow Visualization' },
      ],
      benchmarks: [
        { label: 'Visual Workflow Builder', value: 'React Flow' },
        { label: 'Database', value: 'MongoDB' },
        { label: 'AI Integration', value: 'Google Gemini' },
      ],
      tradeOff: {
        decision: 'Combined Yjs CRDT state syncing over Socket.IO with Zustand canvas state',
        alternativeRejected: 'Polling MongoDB or overwriting full node JSON snapshots on edit',
        rationale:
          'CRDT synchronization via Yjs and Socket.IO keeps multi-user node edits conflict-free in real time while Zustand handles responsive canvas interactions and Express.js persists workflows to MongoDB.',
      },
      repoUrl: 'https://github.com/Nikhiljaware/StrataFlow',
      liveUrl: 'https://github.com/Nikhiljaware/StrataFlow',
    },
    {
      id: 'gayaansetu',
      title: 'GayaanSetu',
      subtitle: 'Responsive educational platform with Firebase Auth, Express.js REST APIs & AWS',
      year: '2026',
      category: 'Full-Stack',
      stack: ['HTML', 'CSS', 'JavaScript', 'Firebase', 'Bootstrap', 'Express.js', 'AWS'],
      image: '/src/assets/images/project_transit_atlas_1797057173215.jpg',
      featured: true,
      summary:
        'Developed a responsive educational platform with Firebase Authentication, providing secure access to centralized learning resources and integrated Express.js REST APIs.',
      problem:
        'Students needed a single centralized, mobile-friendly hub to access verified study materials and course resources without scattered links or unauthenticated portals.',
      architecture:
        'Combined a responsive Bootstrap frontend with Firebase Authentication and custom Express.js REST APIs for user authentication, data handling, and AWS deployment.',
      outcome:
        'Delivered secure, centralized access to structured learning resources with live production hosting on Netlify.',
      benchmarks: [
        { label: 'Auth Layer', value: 'Firebase' },
        { label: 'Backend API', value: 'Express.js' },
        { label: 'Cloud Deploy', value: 'AWS / Live' },
      ],
      tradeOff: {
        decision: 'Paired Firebase Authentication with custom Express.js REST APIs',
        alternativeRejected: 'Rolling custom JWT auth and password storage from scratch',
        rationale:
          'Firebase Auth handles token issuance and session security out of the box, while Express.js gives full server-side flexibility for resource endpoints and role checks.',
      },
      repoUrl: 'https://github.com/Nikhiljaware',
      liveUrl: 'https://gyannsetu.netlify.app',
    },
    {
      id: 'supply-chain-management',
      title: 'Supply Chain Management',
      subtitle: 'Blockchain-enabled traceability platform using React.js, Spring Boot, MySQL & MetaMask',
      year: '2025',
      category: 'Full-Stack',
      stack: ['React.js', 'Java', 'Spring Boot', 'MySQL', 'Bootstrap', 'MetaMask'],
      image: '/src/assets/images/project_code_sandbox_1797057174584.jpg',
      featured: true,
      summary:
        'Designed a blockchain-enabled supply chain management platform to improve product traceability and transparency across supply chain operations.',
      problem:
        'Traditional supply chain logs can be altered between handoffs, making product provenance verification difficult for manufacturers, distributors, and buyers.',
      architecture:
        'Integrated a React.js + Bootstrap interface with Java Spring Boot REST APIs, relational MySQL records, and MetaMask wallet transactions for tamper-evident product tracking.',
      outcome:
        'Enabled end-to-end product traceability with verifiable transaction checkpoints and structured relational reporting.',
      benchmarks: [
        { label: 'Backend Core', value: 'Spring Boot' },
        { label: 'Database', value: 'MySQL' },
        { label: 'Web3 Auth', value: 'MetaMask' },
      ],
      tradeOff: {
        decision: 'Hybrid MySQL + MetaMask on-chain checkpoint architecture',
        alternativeRejected: 'Storing full product metadata directly on-chain',
        rationale:
          'Keeping rich queries and product catalogs in MySQL while anchoring ownership & verification transactions via MetaMask preserves speed and avoids high gas overhead.',
      },
      repoUrl: 'https://github.com/Nikhiljaware',
      liveUrl: 'https://github.com/Nikhiljaware',
    },
    {
      id: 'campusgig',
      title: 'CampusGig',
      subtitle: 'Student-focused internship and career opportunity portal',
      year: '2024',
      category: 'Full-Stack',
      stack: ['HTML', 'CSS', 'JavaScript', 'Firebase', 'Bootstrap', 'Express.js'],
      image: '/src/assets/images/project_audio_waveform_1797057172143.jpg',
      featured: false,
      summary:
        'Created a student-focused internship and opportunity portal for browsing job listings and accessing career opportunities.',
      problem:
        'College students frequently miss relevant internships and campus gigs spread across notice boards and messaging groups.',
      architecture:
        'Built with a clean responsive Bootstrap frontend backed by Express.js server-side routes and Firebase real-time data management.',
      outcome:
        'Launched live portal enabling students to browse structured internship listings and career opportunities across devices.',
      benchmarks: [
        { label: 'Year Shipped', value: '2024' },
        { label: 'Data Store', value: 'Firebase' },
        { label: 'Status', value: 'Live Demo' },
      ],
      tradeOff: {
        decision: 'Used Express.js middleware alongside Firebase client data sync',
        alternativeRejected: 'Pure static client-only listing page',
        rationale:
          'Adding Express.js server-side endpoints enabled structured validation, listing moderation, and scalable API expansion.',
      },
      repoUrl: 'https://github.com/Nikhiljaware/CampusGIG',
      liveUrl: 'https://campusgig.netlify.app/pages/',
    },
    {
      id: 'student-management-system',
      title: 'Student Management System',
      subtitle: 'Web-based student record portal with Firebase storage & input validation',
      year: '2023',
      category: 'UI Systems',
      stack: ['HTML', 'CSS', 'JavaScript', 'Firebase', 'Bootstrap', 'Express.js'],
      image: '/src/assets/images/project_campus_ledger_1797057174981.jpg',
      featured: false,
      summary:
        'Engineered a web-based student management portal for maintaining and organizing student information efficiently.',
      problem:
        'Manual spreadsheets and paper student registers led to duplicate records, formatting errors, and slow student lookups.',
      architecture:
        'Implemented Firebase-based data storage, Express.js server routing, strict client/server input validation, and responsive Bootstrap CRUD interfaces.',
      outcome:
        'Streamlined reliable academic record management with live deployment for college users.',
      benchmarks: [
        { label: 'Year Shipped', value: '2023' },
        { label: 'Validation', value: 'Strict CRUD' },
        { label: 'Status', value: 'Live Demo' },
      ],
      tradeOff: {
        decision: 'Enforced schema validation before writing records to Firebase',
        alternativeRejected: 'Direct unvalidated writes from HTML forms',
        rationale:
          'Upfront input validation prevents malformed student IDs and missing academic fields from corrupting records.',
      },
      repoUrl: 'https://github.com/Nikhiljaware/SMS',
      liveUrl: 'https://studentmangement-mcoerc.netlify.app',
    },
  ],
  notes: [
    {
      id: 'spring-boot-postman',
      title: 'Structuring Clean REST APIs in Spring Boot & Validating Contracts with Postman',
      date: '2026',
      readTime: '4 min read',
      topic: 'Java & Backend',
      excerpt:
        'Lessons from building and testing multi-module RESTful APIs during my Full Stack Java Internship at SETTribe LLP.',
      body: [
        'Integrating frontend components against evolving backend modules breaks fast when DTO shapes or status codes are inconsistent.',
        'At SETTribe LLP, standardizing Spring Boot controller responses and maintaining shared Postman test collections helped catch contract mismatches before frontend integration.',
      ],
      takeaway:
        'Pair every REST endpoint change with an updated Postman collection so frontend and backend integration stays predictable.',
    },
    {
      id: 'hybrid-blockchain-supply',
      title: 'Pairing React.js & Spring Boot With MetaMask for Supply Chain Traceability',
      date: '2025',
      readTime: '3 min read',
      topic: 'Full-Stack Architecture',
      excerpt:
        'How we combined MySQL relational speed with MetaMask cryptographic verification in our Supply Chain Management platform.',
      body: [
        'Supply chain dashboards need fast filtering across batches, vendors, and stages—queries that MySQL + Spring Data JPA handle effortlessly.',
        'By keeping operational data in MySQL and using MetaMask for verifiable checkpoint signatures, the React.js UI stayed snappy while preserving audit transparency.',
      ],
      takeaway:
        'Use relational databases for fast operational queries and cryptographic transactions selectively where tamper-proof verification matters.',
    },
  ],
  milestones: [
    {
      period: 'Jul 2026 – May 2028',
      title: 'Master of Business Administration (MBA) — Online',
      institution: 'Dr. D. Y. Patil Vidyapeeth, Pune',
      detail:
        'Pursuing online MBA to pair Full Stack Java & Cloud engineering expertise with product management, business operations, and leadership.',
    },
    {
      period: 'Nov 2022 – Jun 2026',
      title: 'Bachelor of Engineering in Computer Science',
      institution: 'Matoshri College of Engineering & Research Centre (SPPU), Nashik · CGPA: 7.94/10',
      detail:
        'Completed undergraduate CS engineering with hands-on software projects, DevOps/Cloud certifications, and national hackathon awards (2nd Runner-up PU Code Hackathon, 3rd Runner-up Hack-a-Loud GDSC-RAIT).',
    },
    {
      period: 'Mar 2022',
      title: 'Higher Secondary Certificate (HSC) — 63.67%',
      institution: 'Konkan Education Society, Roha, Raigad',
      detail: 'Completed senior secondary board education in Roha-Raigad, Maharashtra.',
    },
    {
      period: 'Mar 2020',
      title: 'Secondary School Certificate (SSC) — 75.00%',
      institution: 'Konkan Education Society, Roha, Raigad',
      detail: 'Completed secondary school certification in Roha-Raigad, Maharashtra.',
    },
  ],
  experience: [
    {
      id: 'settribe-llp',
      period: '3 Months',
      role: 'Full Stack Java Intern',
      company: 'SETTribe LLP',
      location: 'Full Stack Java',
      summary:
        'Developed RESTful APIs using Java and Spring Boot across multiple application modules while integrating frontend services.',
      highlights: [
        'Developed RESTful APIs using Java and Spring Boot across multiple application modules.',
        'Integrated frontend components with backend services and tested API functionality using Postman.',
        'Improved backend integration through debugging, API validation, and troubleshooting.',
      ],
      stack: ['Java', 'Spring Boot', 'REST APIs', 'Postman', 'Frontend Integration'],
    },
    {
      id: 'zenzor',
      period: '3 Months',
      role: 'Python & Java Intern',
      company: 'Zenzor',
      location: 'Python & Java',
      summary:
        'Built programming solutions and automation-oriented applications using Python and Java.',
      highlights: [
        'Built programming solutions and automation-oriented applications using Python and Java.',
        'Applied object-oriented programming principles, debugging techniques, and problem-solving skills to practical development tasks.',
      ],
      stack: ['Python', 'Java', 'OOP', 'Automation', 'Debugging'],
    },
    {
      id: 'ai-ally',
      period: '6 Months',
      role: 'AI Intern',
      company: 'AI Ally',
      location: 'Azure AI & Low-Code',
      summary:
        'Developed AI-powered applications and data-driven workflows using Microsoft Azure AI and Power Platform.',
      highlights: [
        'Developed AI-powered applications using Azure AI Studio and Azure Machine Learning.',
        'Created low-code applications and data-driven workflows using Microsoft Power Apps and Power BI.',
      ],
      stack: ['Azure AI Studio', 'Azure Machine Learning', 'Power Apps', 'Power BI'],
    },
  ],
  certifications: [
    'IBM Full Stack Software Developer – IBM (2024)',
    'Full Stack Java Development – SEED Infotech (2025)',
    'DevOps and Cloud Engineering – Skillected Pvt. Ltd. (2026)',
  ],
  achievements: [
    '2nd Runner-up – PU Code Hackathon, Parul University',
    '3rd Runner-up – Hack-a-Loud, GDSC-RAIT',
  ],
};
