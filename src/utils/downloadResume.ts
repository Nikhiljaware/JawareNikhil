export const DEFAULT_RESUME_PDF_URL = '/assets/aistudio/Resume__1__7630e259.pdf';
export const DEFAULT_RESUME_FILENAME = 'Nikhil-Deepak-Jaware-Resume.pdf';

export function getResumeDownloadHref(pdfUrl?: string): string {
  const base = pdfUrl || DEFAULT_RESUME_PDF_URL;
  return base.includes('?') ? `${base}&download=1` : `${base}?download=1`;
}
