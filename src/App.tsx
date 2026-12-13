import { useEffect, useState } from 'react';
import { Check, Download, Menu, X } from 'lucide-react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import { PortfolioData, ProjectCaseStudy } from './types/portfolio';
import { DistrictId } from './city/cityTypes';
import { CityPortfolioViewport } from './components/CityPortfolioViewport';
import { CaseStudyModal } from './components/CaseStudyModal';
import { ResumeDossierModal } from './components/ResumeDossierModal';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { UniqueCityCursor } from './components/UniqueCityCursor';
import { DEFAULT_RESUME_FILENAME, getResumeDownloadHref } from './utils/downloadResume';

const STORAGE_KEY = 'nikhil_resume_portfolio_v7';

const NAV_DISTRICTS: { id: DistrictId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PortfolioData>;
        return {
          ...DEFAULT_PORTFOLIO,
          ...parsed,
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
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [downloadedHeaderPdf, setDownloadedHeaderPdf] = useState(false);

  const handleHeaderPdfClick = () => {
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
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-40 bg-[#0C0F17] border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => handleDistrictNav('home')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500"
          >
            {portfolio.name}
          </button>

          {/* Zone 2: concise single-line district links */}
          <nav
            aria-label="City Districts"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300"
          >
            {NAV_DISTRICTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleDistrictNav(item.id)}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={getResumeDownloadHref(portfolio.resumePdfUrl)}
              download={DEFAULT_RESUME_FILENAME}
              onClick={handleHeaderPdfClick}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
            >
              {downloadedHeaderPdf ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{downloadedHeaderPdf ? 'Downloaded PDF' : 'Download PDF'}</span>
            </a>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile city districts"
            className="md:hidden border-t border-zinc-800 bg-[#0C0F17] px-6 py-4 flex flex-col gap-3 text-sm font-medium text-zinc-200"
          >
            <button
              type="button"
              onClick={() => handleDistrictNav('home')}
              className="text-left py-1.5 hover:text-white"
            >
              Home
            </button>
            {NAV_DISTRICTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleDistrictNav(item.id)}
                className="text-left py-1.5 hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="no-print flex-1">
        <CityPortfolioViewport
          portfolio={portfolio}
          externalNavRequest={navRequest}
          onSelectProject={setSelectedProject}
          onOpenCustomize={() => setIsCustomizeOpen(true)}
          onOpenResume={() => setIsResumeOpen(true)}
        />
      </main>

      {/* Interactive Modals & Drawers */}
      <CaseStudyModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      <ResumeDossierModal
        isOpen={isResumeOpen}
        onClose={() => setIsResumeOpen(false)}
        data={portfolio}
      />
      <CustomizeDrawer
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
        data={portfolio}
        onSave={setPortfolio}
        onReset={handleResetPortfolio}
      />
    </div>
  );
}
