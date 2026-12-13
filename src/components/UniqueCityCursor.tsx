import { useEffect, useRef } from 'react';

export function UniqueCityCursor() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<HTMLDivElement | null>(null);
  const bracketsRef = useRef<HTMLDivElement | null>(null);
  const shockRef = useRef<HTMLDivElement | null>(null);
  const bracketTLRef = useRef<HTMLSpanElement | null>(null);
  const bracketTRRef = useRef<HTMLSpanElement | null>(null);
  const bracketBLRef = useRef<HTMLSpanElement | null>(null);
  const bracketBRRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)');
    if (!finePointer.matches) return;

    let visible = false;
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let bracketX = mouseX;
    let bracketY = mouseY;
    let bracketScale = 1;
    let bracketRot = -10;
    let pointerScale = 1;
    let isHoverInteractive = false;
    let isCanvasHover = false;
    let isPressed = false;
    let shockProgress = 1;
    let frameId = 0;

    const showCursor = () => {
      if (!visible) {
        visible = true;
        document.documentElement.classList.add('has-unique-cursor');
        if (layerRef.current) layerRef.current.style.opacity = '1';
      }
    };

    const hideCursor = () => {
      if (visible) {
        visible = false;
        if (layerRef.current) layerRef.current.style.opacity = '0';
      }
    };

    const updateHoverState = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        isHoverInteractive = false;
        isCanvasHover = false;
        return;
      }
      const interactive = target.closest(
        'button, a, [role="button"], input, textarea, select, label'
      );
      isHoverInteractive = Boolean(interactive);
      isCanvasHover = !isHoverInteractive && target.tagName === 'CANVAS';
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      showCursor();
      updateHoverState(e.target);
    };

    const onMouseDown = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      isPressed = true;
      shockProgress = 0;
      if (shockRef.current) {
        shockRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) rotate(45deg) scale(0.35)`;
        shockRef.current.style.opacity = '0.95';
      }
    };

    const onMouseUp = () => {
      isPressed = false;
    };

    const onMouseLeave = () => {
      hideCursor();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      // Velocity-responsive spring lag for tactical corner brackets
      const vx = mouseX - bracketX;
      const vy = mouseY - bracketY;
      const followAlpha = 1 - Math.exp(-16 * dt);
      bracketX += vx * followAlpha;
      bracketY += vy * followAlpha;

      const targetScale = isPressed
        ? 0.72
        : isHoverInteractive
        ? 1.28
        : isCanvasHover
        ? 1.15
        : 0.96;
      bracketScale += (targetScale - bracketScale) * (1 - Math.exp(-15 * dt));

      const targetRot = isHoverInteractive ? 0 : isCanvasHover ? 45 : -10;
      bracketRot += (targetRot - bracketRot) * (1 - Math.exp(-12 * dt));

      const targetPtrScale = isPressed ? 0.84 : isHoverInteractive ? 1.12 : 1.0;
      pointerScale += (targetPtrScale - pointerScale) * (1 - Math.exp(-18 * dt));

      // Bank angle subtly reacts to horizontal pointer velocity
      const tilt = Math.max(-14, Math.min(14, vx * 0.25));

      if (pointerRef.current) {
        pointerRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) rotate(${tilt.toFixed(1)}deg) scale(${pointerScale.toFixed(3)})`;
      }

      if (bracketsRef.current) {
        bracketsRef.current.style.transform = `translate3d(${bracketX}px, ${bracketY}px, 0) translate(-50%, -50%) rotate(${bracketRot.toFixed(1)}deg) scale(${bracketScale.toFixed(3)})`;
      }

      const bracketColor = isHoverInteractive
        ? '#F43F5E'
        : isCanvasHover
        ? '#38BDF8'
        : '#FBBF24';
      const corners = [bracketTLRef.current, bracketTRRef.current, bracketBLRef.current, bracketBRRef.current];
      for (let i = 0; i < corners.length; i += 1) {
        const el = corners[i];
        if (el) el.style.borderColor = bracketColor;
      }

      // Expanding rotated diamond shockwave on click
      if (shockRef.current && shockProgress < 1) {
        shockProgress = Math.min(1, shockProgress + dt * 3.4);
        const s = 0.35 + shockProgress * 1.9;
        const o = (1 - shockProgress) * 0.9;
        shockRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) rotate(${(45 + shockProgress * 45).toFixed(1)}deg) scale(${s.toFixed(3)})`;
        shockRef.current.style.opacity = o.toFixed(3);
      }

      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      document.documentElement.classList.remove('has-unique-cursor');
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] opacity-0 transition-opacity duration-150 select-none"
    >
      {/* Click Diamond Shockwave Burst */}
      <div
        ref={shockRef}
        className="absolute top-0 left-0 w-7 h-7 border-2 border-amber-400 opacity-0 shadow-[0_0_12px_rgba(251,191,36,0.5)]"
      />

      {/* Spring-Lagged 4-Corner Tactical Viewfinder Brackets */}
      <div
        ref={bracketsRef}
        className="absolute top-0 left-0 w-7 h-7"
      >
        <span
          ref={bracketTLRef}
          className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-amber-400 transition-colors duration-150"
        />
        <span
          ref={bracketTRRef}
          className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-amber-400 transition-colors duration-150"
        />
        <span
          ref={bracketBLRef}
          className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-amber-400 transition-colors duration-150"
        />
        <span
          ref={bracketBRRef}
          className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-amber-400 transition-colors duration-150"
        />
      </div>

      {/* Stealth Vector Jet-Chevron Pointer anchored at exact click hotspot (0,0) */}
      <div
        ref={pointerRef}
        className="absolute top-0 left-0 origin-top-left drop-shadow-[0_2px_8px_rgba(14,165,233,0.45)]"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="-translate-x-[2px] -translate-y-[2px]"
        >
          <path
            d="M2.5 2.5L20.5 9.8L12.6 12.6L9.8 20.5L2.5 2.5Z"
            fill="#0F172A"
            stroke="#38BDF8"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M5.4 5.4L16.2 9.9L11.4 11.4L9.9 16.2L5.4 5.4Z"
            fill="#F43F5E"
            fillOpacity="0.88"
          />
          <circle cx="3.1" cy="3.1" r="1.35" fill="#F8FAFC" />
        </svg>
      </div>
    </div>
  );
}
