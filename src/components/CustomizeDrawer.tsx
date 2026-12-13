import { useEffect, useState } from 'react';
import { Download, RotateCcw, Save, X } from 'lucide-react';
import { PortfolioData } from '../types/portfolio';

interface CustomizeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  data: PortfolioData;
  onSave: (updated: PortfolioData) => void;
  onReset: () => void;
}

export function CustomizeDrawer({
  isOpen,
  onClose,
  data,
  onSave,
  onReset,
}: CustomizeDrawerProps) {
  const [draft, setDraft] = useState<PortfolioData>(data);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(data);
  }, [data, isOpen]);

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

  const handleProjectFieldChange = (
    index: number,
    field: 'title' | 'subtitle' | 'summary' | 'year',
    value: string
  ) => {
    const nextProjects = draft.projects.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    setDraft({ ...draft, projects: nextProjects });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 600);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${draft.name.toLowerCase().replace(/\s+/g, '-')}-portfolio.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full border-l border-zinc-200 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 shrink-0">
          <div>
            <h2 id="customize-drawer-title" className="text-base font-semibold text-zinc-950">
              Personalize Your Portfolio
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Changes save automatically in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-4">
            <div className="text-xs font-mono text-zinc-500">01. Identity & Hero</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">Full Name</span>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">Target Role</span>
                <input
                  type="text"
                  required
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">Graduation Batch</span>
                <input
                  type="text"
                  value={draft.gradYear}
                  onChange={(e) => setDraft({ ...draft, gradYear: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">Location</span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-zinc-700">Hero Headline</span>
              <input
                type="text"
                required
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-zinc-700">Short Bio</span>
              <textarea
                rows={3}
                value={draft.bio}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
              />
            </label>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-200">
            <div className="text-xs font-mono text-zinc-500">02. Contact & Social Links</div>
            <label className="block">
              <span className="text-xs font-medium text-zinc-700">Email Address</span>
              <input
                type="email"
                required
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">GitHub URL</span>
                <input
                  type="url"
                  value={draft.githubUrl}
                  onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">LinkedIn URL</span>
                <input
                  type="url"
                  value={draft.linkedinUrl}
                  onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:outline-2 focus:outline-[#2563EB]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-200">
            <div className="text-xs font-mono text-zinc-500">03. Featured Projects</div>
            <div className="space-y-4">
              {draft.projects.map((project, idx) => (
                <div key={project.id} className="p-4 rounded-xl border border-zinc-200 bg-[#F8F8F9] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-zinc-500">Project 0{idx + 1}</span>
                    <input
                      type="text"
                      value={project.year}
                      onChange={(e) => handleProjectFieldChange(idx, 'year', e.target.value)}
                      className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs font-mono text-zinc-900"
                      aria-label={`Project ${idx + 1} year`}
                    />
                  </div>
                  <input
                    type="text"
                    value={project.title}
                    onChange={(e) => handleProjectFieldChange(idx, 'title', e.target.value)}
                    placeholder="Project title"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-950"
                  />
                  <input
                    type="text"
                    value={project.subtitle}
                    onChange={(e) => handleProjectFieldChange(idx, 'subtitle', e.target.value)}
                    placeholder="One-line outcome subtitle"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-700"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savedNotice ? 'Saved' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
