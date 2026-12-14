import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, FileText, Printer, X } from 'lucide-react';
import { PortfolioData } from '../types/portfolio';
import {
  DEFAULT_RESUME_FILENAME,
  DEFAULT_RESUME_PDF_URL,
  getResumeDownloadHref,
  handleResumeAnchorClick,
} from '../utils/downloadResume';

interface ResumeDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PortfolioData;
}

export function ResumeDossierModal({ isOpen, onClose, data }: ResumeDossierModalProps) {
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [activeView, setActiveView] = useState<'pdf' | 'ats'>('pdf');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pdfHref =
    data.resumePdfUrl && data.resumePdfUrl.includes('Resume__1__7630e259.pdf')
      ? data.resumePdfUrl
      : DEFAULT_RESUME_PDF_URL;

  const handleCopyMarkdown = () => {
    const md = [
      `# ${data.name}`,
      `**${data.role}** · ${data.gradYear} · ${data.location}`,
      [
        data.phone ? `Phone: ${data.phone}` : '',
        `Email: ${data.email}`,
        data.portfolioUrl ? `Portfolio: ${data.portfolioUrl}` : '',
        `GitHub: ${data.githubUrl}`,
        `LinkedIn: ${data.linkedinUrl}`,
      ]
        .filter(Boolean)
        .join(' | '),
      '',
      '## Professional Summary',
      data.bio,
      '',
      '## Technical Skills',
      ...data.capabilities.map((cap) => `- **${cap.label}**: ${cap.tooling.join(', ')}`),
      '',
      '## Internships & Experience',
      ...data.experience.map(
        (exp) =>
          `- **${exp.role}** — ${exp.company} (${exp.period}): ${exp.highlights.join(' ')}`
      ),
      '',
      '## Projects',
      ...data.projects.map(
        (p) =>
          `- **${p.title}** (${p.year}, ${p.stack.join(', ')}): ${p.summary} [Live/Source: ${p.liveUrl}]`
      ),
      '',
      '## Education',
      ...data.milestones.map((m) => `- **${m.title}** — ${m.institution} (${m.period}): ${m.detail}`),
      ...(data.certifications?.length
        ? ['', '## Certifications', ...data.certifications.map((c) => `- ${c}`)]
        : []),
      ...(data.achievements?.length
        ? ['', '## Achievements', ...data.achievements.map((a) => `- ${a}`)]
        : []),
    ].join('\n');

    navigator.clipboard?.writeText(md);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 md:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-zinc-200 bg-[#FAFAFB] shrink-0">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 border border-zinc-200 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveView('pdf')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'pdf'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Resume PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ats')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'ats'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              ATS Summary
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={getResumeDownloadHref(pdfHref)}
              download={DEFAULT_RESUME_FILENAME}
              onClick={(e) => handleResumeAnchorClick(e, pdfHref)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </a>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedMarkdown ? (
                <Check className="w-3.5 h-3.5 text-[#2563EB]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedMarkdown ? 'Copied Markdown' : 'Copy Markdown'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-950 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume view"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeView === 'pdf' && (
          <div className="no-print flex-1 bg-zinc-100 p-4 md:p-5 flex flex-col gap-3 overflow-hidden">
            <object
              data={`${pdfHref}#view=FitH`}
              type="application/pdf"
              aria-label="Nikhil Deepak Jaware Resume PDF"
              className="w-full h-[74vh] min-h-[520px] rounded-xl border border-zinc-200 bg-white"
            >
              <iframe
                src={`${pdfHref}#view=FitH`}
                title="Nikhil Deepak Jaware Resume PDF"
                className="w-full h-[74vh] min-h-[520px] rounded-xl border border-zinc-200 bg-white"
              />
            </object>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 px-1">
              <span>Showing uploaded resume PDF</span>
              <a
                href={getResumeDownloadHref(pdfHref)}
                download={DEFAULT_RESUME_FILENAME}
                onClick={(e) => handleResumeAnchorClick(e, pdfHref)}
                className="font-medium text-[#2563EB] hover:underline"
              >
                Download PDF
              </a>
            </div>
          </div>
        )}

        <div
          className={
            activeView === 'ats'
              ? 'overflow-y-auto p-8 md:p-10 space-y-6 text-zinc-900'
              : 'hidden print:block p-8 space-y-6 text-zinc-900'
          }
        >
          <div className="border-b border-zinc-200 pb-5">
            <h2 id="resume-modal-title" className="text-2xl font-bold tracking-tight text-zinc-950">
              {data.name}
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              {data.role} · {data.gradYear} · {data.location}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs font-mono text-zinc-600">
              {data.phone && (
                <>
                  <span>{data.phone}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <a href={`mailto:${data.email}`} className="hover:text-zinc-950 underline-offset-2 hover:underline">
                {data.email}
              </a>
              {data.portfolioUrl && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={data.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-zinc-950 underline-offset-2 hover:underline"
                  >
                    {data.portfolioUrl.replace(/^https?:\/\//, '')}
                  </a>
                </>
              )}
              <span aria-hidden="true">·</span>
              <a
                href={data.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-zinc-950 underline-offset-2 hover:underline"
              >
                {data.githubUrl.replace(/^https?:\/\//, '')}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={data.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-zinc-950 underline-offset-2 hover:underline"
              >
                {data.linkedinUrl.replace(/^https?:\/\//, '')}
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono text-zinc-500 mb-2">Professional Summary</h3>
            <p className="text-sm text-zinc-700 leading-relaxed">{data.bio}</p>
          </div>

          <div>
            <h3 className="text-xs font-mono text-zinc-500 mb-3">Technical Skills</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.capabilities.map((cap) => (
                <div key={cap.id} className="text-xs">
                  <div className="font-semibold text-zinc-900 mb-1">{cap.label}</div>
                  <div className="text-zinc-600 leading-relaxed">{cap.tooling.join(', ')}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono text-zinc-500 mb-3">Internships &amp; Experience</h3>
            <div className="space-y-3">
              {data.experience.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="text-sm font-semibold text-zinc-950">
                      {exp.role} · {exp.company}
                    </div>
                    <div className="text-xs font-mono text-zinc-500 whitespace-nowrap shrink-0">
                      {exp.period}
                    </div>
                  </div>
                  <ul className="space-y-0.5 text-xs text-zinc-600 leading-relaxed">
                    {exp.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono text-zinc-500 mb-3">Projects</h3>
            <div className="space-y-4">
              {data.projects.map((project) => (
                <div key={project.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-950">{project.title}</span>
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="no-print inline-flex items-center gap-0.5 text-[11px] font-mono text-[#2563EB] hover:underline"
                        >
                          <span>Demo</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="text-xs font-mono text-zinc-500 whitespace-nowrap shrink-0">
                      {project.year} · {project.stack.slice(0, 3).join(', ')}
                    </div>
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed">
                    {project.summary} ({project.stack.join(', ')})
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono text-zinc-500 mb-3">Education</h3>
            <div className="space-y-3">
              {data.milestones.map((item) => (
                <div key={item.title} className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="text-sm font-semibold text-zinc-950">{item.title}</div>
                    <div className="text-xs font-mono text-zinc-500 whitespace-nowrap shrink-0">
                      {item.period}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-zinc-600">{item.institution}</div>
                  <p className="text-xs text-zinc-600 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {(data.certifications?.length || data.achievements?.length) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-zinc-200">
              {data.certifications && data.certifications.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono text-zinc-500 mb-2">Certifications</h3>
                  <ul className="space-y-1 text-xs text-zinc-700">
                    {data.certifications.map((cert) => (
                      <li key={cert}>• {cert}</li>
                    ))}
                  </ul>
                </div>
              )}
              {data.achievements && data.achievements.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono text-zinc-500 mb-2">Achievements</h3>
                  <ul className="space-y-1 text-xs text-zinc-700">
                    {data.achievements.map((ach) => (
                      <li key={ach}>• {ach}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
