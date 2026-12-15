import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Github, X } from 'lucide-react';
import { ProjectCaseStudy } from '../types/portfolio';
import { ResilientImage } from './ResilientImage';

interface CaseStudyModalProps {
  project: ProjectCaseStudy | null;
  onClose: () => void;
}

type DossierTab = 'overview' | 'tradeoff';

export function CaseStudyModal({ project, onClose }: CaseStudyModalProps) {
  const [activeTab, setActiveTab] = useState<DossierTab>('overview');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveTab('overview');
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(project.liveUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 md:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xl my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-white shrink-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono tabular-nums truncate pr-4">
            <span>{project.year}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{project.stack.join(' / ')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 md:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
            <div className="md:col-span-7 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 aspect-[4/3]">
              <ResilientImage
                src={project.image}
                alt={`${project.title} — ${project.category} application showcase by Nikhil Deepak Jaware`}
                title={project.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-5 flex flex-col justify-between space-y-6">
              <div>
                <h2
                  id="case-study-title"
                  className="text-2xl md:text-3xl font-semibold tracking-tight text-zinc-950 text-balance"
                >
                  {project.title}
                </h2>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{project.summary}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-zinc-200">
                {project.benchmarks.map((item) => (
                  <div key={item.label}>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-950">
                      {item.value}
                    </div>
                    <div className="text-xs text-zinc-500 leading-snug mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-6">
            <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'overview'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Problem & Architecture
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tradeoff')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'tradeoff'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Key Engineering Trade-Off
              </button>
            </div>

            {activeTab === 'overview' ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-5 rounded-xl border border-zinc-200 bg-[#F8F8F9]">
                    <div className="text-xs font-mono text-zinc-500 mb-2">01. The Problem</div>
                    <p className="text-sm text-zinc-700 leading-relaxed">{project.problem}</p>
                  </div>
                  <div className="p-5 rounded-xl border border-zinc-200 bg-[#F8F8F9]">
                    <div className="text-xs font-mono text-zinc-500 mb-2">02. Architecture</div>
                    <p className="text-sm text-zinc-700 leading-relaxed">{project.architecture}</p>
                  </div>
                  <div className="p-5 rounded-xl border border-zinc-200 bg-[#F8F8F9]">
                    <div className="text-xs font-mono text-zinc-500 mb-2">
                      {project.highlights?.length
                        ? '03. Key Engineering Highlights'
                        : '03. Measured Outcome'}
                    </div>
                    {project.highlights?.length ? (
                      <ul className="space-y-1.5 text-sm text-zinc-700 leading-relaxed">
                        {project.highlights.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-zinc-700 leading-relaxed">{project.outcome}</p>
                    )}
                  </div>
                </div>

                {project.techRoles && project.techRoles.length > 0 && (
                  <div className="p-5 rounded-xl border border-zinc-200 bg-[#F8F8F9] space-y-3">
                    <div className="text-xs font-mono text-zinc-500">Technology Stack</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {project.techRoles.map((item) => (
                        <div key={item.name}>
                          <div className="text-sm font-semibold text-zinc-950">{item.name}</div>
                          <div className="text-xs text-zinc-500 mt-0.5">{item.role}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-zinc-200 bg-[#F8F8F9] space-y-4">
                <div>
                  <div className="text-xs font-mono text-[#2563EB] mb-1">Decision Made</div>
                  <h3 className="text-base font-semibold text-zinc-950">
                    {project.tradeOff.decision}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-zinc-200">
                  <div>
                    <div className="text-xs font-mono text-zinc-500 mb-1">Alternative Rejected</div>
                    <p className="text-sm font-medium text-zinc-800">
                      {project.tradeOff.alternativeRejected}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-mono text-zinc-500 mb-1">Engineering Rationale</div>
                    <p className="text-sm text-zinc-700 leading-relaxed">
                      {project.tradeOff.rationale}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-zinc-200 bg-[#FAFAFB] shrink-0">
          <div className="flex items-center gap-3">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Github className="w-3.5 h-3.5" />
              <span>View Source</span>
            </a>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#2563EB]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Copied' : 'Copy Demo URL'}</span>
            </button>
          </div>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Live Preview</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
