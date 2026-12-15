import { useState } from 'react';
import { AnimatePresence, motion, type TargetAndTransition, type Transition } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Download,
  FileText,
  Github,
  Globe,
  Linkedin,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { DISTRICTS, DistrictId } from '../city/cityTypes';
import { PortfolioData, ProjectCaseStudy } from '../types/portfolio';
import { ResilientImage } from './ResilientImage';
import {
  DEFAULT_RESUME_FILENAME,
  getResumeDownloadHref,
  handleResumeAnchorClick,
} from '../utils/downloadResume';

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xgvzlklv';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface DistrictPanelModalProps {
  districtId: DistrictId | null;
  portfolio: PortfolioData;
  onClose: () => void;
  onDriveNext: () => void;
  onSelectProject: (project: ProjectCaseStudy) => void;
  onOpenResume: () => void;
}

interface UniqueBoxAnimation {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  transition: Transition;
  origin: string;
  effectStyle: 'shimmer' | 'flip' | 'cascade' | 'speedlines' | 'brackets' | 'scanbeam' | 'ripple';
  itemInitial: TargetAndTransition;
  itemAnimate: TargetAndTransition;
}

const SECTION_BOX_ANIMATIONS: Record<DistrictId, UniqueBoxAnimation> = {
  // 01. Home: 3D Sunset Cube Unfold + Golden Horizon Shimmer
  home: {
    initial: { opacity: 0, y: 120, scale: 0.78, rotateX: 52 },
    animate: { opacity: 1, y: [120, -8, 0], scale: [0.78, 1.03, 1], rotateX: [52, -5, 0] },
    exit: { opacity: 0, y: 60, rotateX: 28, scale: 0.88 },
    transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
    origin: 'center bottom',
    effectStyle: 'shimmer',
    itemInitial: { opacity: 0, scale: 0.68, y: 22 },
    itemAnimate: { opacity: 1, scale: 1, y: 0 },
  },
  // 02. About Me: Dramatic 3D Studio Clapper Spin-Flip around right hinge
  about: {
    initial: { opacity: 0, rotateY: -92, x: 90, scale: 0.76 },
    animate: { opacity: 1, rotateY: [-92, 10, 0], x: [90, -8, 0], scale: [0.76, 1.02, 1] },
    exit: { opacity: 0, rotateY: 65, x: 60, scale: 0.85 },
    transition: { duration: 0.76, ease: [0.22, 1, 0.36, 1] },
    origin: 'right center',
    effectStyle: 'flip',
    itemInitial: { opacity: 0, x: -32 },
    itemAnimate: { opacity: 1, x: 0 },
  },
  // 03. Education: Origami Top-Drop Accordion Unfold
  education: {
    initial: { opacity: 0, y: -110, rotateX: -48, scaleY: 0.56 },
    animate: { opacity: 1, y: [-110, 10, 0], rotateX: [-48, 7, 0], scaleY: [0.56, 1.04, 1] },
    exit: { opacity: 0, y: -60, scaleY: 0.72 },
    transition: { duration: 0.74, ease: [0.18, 1, 0.32, 1] },
    origin: 'center top',
    effectStyle: 'cascade',
    itemInitial: { opacity: 0, y: -26, rotateX: -32 },
    itemAnimate: { opacity: 1, y: 0, rotateX: 0 },
  },
  // 04. Experience: Elastic Drift-Slide with Horizontal Speed Streaks
  experience: {
    initial: { opacity: 0, x: 240, skewX: -16, scale: 0.9 },
    animate: { opacity: 1, x: [240, -16, 0], skewX: [-16, 4, 0], scale: [0.9, 1.02, 1] },
    exit: { opacity: 0, x: 180, skewX: 10 },
    transition: { duration: 0.68, ease: [0.16, 1, 0.3, 1] },
    origin: 'right center',
    effectStyle: 'speedlines',
    itemInitial: { opacity: 0, x: 56, skewX: -6 },
    itemAnimate: { opacity: 1, x: 0, skewX: 0 },
  },
  // 05. Projects: Isometric Blueprint Burst & Corner-Bracket Lock-On
  projects: {
    initial: { opacity: 0, scale: 0.36, rotateZ: -12, rotateY: 34 },
    animate: {
      opacity: 1,
      scale: [0.36, 1.06, 1],
      rotateZ: [-12, 2.5, 0],
      rotateY: [34, -4, 0],
    },
    exit: { opacity: 0, scale: 0.55, rotateZ: 8 },
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
    origin: 'center center',
    effectStyle: 'brackets',
    itemInitial: { opacity: 0, scale: 0.8, rotateX: -24, y: 18 },
    itemAnimate: { opacity: 1, scale: 1, rotateX: 0, y: 0 },
  },
  // 06. Skills: Cybernetic Laser-Line Shutter & Calibration Scanbeam
  skills: {
    initial: {
      opacity: 0,
      clipPath: 'inset(49% 0% 49% 0% round 16px)',
      scale: 0.94,
    },
    animate: {
      opacity: 1,
      clipPath: [
        'inset(49% 0% 49% 0% round 16px)',
        'inset(47% 0% 47% 0% round 16px)',
        'inset(0% 0% 0% 0% round 16px)',
      ],
      x: [0, -6, 6, -3, 0],
      scale: [0.94, 1.01, 1],
    },
    exit: { opacity: 0, clipPath: 'inset(49% 0% 49% 0% round 16px)' },
    transition: { duration: 0.74, ease: [0.16, 1, 0.3, 1] },
    origin: 'center center',
    effectStyle: 'scanbeam',
    itemInitial: { opacity: 0, y: 16, scale: 0.92 },
    itemAnimate: { opacity: 1, y: 0, scale: 1 },
  },
  // 07. Contact Me: Coastal Beacon Launch + Elastic Bounce & Ripple Wave
  contact: {
    initial: { opacity: 0, x: 96, y: 110, scale: 0.54, rotateZ: 7 },
    animate: {
      opacity: 1,
      x: [96, -8, 0],
      y: [110, -12, 0],
      scale: [0.54, 1.05, 0.98, 1],
      rotateZ: [7, -2, 0],
    },
    exit: { opacity: 0, y: 70, scale: 0.75 },
    transition: { duration: 0.76, ease: [0.18, 1, 0.3, 1] },
    origin: 'bottom right',
    effectStyle: 'ripple',
    itemInitial: { opacity: 0, y: 24, scale: 0.86 },
    itemAnimate: { opacity: 1, y: 0, scale: 1 },
  },
};

export function DistrictPanelModal({
  districtId,
  portfolio,
  onClose,
  onDriveNext,
  onSelectProject,
  onOpenResume,
}: DistrictPanelModalProps) {
  const [activeSkillId, setActiveSkillId] = useState(
    portfolio.capabilities[0]?.id ?? 'languages'
  );
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [downloadedPdf, setDownloadedPdf] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderSubject, setSenderSubject] = useState('');
  const [senderBody, setSenderBody] = useState('');
  const [gotcha, setGotcha] = useState('');
  const [replayNonce, setReplayNonce] = useState(0);

  const meta = districtId
    ? DISTRICTS.find((d) => d.id === districtId) ?? DISTRICTS[0]
    : DISTRICTS[0];
  const anim = SECTION_BOX_ANIMATIONS[meta.id];
  const activeSkill =
    portfolio.capabilities.find((c) => c.id === activeSkillId) ?? portfolio.capabilities[0];

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(portfolio.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handlePdfClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleResumeAnchorClick(e, portfolio.resumePdfUrl);
    setDownloadedPdf(true);
    window.setTimeout(() => setDownloadedPdf(false), 1800);
  };

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = senderName.trim();
    const trimmedEmail = senderEmail.trim();
    const trimmedSubject = senderSubject.trim();
    const trimmedBody = senderBody.trim();

    if (trimmedName.length < 2) {
      setSubmitError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (trimmedSubject.length < 2) {
      setSubmitError('Please enter a subject for your message.');
      return;
    }
    if (trimmedBody.length < 5) {
      setSubmitError('Please enter a message (at least 5 characters).');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', trimmedName);
      formData.append('email', trimmedEmail);
      formData.append('subject', trimmedSubject);
      formData.append('message', trimmedBody);
      formData.append('_gotcha', gotcha);

      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      const result = (await response.json().catch(() => null)) as {
        error?: string;
        errors?: Array<{ field?: string; message?: string }>;
      } | null;

      if (!response.ok) {
        const apiError =
          result?.errors?.map((err) => err.message).filter(Boolean).join(', ') ||
          result?.error ||
          `Submission failed (${response.status}). Please try again or email ${portfolio.email} directly.`;
        setSubmitError(apiError);
        return;
      }

      setMsgSent(true);
      setSenderName('');
      setSenderEmail('');
      setSenderSubject('');
      setSenderBody('');
      setGotcha('');
    } catch {
      setSubmitError(
        `Network error while sending message. Please check your connection and try again, or email ${portfolio.email}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed top-20 right-5 z-30 pointer-events-none"
      style={{ perspective: '1000px' }}
    >
      <AnimatePresence mode="wait">
        {districtId && (
          <motion.aside
            key={`${districtId}-${replayNonce}`}
            aria-label={`${meta.label} district panel`}
            initial={anim.initial}
            animate={anim.animate}
            exit={anim.exit}
            transition={anim.transition}
            style={{ transformOrigin: anim.origin }}
            className="pointer-events-auto relative w-[min(440px,calc(100vw-2.5rem))] max-h-[calc(100vh-12rem)] bg-[#0D1018]/95 border border-zinc-700/80 text-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Unique Per-Section Signature Entry FX Overlay (one-shot on arrival) */}
            {anim.effectStyle === 'shimmer' && (
              <motion.div
                initial={{ x: '-120%', opacity: 0.7 }}
                animate={{ x: '220%', opacity: 0 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 z-20"
                style={{
                  background: `linear-gradient(90deg, transparent, ${meta.accentCss}38, transparent)`,
                }}
              />
            )}

            {anim.effectStyle === 'speedlines' && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
                {[18, 42, 68].map((topPct, idx) => (
                  <motion.div
                    key={topPct}
                    initial={{ x: '110%', opacity: 0.9 }}
                    animate={{ x: '-130%', opacity: 0 }}
                    transition={{ duration: 0.55, delay: idx * 0.08, ease: 'easeOut' }}
                    className="absolute h-0.5 w-36 rounded-full"
                    style={{ top: `${topPct}%`, backgroundColor: meta.accentCss }}
                  />
                ))}
              </div>
            )}

            {anim.effectStyle === 'scanbeam' && (
              <motion.div
                initial={{ top: '0%', opacity: 0.95 }}
                animate={{ top: '100%', opacity: 0 }}
                transition={{ duration: 0.8, delay: 0.15, ease: 'easeInOut' }}
                className="pointer-events-none absolute left-0 right-0 h-1 z-20 shadow-lg"
                style={{
                  backgroundColor: meta.accentCss,
                  boxShadow: `0 0 18px ${meta.accentCss}`,
                }}
              />
            )}

            {anim.effectStyle === 'brackets' && (
              <motion.div
                initial={{ scale: 1.18, opacity: 0.95 }}
                animate={{ scale: 1, opacity: 0 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-2 rounded-xl border-2 z-20"
                style={{ borderColor: meta.accentCss }}
              />
            )}

            {anim.effectStyle === 'ripple' && (
              <motion.div
                initial={{ scale: 0.25, opacity: 0.85 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                className="pointer-events-none absolute bottom-10 right-10 w-36 h-36 rounded-full border-2 z-20"
                style={{ borderColor: meta.accentCss }}
              />
            )}

            {/* Top Glowing Accent Bar Sweep */}
            <div className="relative h-1 w-full bg-zinc-900 overflow-hidden shrink-0">
              <motion.div
                key={`bar-${districtId}-${replayNonce}`}
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full"
                style={{ backgroundColor: meta.accentCss }}
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.14, duration: 0.32 }}
              >
                <div className="text-[11px] font-mono" style={{ color: meta.accentCss }}>
                  0{meta.order}. {meta.landmarkName}
                </div>
                <h2 className="text-lg font-bold tracking-tight text-white">{meta.label}</h2>
              </motion.div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReplayNonce((n) => n + 1)}
                  aria-label="Replay section box animation"
                  title="Replay section animation"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Minimize district panel"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Content with per-section unique card stagger */}
            <div className="overflow-y-auto p-5 space-y-5 text-sm">
              {districtId === 'home' && (
                <div className="space-y-4">
                  <motion.h3
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.16, duration: 0.34 }}
                    className="text-sm font-bold tracking-wide text-white"
                  >
                    {portfolio.headline}
                  </motion.h3>
                  <motion.div
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.24, duration: 0.34 }}
                    className="space-y-2.5 text-xs text-zinc-300 leading-relaxed"
                  >
                    {(portfolio.homeParagraphs ?? [portfolio.bio]).map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </motion.div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {portfolio.metrics.map((m, idx) => (
                      <motion.div
                        key={m.label}
                        initial={anim.itemInitial}
                        animate={anim.itemAnimate}
                        transition={{
                          type: 'spring',
                          stiffness: 280,
                          damping: 18,
                          delay: 0.28 + idx * 0.08,
                        }}
                        className="p-3 rounded-xl bg-zinc-900 border border-zinc-800"
                      >
                        <div className="text-lg font-bold font-mono tabular-nums text-white">
                          {m.value}
                        </div>
                        <div className="text-[11px] text-zinc-400">{m.label}</div>
                      </motion.div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={getResumeDownloadHref(portfolio.resumePdfUrl)}
                      download={DEFAULT_RESUME_FILENAME}
                      onClick={handlePdfClick}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-zinc-950 rounded-lg hover:bg-zinc-200 whitespace-nowrap shrink-0"
                    >
                      {downloadedPdf ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{downloadedPdf ? 'Resume Downloaded!' : 'Download Resume PDF'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={onOpenResume}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-900 border border-zinc-700 text-zinc-100 rounded-lg hover:border-zinc-500 whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Resume</span>
                    </button>
                  </div>
                </div>
              )}

              {districtId === 'about' && (
                <div className="space-y-4">
                  <motion.div
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.18, duration: 0.38 }}
                    className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3"
                  >
                    {(portfolio.aboutParagraphs ?? [portfolio.bio]).map((paragraph) => (
                      <p key={paragraph} className="text-xs text-zinc-200 leading-relaxed">
                        {paragraph}
                      </p>
                    ))}
                    <div className="pt-2 border-t border-zinc-800 space-y-1.5 text-xs text-zinc-300">
                      <p>
                        <strong className="text-white">Education:</strong>{' '}
                        {portfolio.educationSummary ?? portfolio.gradYear}
                      </p>
                      <p>
                        <strong className="text-white">Location:</strong> {portfolio.location}
                      </p>
                    </div>
                  </motion.div>

                  {portfolio.achievements && portfolio.achievements.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-mono text-sky-400">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Hackathon Achievements</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-zinc-200">
                        {portfolio.achievements.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {portfolio.certifications && portfolio.certifications.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-mono text-sky-400">
                        <Award className="w-3.5 h-3.5" />
                        <span>Certifications</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {portfolio.certifications.map((cert) => (
                          <li key={cert}>• {cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {districtId === 'education' && (
                <div className="space-y-3" style={{ perspective: '700px' }}>
                  {portfolio.milestones.map((item, idx) => (
                    <motion.div
                      key={item.title}
                      initial={anim.itemInitial}
                      animate={anim.itemAnimate}
                      transition={{
                        type: 'spring',
                        stiffness: 240,
                        damping: 20,
                        delay: 0.16 + idx * 0.11,
                      }}
                      className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1"
                    >
                      <div className="text-[11px] font-mono text-amber-400 tabular-nums">
                        {item.period}
                      </div>
                      <h3 className="font-semibold text-white">{item.title}</h3>
                      <div className="text-xs text-zinc-400">{item.institution}</div>
                      <p className="text-xs text-zinc-300 leading-relaxed pt-1">{item.detail}</p>
                    </motion.div>
                  ))}

                  {portfolio.certifications && portfolio.certifications.length > 0 && (
                    <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                      <h3 className="flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
                        <Award className="w-3.5 h-3.5" />
                        <span>Technical Certifications</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {portfolio.certifications.map((cert) => (
                          <li key={cert}>• {cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {portfolio.achievements && portfolio.achievements.length > 0 && (
                    <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                      <h3 className="flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Hackathon Honors</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {portfolio.achievements.map((ach) => (
                          <li key={ach}>• {ach}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {districtId === 'experience' && (
                <div className="space-y-3.5">
                  {portfolio.experience.map((exp, idx) => (
                    <motion.div
                      key={exp.id}
                      initial={anim.itemInitial}
                      animate={anim.itemAnimate}
                      transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 22,
                        delay: 0.14 + idx * 0.11,
                      }}
                      className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2.5"
                    >
                      <div>
                        <h3 className="font-semibold text-white">{exp.role}</h3>
                        <div className="text-xs text-cyan-400 font-mono">
                          {exp.company} · {exp.period}
                        </div>
                      </div>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {exp.highlights.map((h) => (
                          <li key={h} className="leading-relaxed">
                            - {h}
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-zinc-800 text-[11px] font-mono text-cyan-300">
                        {exp.stack.join(' · ')}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {districtId === 'projects' && (
                <div className="space-y-3" style={{ perspective: '700px' }}>
                  {portfolio.projects.map((project, idx) => (
                    <motion.button
                      key={project.id}
                      type="button"
                      initial={anim.itemInitial}
                      animate={anim.itemAnimate}
                      transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 20,
                        delay: 0.16 + idx * 0.09,
                      }}
                      whileHover={{ x: 5, scale: 1.015 }}
                      onClick={() => onSelectProject(project)}
                      className="w-full text-left p-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-indigo-400 transition-colors flex items-center gap-3.5 group"
                    >
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                        <ResilientImage
                          src={project.image}
                          alt={`${project.title} — ${project.subtitle}`}
                          title={project.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-mono text-zinc-400">
                          {project.year} · {project.category}
                        </div>
                        <h3 className="text-sm font-semibold text-white group-hover:text-indigo-300 truncate">
                          {project.title}
                        </h3>
                        <div className="text-xs text-zinc-400 truncate">{project.subtitle}</div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-300 shrink-0" />
                    </motion.button>
                  ))}
                </div>
              )}

              {districtId === 'skills' && (
                <div className="space-y-4">
                  <motion.div
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.18, duration: 0.34 }}
                    className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setShowAllSkills(true)}
                      className={`px-2 py-1 text-[11px] font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        showAllSkills
                          ? 'bg-emerald-600 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      All ({portfolio.capabilities.length})
                    </button>
                    {portfolio.capabilities.map((cap, idx) => (
                      <button
                        key={cap.id}
                        type="button"
                        onClick={() => {
                          setShowAllSkills(false);
                          setActiveSkillId(cap.id);
                        }}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          !showAllSkills && activeSkill.id === cap.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {idx + 1}. {cap.label}
                      </button>
                    ))}
                  </motion.div>

                  {showAllSkills ? (
                    <div className="space-y-3">
                      {portfolio.capabilities.map((cap) => (
                        <div
                          key={cap.id}
                          className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-semibold text-white">{cap.headline}</h3>
                            <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                              {cap.tooling.length} skills
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {cap.tooling.map((skill) => (
                              <span
                                key={skill}
                                className="px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-emerald-300"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <motion.div
                        key={`skill-${activeSkill.id}`}
                        initial={{ opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.28 }}
                        className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3"
                      >
                        <h3 className="text-sm font-semibold text-white">{activeSkill.headline}</h3>
                        <p className="text-xs text-zinc-400 leading-relaxed">{activeSkill.description}</p>
                        <div className="pt-2.5 border-t border-zinc-800 flex flex-wrap gap-1.5">
                          {activeSkill.tooling.map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-emerald-300"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </motion.div>

                      <motion.pre
                        initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
                        animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
                        transition={{ delay: 0.28, duration: 0.42 }}
                        className="p-3.5 rounded-xl bg-black border border-zinc-800 text-[11px] font-mono text-zinc-200 overflow-x-auto"
                      >
                        <code>{activeSkill.proofSnippet}</code>
                      </motion.pre>
                    </>
                  )}
                </div>
              )}

              {districtId === 'contact' && (
                <div className="space-y-4">
                  <motion.p
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.16, duration: 0.34 }}
                    className="text-xs text-zinc-300 leading-relaxed"
                  >
                    {portfolio.availability}
                  </motion.p>

                  <motion.div
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.24, duration: 0.34 }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono bg-zinc-900 border border-zinc-700 rounded-lg hover:border-zinc-500 whitespace-nowrap shrink-0"
                    >
                      {copiedEmail ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedEmail ? 'Copied!' : portfolio.email}</span>
                    </button>

                    <a
                      href={getResumeDownloadHref(portfolio.resumePdfUrl)}
                      download={DEFAULT_RESUME_FILENAME}
                      onClick={handlePdfClick}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-zinc-950 rounded-lg hover:bg-zinc-200 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {downloadedPdf ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{downloadedPdf ? 'PDF Downloaded!' : 'PDF'}</span>
                    </a>
                  </motion.div>

                  <motion.div
                    initial={anim.itemInitial}
                    animate={anim.itemAnimate}
                    transition={{ delay: 0.3, duration: 0.32 }}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-300"
                  >
                    {portfolio.phone && (
                      <a
                        href={`tel:${portfolio.phone.replace(/[^+\d]/g, '')}`}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{portfolio.phone}</span>
                      </a>
                    )}
                    <a
                      href={portfolio.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                    <a
                      href={portfolio.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>LinkedIn</span>
                    </a>
                    {portfolio.portfolioUrl && (
                      <a
                        href={portfolio.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>nikhiljaware.in</span>
                      </a>
                    )}
                    <a
                      href={`mailto:${portfolio.email}`}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Mail</span>
                    </a>
                  </motion.div>

                  {msgSent ? (
                    <div
                      role="status"
                      className="p-4 rounded-xl bg-zinc-900 border border-emerald-500/50 text-xs text-emerald-200 space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          Thank you for contacting me! Your message has been sent successfully.
                          I&apos;ll get back to you soon.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMsgSent(false);
                          setSubmitError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition-colors"
                      >
                        Send another message
                      </button>
                    </div>
                  ) : (
                    <motion.form
                      initial={anim.itemInitial}
                      animate={anim.itemAnimate}
                      transition={{ delay: 0.36, duration: 0.36 }}
                      onSubmit={handleSend}
                      noValidate
                      className="space-y-2.5 pt-2 border-t border-zinc-800"
                    >
                      {/* Honeypot spam protection field for Formspree */}
                      <input
                        type="text"
                        name="_gotcha"
                        value={gotcha}
                        onChange={(e) => setGotcha(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="sr-only"
                      />
                      <input
                        type="text"
                        name="name"
                        required
                        minLength={2}
                        disabled={isSubmitting}
                        placeholder="Full Name"
                        aria-label="Full Name"
                        value={senderName}
                        onChange={(e) => {
                          setSenderName(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 focus:border-rose-500 focus:outline-none px-3 py-2 text-xs text-white placeholder:text-zinc-500 disabled:opacity-60 transition-colors"
                      />
                      <input
                        type="email"
                        name="email"
                        required
                        disabled={isSubmitting}
                        placeholder="Email Address"
                        aria-label="Email Address"
                        value={senderEmail}
                        onChange={(e) => {
                          setSenderEmail(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 focus:border-rose-500 focus:outline-none px-3 py-2 text-xs text-white placeholder:text-zinc-500 disabled:opacity-60 transition-colors"
                      />
                      <input
                        type="text"
                        name="subject"
                        required
                        minLength={2}
                        disabled={isSubmitting}
                        placeholder="Subject"
                        aria-label="Subject"
                        value={senderSubject}
                        onChange={(e) => {
                          setSenderSubject(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 focus:border-rose-500 focus:outline-none px-3 py-2 text-xs text-white placeholder:text-zinc-500 disabled:opacity-60 transition-colors"
                      />
                      <textarea
                        rows={3}
                        name="message"
                        required
                        minLength={5}
                        disabled={isSubmitting}
                        placeholder="Message..."
                        aria-label="Message"
                        value={senderBody}
                        onChange={(e) => {
                          setSenderBody(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 focus:border-rose-500 focus:outline-none px-3 py-2 text-xs text-white placeholder:text-zinc-500 disabled:opacity-60 transition-colors"
                      />
                      {submitError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/50 text-[11px] text-rose-200 leading-relaxed"
                        >
                          <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <span>{submitError}</span>
                        </div>
                      )}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:bg-rose-800 disabled:text-zinc-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Message</span>
                          </>
                        )}
                      </button>
                    </motion.form>
                  )}
                </div>
              )}
            </div>

            {/* Footer Action */}
            <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-950/90 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                Stop 0{meta.order} of 0{DISTRICTS.length}
              </span>
              <button
                type="button"
                onClick={onDriveNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                style={{ backgroundColor: meta.accentCss }}
              >
                <span>
                  {districtId === 'contact' ? 'Drive to Parking Lot' : 'Drive to Next District'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
