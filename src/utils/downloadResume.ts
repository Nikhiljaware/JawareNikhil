import type React from 'react';

export const DEFAULT_RESUME_PDF_URL = '/assets/aistudio/Resume__1__7630e259.pdf';
export const DEFAULT_RESUME_FILENAME = 'Nikhil-Deepak-Jaware-Resume.pdf';

let cachedResumeUrl: string | null = null;
let cachedResumeBlob: Blob | null = null;
let preloadPromise: Promise<Blob | null> | null = null;

export function resolveResumePdfUrl(pdfUrl?: string): string {
  return pdfUrl && pdfUrl.includes('Resume__1__7630e259.pdf')
    ? pdfUrl
    : DEFAULT_RESUME_PDF_URL;
}

export function getResumeDownloadHref(pdfUrl?: string): string {
  const base = resolveResumePdfUrl(pdfUrl);
  return base.includes('?') ? `${base}&download=1` : `${base}?download=1`;
}

function isValidPdfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 5) return false;
  const bytes = new Uint8Array(buffer, 0, 5);
  // "%PDF-"
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function preloadResumePdf(pdfUrl?: string): Promise<Blob | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const targetUrl = resolveResumePdfUrl(pdfUrl);

  if (cachedResumeBlob && cachedResumeUrl === targetUrl) {
    return Promise.resolve(cachedResumeBlob);
  }
  if (preloadPromise && cachedResumeUrl === targetUrl) {
    return preloadPromise;
  }

  cachedResumeUrl = targetUrl;
  preloadPromise = fetch(targetUrl, { cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) return null;
      const buffer = await response.arrayBuffer();
      if (!isValidPdfBuffer(buffer)) return null;
      const blob = new Blob([buffer], { type: 'application/pdf' });
      cachedResumeBlob = blob;
      return blob;
    })
    .catch(() => null);

  return preloadPromise;
}

function clickBlobDownload(blob: Blob): void {
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = DEFAULT_RESUME_FILENAME;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}

export function handleResumeAnchorClick(
  event: React.MouseEvent<HTMLAnchorElement>,
  pdfUrl?: string
): void {
  const targetUrl = resolveResumePdfUrl(pdfUrl);
  if (cachedResumeBlob && cachedResumeUrl === targetUrl) {
    event.preventDefault();
    clickBlobDownload(cachedResumeBlob);
    return;
  }
  // Keep synchronous native <a href="...?download=1" download="..."> activation
  // so browsers/iframes never drop the download waiting on an async fetch,
  // while warming the verified Blob cache for subsequent clicks.
  void preloadResumePdf(targetUrl);
}

export function triggerResumeDownload(pdfUrl?: string): void {
  const targetUrl = resolveResumePdfUrl(pdfUrl);
  if (cachedResumeBlob && cachedResumeUrl === targetUrl) {
    clickBlobDownload(cachedResumeBlob);
    return;
  }

  const fallback = document.createElement('a');
  fallback.href = getResumeDownloadHref(targetUrl);
  fallback.download = DEFAULT_RESUME_FILENAME;
  fallback.rel = 'noopener';
  fallback.style.display = 'none';
  document.body.appendChild(fallback);
  fallback.click();
  document.body.removeChild(fallback);
  void preloadResumePdf(targetUrl);
}

if (typeof window !== 'undefined') {
  void preloadResumePdf(DEFAULT_RESUME_PDF_URL);
}
