import React, { useEffect, useRef, useState } from 'react';

/**
 * Floating overlay scrollbar that stays completely hidden while stationary,
 * fades in smoothly during scrolling, auto-hides shortly after scrolling stops,
 * and recalculates dynamically on viewport or content resize without taking
 * layout width (allowing the page to use 100% width on mobile and desktop).
 */
export default function AutoHideScrollbar() {
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [scrollable, setScrollable] = useState(false);

  const thumbRef = useRef(null);
  const hideTimerRef = useRef(null);
  const rafRef = useRef(null);
  const hoveringRef = useRef(false);
  const draggingRef = useRef(false);
  const dragStartRef = useRef({ pointerY: 0, startScrollY: 0, maxScroll: 0, maxThumbY: 1 });
  const lastScrollYRef = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    const TRACK_INSET = 6; // 6px top + 6px bottom
    const MIN_THUMB_H = 36;
    const HIDE_DELAY_MS = 950;

    const clearHideTimer = () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const scheduleHide = () => {
      clearHideTimer();
      hideTimerRef.current = setTimeout(() => {
        if (!draggingRef.current && !hoveringRef.current) {
          setVisible(false);
        }
      }, HIDE_DELAY_MS);
    };

    const computeMetrics = () => {
      const docEl = document.documentElement;
      const body = document.body;
      const viewportH = window.innerHeight || 0;
      const scrollH = Math.max(docEl ? docEl.scrollHeight : 0, body ? body.scrollHeight : 0);
      const maxScroll = Math.max(0, scrollH - viewportH);
      const trackH = Math.max(0, viewportH - TRACK_INSET * 2);
      const isScrollable = maxScroll > 2 && trackH > MIN_THUMB_H;
      const thumbH = isScrollable
        ? Math.min(trackH, Math.max(MIN_THUMB_H, Math.round((viewportH / scrollH) * trackH)))
        : 0;
      const maxThumbY = Math.max(1, trackH - thumbH);
      const ratio = isScrollable ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      const thumbY = Math.round(ratio * maxThumbY);

      return { isScrollable, maxScroll, thumbH, maxThumbY, thumbY };
    };

    const syncThumb = (showIfScrolled = false) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const { isScrollable, thumbH, thumbY } = computeMetrics();
        setScrollable(isScrollable);

        if (thumbRef.current && isScrollable) {
          thumbRef.current.style.height = `${thumbH}px`;
          thumbRef.current.style.transform = `translate3d(0, ${thumbY}px, 0)`;
        }

        if (!isScrollable) {
          clearHideTimer();
          setVisible(false);
          return;
        }

        if (showIfScrolled) {
          setVisible(true);
          scheduleHide();
        }
      });
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      const moved = Math.abs(currentY - lastScrollYRef.current) > 0.5;
      lastScrollYRef.current = currentY;
      syncThumb(moved);
    };

    const handleResize = () => {
      syncThumb(false);
    };

    // Initial measurement without flashing scrollbar while stationary
    syncThumb(false);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        syncThumb(false);
      });
      if (document.documentElement) resizeObserver.observe(document.documentElement);
      if (document.body) resizeObserver.observe(document.body);
    }

    return () => {
      clearHideTimer();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, []);

  const handlePointerDown = (e) => {
    const docEl = document.documentElement;
    const body = document.body;
    const viewportH = window.innerHeight || 0;
    const scrollH = Math.max(docEl ? docEl.scrollHeight : 0, body ? body.scrollHeight : 0);
    const maxScroll = Math.max(0, scrollH - viewportH);
    const trackH = Math.max(0, viewportH - 12);
    const thumbH = Math.min(trackH, Math.max(36, Math.round((viewportH / scrollH) * trackH)));
    const maxThumbY = Math.max(1, trackH - thumbH);

    if (maxScroll <= 2) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    setVisible(true);
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    dragStartRef.current = {
      pointerY: e.clientY,
      startScrollY: window.scrollY,
      maxScroll,
      maxThumbY,
    };
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const { pointerY, startScrollY, maxScroll, maxThumbY } = dragStartRef.current;
    const deltaY = e.clientY - pointerY;
    const nextScrollY = Math.min(
      maxScroll,
      Math.max(0, startScrollY + (deltaY / maxThumbY) * maxScroll)
    );
    window.scrollTo({ top: nextScrollY, behavior: 'auto' });
  };

  const endDrag = (e) => {
    if (!draggingRef.current) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    draggingRef.current = false;
    setDragging(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (!draggingRef.current && !hoveringRef.current) {
        setVisible(false);
      }
    }, 950);
  };

  const handlePointerEnter = () => {
    hoveringRef.current = true;
    if (visible && hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const handlePointerLeave = () => {
    hoveringRef.current = false;
    if (visible && !draggingRef.current) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        if (!draggingRef.current && !hoveringRef.current) {
          setVisible(false);
        }
      }, 650);
    }
  };

  const isShown = scrollable && (visible || dragging);

  return (
    <div
      aria-hidden="true"
      className={`fixed top-1.5 bottom-1.5 right-0.5 sm:right-1 z-[9999] w-2.5 flex justify-end pointer-events-none select-none ${
        scrollable ? '' : 'hidden'
      }`}
    >
      <div
        ref={thumbRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        className={`rounded-full will-change-transform transition-opacity ${
          isShown
            ? 'opacity-100 duration-150 pointer-events-auto cursor-grab active:cursor-grabbing'
            : 'opacity-0 duration-300 pointer-events-none'
        } ${
          dragging
            ? 'w-[6px] sm:w-[7px] bg-slate-900/65 dark:bg-slate-200/70'
            : 'w-[4px] sm:w-[6px] hover:sm:w-[7px] bg-slate-900/45 hover:bg-slate-900/65 dark:bg-slate-200/45 dark:hover:bg-slate-200/65'
        } ring-1 ring-white/50 dark:ring-slate-950/50`}
      />
    </div>
  );
}
