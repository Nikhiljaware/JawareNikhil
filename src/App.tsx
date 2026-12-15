import { Suspense, lazy, useEffect, useState } from 'react';
import { Check, Download, Menu, X } from 'lucide-react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import { PortfolioData, ProjectCaseStudy } from './types/portfolio';
import { DISTRICTS, DistrictId } from './city/cityTypes';
import { CityPortfolioViewport } from './components/CityPortfolioViewport';
import { UniqueCityCursor } from './components/UniqueCityCursor';

const CaseStudyModal = lazy(() =>
  import('./components/CaseStudyModal').then((m) => ({ default: m.CaseStudyModal }))
);
const ResumeDossierModal = lazy(() =>
  import('./components/ResumeDossierModal').then((m) => ({ default: m.ResumeDossierModal }))
);
const CustomizeDrawer = lazy(() =>
  import('./components/CustomizeDrawer').then((m) => ({ default: m.CustomizeDrawer }))
);
import {
  DEFAULT_RESUME_FILENAME,
  getResumeDownloadHref,
  handleResumeAnchorClick,
} from './utils/downloadResume';

const STORAGE_KEY = 'nikhil_resume_portfolio_v7';

const NAV_DISTRICTS: { id: DistrictId; label: string; order: string; accent: string }[] = (
  [
    { id: 'about', label: 'About' },
    { id: 'education', label: 'Education' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills' },
    { id: 'contact', label: 'Contact' },
  ] as const
).map((item) => {
  const meta = DISTRICTS.find((d) => d.id === item.id);
  return {
    id: item.id,
    label: item.label,
    order: `0${meta?.order ?? 1}`,
    accent: meta?.accentCss ?? '#38BDF8',
  };
});

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PortfolioData>;
        return {
          ...DEFAULT_PORTFOLIO,
          ...parsed,
          resumePdfUrl: DEFAULT_PORTFOLIO.resumePdfUrl,
          experience:
            Array.isArray(parsed.experience) && parsed.experience.length > 0
              ? parsed.experience
              : DEFAULT_PORTFOLIO.experience,
        };
      }
    } catch {
      // Fall back to default portfolio data if localStorage is unavailable
    }
    return DEFAULT_PORTFOLIO;
  });

  const [navRequest, setNavRequest] = useState<{ id: DistrictId; seq: number } | null>(null);
  const [activeDistrictId, setActiveDistrictId] = useState<DistrictId>('home');
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [downloadedHeaderPdf, setDownloadedHeaderPdf] = useState(false);
  const [isCinematicFullscreen, setIsCinematicFullscreen] = useState(true);

  const handleHeaderPdfClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleResumeAnchorClick(e, portfolio.resumePdfUrl);
    setDownloadedHeaderPdf(true);
    window.setTimeout(() => setDownloadedHeaderPdf(false), 1800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio));
    } catch {
      // Ignore storage quota errors
    }
  }, [portfolio]);

  const handleDistrictNav = (id: DistrictId) => {
    setActiveDistrictId(id);
    setNavRequest((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
    setIsMobileMenuOpen(false);
  };

  const handleResetPortfolio = () => {
    setPortfolio(DEFAULT_PORTFOLIO);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0F17] text-white flex flex-col">
      <UniqueCityCursor />
      {/* Coastal Highway Overpass Navbar: shown once inside the city (hidden during full-screen intro/outro cinema) */}
      {!isCinematicFullscreen && (
        <header className="no-print sticky top-0 z-40 bg-gradient-to-b from-[#131826] via-[#0D111C] to-[#0A0D16] border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 lg:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Architectural City Skyline Crest + Single-line Wordmark */}
          <button
            type="button"
            onClick={() => handleDistrictNav('home')}
            className="group relative h-16 inline-flex items-center gap-3 text-base lg:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <svg
              width="26"
              height="24"
              viewBox="0 0 26 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M2 18H24"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M4 21.5H22"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeDasharray="3.5 2.5"
                strokeLinecap="round"
              />
              <rect x="4" y="8" width="4.5" height="10" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
              <rect x="10.5" y="3" width="5.5" height="15" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.3" />
              <rect x="18" y="6.5" width="4.5" height="11.5" fill="#1E293B" stroke="#FF5E7E" strokeWidth="1.2" />
              <path d="M13.25 1V3" stroke="#F59E0B" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span className="transition-colors group-hover:text-amber-300">
              {portfolio.name}
            </span>
            <span
              aria-hidden="true"
              className={`absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#FF5E7E] transition-transform duration-200 origin-left ${
                activeDistrictId === 'home' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </button>

          {/* Zone 2: Avenue Route Links with District Road-Lane Underlines */}
          <nav
            aria-label="City Districts"
            className="hidden md:flex items-center gap-4 lg:gap-6 text-[13px] font-medium"
          >
            {NAV_DISTRICTS.map((item) => {
              const isActive = activeDistrictId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleDistrictNav(item.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group relative h-16 px-1 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    isActive ? 'text-white' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <span
                    className={`hidden lg:inline font-mono text-[10px] tracking-wider transition-colors ${
                      isActive ? 'text-amber-400' : 'text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  >
                    {item.order}
                  </span>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2.5px] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                    style={{ backgroundColor: item.accent }}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Illuminated City Sign Download CTA + Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={getResumeDownloadHref(portfolio.resumePdfUrl)}
              download={DEFAULT_RESUME_FILENAME}
              onClick={handleHeaderPdfClick}
              className={`group min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide rounded-md border transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${
                downloadedHeaderPdf
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                  : 'bg-[#171C2B] border-rose-500/70 text-white hover:bg-rose-600 hover:border-rose-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_18px_rgba(244,63,94,0.22)]'
              }`}
            >
              {downloadedHeaderPdf ? (
                <Check className="w-3.5 h-3.5 text-white" />
              ) : (
                <Download className="w-3.5 h-3.5 text-rose-400 group-hover:text-white transition-colors" />
              )}
              <span>{downloadedHeaderPdf ? 'Downloaded PDF' : 'Download PDF'}</span>
            </a>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-700 bg-[#151A26] text-zinc-200 hover:border-amber-400/70 hover:text-white transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Roadway Curb Accent: dashed amber center-stripe + sunset-to-ocean horizon hairline */}
        <div className="h-[2px] w-full city-highway-stripe opacity-60" aria-hidden="true" />
        <div
          className="h-[2px] w-full bg-gradient-to-r from-[#FF5E7E] via-[#F59E0B] to-[#38BDF8]"
          aria-hidden="true"
        />

        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile city districts"
            className="md:hidden border-t border-zinc-800 bg-[#0B0E17] px-5 py-3 flex flex-col divide-y divide-zinc-800/70 text-sm font-medium text-zinc-200"
          >
            <button
              type="button"
              onClick={() => handleDistrictNav('home')}
              className={`min-h-[44px] flex items-center gap-3 px-2 text-left border-l-2 transition-colors ${
                activeDistrictId === 'home'
                  ? 'border-[#FF5E7E] text-white'
                  : 'border-transparent text-zinc-300 hover:text-white'
              }`}
            >
              <span className="font-mono text-[11px] text-amber-400">01</span>
              <span>Home</span>
            </button>
            {NAV_DISTRICTS.map((item) => {
              const isActive = activeDistrictId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleDistrictNav(item.id)}
                  className={`min-h-[44px] flex items-center gap-3 px-2 text-left border-l-2 transition-colors ${
                    isActive ? 'text-white' : 'border-transparent text-zinc-300 hover:text-white'
                  }`}
                  style={isActive ? { borderLeftColor: item.accent } : undefined}
                >
                  <span className="font-mono text-[11px] text-zinc-500">{item.order}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
        </header>
      )}

      <main className="no-print flex-1">
        <CityPortfolioViewport
          portfolio={portfolio}
          externalNavRequest={navRequest}
          onSelectProject={setSelectedProject}
          onOpenCustomize={() => setIsCustomizeOpen(true)}
          onOpenResume={() => setIsResumeOpen(true)}
          onActiveDistrictChange={setActiveDistrictId}
          onCinematicModeChange={setIsCinematicFullscreen}
        />

        {/* Crawlable, Screen-Reader Accessible Semantic Portfolio Content (visually hidden to preserve 3D city UI) */}
        <article
          className="sr-only"
          aria-label="Nikhil Deepak Jaware — Full Stack Java Developer Portfolio Details"
        >
          <section id="seo-about">
            <h2>About {portfolio.name} — {portfolio.role}</h2>
            {(portfolio.aboutParagraphs ?? [portfolio.bio]).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>Location: {portfolio.location}</p>
          </section>

          <section id="seo-skills">
            <h2>Technical Skills &amp; Core Stack</h2>
            {portfolio.capabilities.map((cap) => (
              <div key={cap.id}>
                <h3>{cap.label}</h3>
                <p>{cap.description}</p>
                <p>{cap.tooling.join(', ')}</p>
              </div>
            ))}
          </section>

          <section id="seo-experience">
            <h2>Internship &amp; Software Engineering Experience</h2>
            {portfolio.experience.map((exp) => (
              <div key={exp.id}>
                <h3>
                  {exp.role} at {exp.company} ({exp.period})
                </h3>
                <p>{exp.summary}</p>
                <ul>
                  {exp.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section id="seo-projects">
            <h2>Featured Software Engineering Projects</h2>
            {portfolio.projects.map((project) => (
              <div key={project.id}>
                <h3>
                  {project.title} ({project.year}) — {project.category}
                </h3>
                <p>{project.summary}</p>
                <p>Technologies: {project.stack.join(', ')}</p>
                <p>
                  <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                    {project.title} Source Code
                  </a>{' '}
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                    {project.title} Live Link
                  </a>
                </p>
              </div>
            ))}
          </section>

          <section id="seo-education">
            <h2>Education, Certifications &amp; Hackathon Achievements</h2>
            {portfolio.milestones.map((item) => (
              <div key={item.title}>
                <h3>
                  {item.title} — {item.institution} ({item.period})
                </h3>
                <p>{item.detail}</p>
              </div>
            ))}
            {portfolio.certifications && (
              <ul>
                {portfolio.certifications.map((cert) => (
                  <li key={cert}>{cert}</li>
                ))}
              </ul>
            )}
            {portfolio.achievements && (
              <ul>
                {portfolio.achievements.map((ach) => (
                  <li key={ach}>{ach}</li>
                ))}
              </ul>
            )}
          </section>

          <section id="seo-contact">
            <h2>Contact {portfolio.name}</h2>
            <p>{portfolio.availability}</p>
            <p>
              <a href={`mailto:${portfolio.email}`}>{portfolio.email}</a>{' '}
              <a href={portfolio.githubUrl} target="_blank" rel="noopener noreferrer">
                GitHub Profile
              </a>{' '}
              <a href={portfolio.linkedinUrl} target="_blank" rel="noopener noreferrer">
                LinkedIn Profile
              </a>{' '}
              {portfolio.portfolioUrl && (
                <a href={portfolio.portfolioUrl} target="_blank" rel="noopener noreferrer">
                  Official Website
                </a>
              )}
            </p>
          </section>
        </article>
      </main>

      {/* Lazy-Loaded Interactive Modals & Drawers */}
      <Suspense fallback={null}>
        {selectedProject && (
          <CaseStudyModal project={selectedProject} onClose={() => setSelectedProject(null)} />
        )}
        {isResumeOpen && (
          <ResumeDossierModal
            isOpen={isResumeOpen}
            onClose={() => setIsResumeOpen(false)}
            data={portfolio}
          />
        )}
        {isCustomizeOpen && (
          <CustomizeDrawer
            isOpen={isCustomizeOpen}
            onClose={() => setIsCustomizeOpen(false)}
            data={portfolio}
            onSave={setPortfolio}
            onReset={handleResetPortfolio}
          />
        )}
      </Suspense>
    </div>
  );
}
