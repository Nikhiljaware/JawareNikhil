export type ProjectCategory =
  | 'Full-Stack'
  | 'Full-Stack / AI-Powered'
  | 'UI Systems'
  | 'Tooling';

export interface MetricItem {
  value: string;
  label: string;
  context: string;
}

export interface ProjectTradeOff {
  decision: string;
  alternativeRejected: string;
  rationale: string;
}

export interface ProjectCaseStudy {
  id: string;
  title: string;
  subtitle: string;
  year: string;
  category: ProjectCategory;
  stack: string[];
  image: string;
  featured?: boolean;
  summary: string;
  problem: string;
  architecture: string;
  outcome: string;
  highlights?: string[];
  techRoles?: { name: string; role: string }[];
  benchmarks: { label: string; value: string }[];
  tradeOff: ProjectTradeOff;
  repoUrl: string;
  liveUrl: string;
}

export interface CapabilityTrack {
  id: string;
  label: string;
  headline: string;
  description: string;
  deliverables: string[];
  tooling: string[];
  proofSnippetTitle: string;
  proofSnippet: string;
  proofMetricLabel: string;
  proofMetricValue: string;
}

export interface EngineeringNote {
  id: string;
  title: string;
  date: string;
  readTime: string;
  topic: string;
  excerpt: string;
  body: string[];
  takeaway: string;
}

export interface EducationMilestone {
  period: string;
  title: string;
  institution: string;
  detail: string;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  location: string;
  summary: string;
  highlights: string[];
  stack: string[];
}

export interface PortfolioData {
  name: string;
  role: string;
  gradYear: string;
  location: string;
  phone?: string;
  headline: string;
  bio: string;
  homeParagraphs?: string[];
  aboutParagraphs?: string[];
  educationSummary?: string;
  heroImage: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl?: string;
  resumePdfUrl?: string;
  availability: string;
  metrics: MetricItem[];
  capabilities: CapabilityTrack[];
  projects: ProjectCaseStudy[];
  notes: EngineeringNote[];
  milestones: EducationMilestone[];
  experience: ExperienceItem[];
  certifications?: string[];
  achievements?: string[];
}
