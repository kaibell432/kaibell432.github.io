import { useEffect, useRef, useState } from 'react';

/**
 * Same-page anchor links scroll to their section without writing a hash into
 * the URL, and the browser doesn't restore an old scroll position on reload, so
 * opening or refreshing the page starts at the top. An explicit deep link
 * (e.g. /#projects from elsewhere) still lands on its section.
 */
export function installInPageLinks() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    // Defer a tick so a closing dialog (mobile menu) releases its scroll lock first.
    setTimeout(() => {
      target.scrollIntoView({ block: 'start' }); // CSS scroll-behavior decides smooth vs instant
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true }); // keeps keyboard and screen-reader position in step
    }, 0);
  });
}

/** After the first render, jump to a section named in the URL hash (deep links). */
export function useInitialHashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, []);
}

/**
 * Returns the id of the section currently crossing the middle of the viewport.
 * `ids` must be a stable array (define it at module scope).
 */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        setActive(ids.find((id) => (ratios.get(id) ?? 0) > 0) ?? null);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.01] },
    );

    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

/**
 * Reveal elements wait for the visitor's first scroll before they hide: until
 * then everything is visible (print, crawlers, full-page captures, no-JS). On the
 * first scroll, each reveal still below the fold is armed (hidden, off screen, so
 * nobody sees it go) and plays when it enters the viewport.
 */
const pending = new Set<HTMLElement>();
let armedOnce = false;

function armBelowFold() {
  if (armedOnce) return;
  armedOnce = true;
  window.removeEventListener('scroll', armBelowFold);
  for (const el of pending) {
    if (el.getBoundingClientRect().top > window.innerHeight) el.dataset.armed = '';
    else el.dataset.shown = '';
  }
}

/**
 * Adds `data-shown` to the element the first time it scrolls into view (see
 * above for when it is allowed to hide first). Pass `rootMargin` to wait until it
 * is further into view.
 */
export function useReveal<T extends HTMLElement>(rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      el.dataset.shown = '';
      return;
    }
    pending.add(el);
    if (!armedOnce) window.addEventListener('scroll', armBelowFold, { passive: true });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.shown = '';
          pending.delete(el);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => {
      pending.delete(el);
      observer.disconnect();
    };
  }, [rootMargin]);

  return ref;
}

/**
 * Tracks an element's height with every collapsible panel inside it shut
 * (its height minus the height of each `[data-collapsible-panel]`). The value
 * stays put while panels open or close, so a neighbour can match the element's
 * resting height without growing along with it.
 */
export function useCollapsedHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('ResizeObserver' in window)) return;
    const measure = () => {
      let h = el.getBoundingClientRect().height;
      for (const panel of el.querySelectorAll('[data-collapsible-panel]')) h -= panel.getBoundingClientRect().height;
      setHeight(Math.round(h));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, height] as const;
}

/**
 * Scroll progress through a tall element, 0 when its top meets the viewport top
 * and 1 once `end` of the way through (its bottom meets the viewport bottom at
 * `end` = 1). An `end` below 1 leaves a hold: the rest of the scroll keeps the
 * value at 1, so a pinned stage stays put with its animation finished before it
 * lets go. Written to `--p` on the element (for CSS) and to the returned ref (for
 * canvas work), once per frame at most.
 */
export function useScrollProgress<T extends HTMLElement>({ end = 1 }: { end?: number } = {}) {
  const ref = useRef<T>(null);
  const progress = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const travel = (r.height - window.innerHeight) * end;
      const p = travel > 0 ? Math.min(Math.max(-r.top / travel, 0), 1) : 0;
      progress.current = p;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [end]);

  return [ref, progress] as const;
}

/**
 * Scroll progress of a sticky element through its pinned stretch, for screens where
 * `media` matches: 0 when it reaches its sticky position, 1 once `end` of the way
 * through the stretch (the stretch is its parent's height minus its own), held at 1
 * for the rest so it stays pinned a moment after finishing. Writes `--p` on the
 * element (overriding any inherited one) and to the returned ref; where `media` does
 * not match, or it is not sticky (reduced motion), it clears both, so an ancestor's
 * `--p` shows through.
 */
export function useStickyProgress<T extends HTMLElement>(media: string, end = 1) {
  const ref = useRef<T>(null);
  const progress = useRef(0);

  useEffect(() => {
    const el = ref.current;
    const track = el?.parentElement;
    if (!el || !track) return;
    const mq = window.matchMedia(media);
    let raf = 0;
    const measure = () => {
      raf = 0;
      const style = getComputedStyle(el);
      if (!mq.matches || style.position !== 'sticky') {
        progress.current = 0;
        el.style.removeProperty('--p');
        return;
      }
      const top = parseFloat(style.top) || 0;
      const t = track.getBoundingClientRect();
      const travel = (t.height - el.offsetHeight) * end;
      const p = travel > 0 ? Math.min(Math.max((top - t.top) / travel, 0), 1) : 0;
      progress.current = p;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    mq.addEventListener('change', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      mq.removeEventListener('change', onScroll);
    };
  }, [media, end]);

  return [ref, progress] as const;
}
