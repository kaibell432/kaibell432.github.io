import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useMotionValue, useScroll, useSpring, type MotionValue } from 'motion/react';

/**
 * Same-page anchor links scroll to their section without writing a hash into
 * the URL, and the browser doesn't restore an old scroll position on reload, so
 * opening or refreshing the page starts at the top. An explicit deep link
 * (e.g. /#projects from elsewhere) still lands on its section.
 */
let removeInPageLinks: (() => void) | null = null;

/**
 * Idempotent: installing again (a second call, or a hot-reloaded module) swaps the
 * old listener out instead of stacking another. Returns a function that removes it.
 */
export function installInPageLinks() {
  removeInPageLinks?.();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  const onClick = (event: MouseEvent) => {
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
  };

  document.addEventListener('click', onClick);
  const remove = () => {
    document.removeEventListener('click', onClick);
    if (removeInPageLinks === remove) removeInPageLinks = null;
  };
  removeInPageLinks = remove;
  return remove;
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
export function useActiveSection(
  ids: readonly string[],
  options: { rootMargin?: string; bottomId?: string } = {},
) {
  const { rootMargin = '-45% 0px -50% 0px', bottomId } = options;
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const ratios = new Map<string, number>();
    const resolve = () => {
      if (
        bottomId &&
        ids.includes(bottomId) &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      ) {
        return bottomId;
      }
      return ids.find((id) => (ratios.get(id) ?? 0) > 0) ?? null;
    };
    const update = () => setActive(resolve());

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        update();
      },
      { rootMargin, threshold: [0, 0.01] },
    );

    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    if (bottomId) {
      update();
      window.addEventListener('scroll', update, { passive: true });
    }

    return () => {
      observer.disconnect();
      if (bottomId) window.removeEventListener('scroll', update);
    };
  }, [ids, rootMargin, bottomId]);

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
    if (armedOnce) {
      // Mounted after the first scroll (a late render, a remount): the page is already
      // in scroll mode, so arm this one now if it is below the fold.
      if (!('shown' in el.dataset)) {
        if (el.getBoundingClientRect().top > window.innerHeight) el.dataset.armed = '';
        else el.dataset.shown = '';
      }
    } else {
      pending.add(el);
      window.addEventListener('scroll', armBelowFold, { passive: true });
    }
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

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !('ResizeObserver' in window)) return;
    const measure = () => {
      let h = el.getBoundingClientRect().height;
      for (const panel of el.querySelectorAll('[data-collapsible-panel]')) h -= panel.getBoundingClientRect().height;
      setHeight(Math.round(h));
    };

    // While a panel's height transition runs, the element and the panel grow by the
    // same amount every frame, so the result cannot change: skip those frames and
    // measure once when the last transition finishes.
    const running = new Set<EventTarget>();
    const isPanelHeight = (e: TransitionEvent) =>
      e.propertyName === 'height' && e.target instanceof Element && e.target.hasAttribute('data-collapsible-panel');
    const onRun = (e: TransitionEvent) => {
      if (isPanelHeight(e) && e.target) running.add(e.target);
    };
    const onDone = (e: TransitionEvent) => {
      if (isPanelHeight(e) && e.target && running.delete(e.target) && running.size === 0) measure();
    };

    measure();
    const observer = new ResizeObserver(() => {
      for (const panel of running) if (!(panel as Element).isConnected) running.delete(panel);
      if (running.size === 0) measure();
    });
    observer.observe(el);
    el.addEventListener('transitionrun', onRun);
    el.addEventListener('transitionend', onDone);
    el.addEventListener('transitioncancel', onDone);
    return () => {
      observer.disconnect();
      el.removeEventListener('transitionrun', onRun);
      el.removeEventListener('transitionend', onDone);
      el.removeEventListener('transitioncancel', onDone);
    };
  }, []);

  return [ref, height] as const;
}

const REDUCED = '(prefers-reduced-motion: reduce)';

/** Tracks `prefers-reduced-motion: reduce` (updates if the setting changes). */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/**
 * The descent's driver, shared by the two progress hooks. Geometry is cached: a
 * measure (on mount, resize, load, and when the observed elements change size) turns
 * the layout into `start`, the page scroll position where progress is 0, and `travel`,
 * the scroll distance to 1. After that every scroll frame is arithmetic on the page's
 * scrollY (motion's `useScroll`) with no layout reads. `measure` returns null where
 * the descent does not apply, which clears `--p` and the progress ref.
 *
 * The value is eased by a stiff, critically damped spring so a wheel notch glides
 * instead of jumping, but it is never allowed to trail the raw scroll by more than
 * LAG_CAP: the finished descent (the route is fully drawn by 0.94) is on screen by the
 * time the raw value reaches 1, so the hold cannot be scrolled out of before the
 * descent has visually completed. With reduced motion the raw value is used.
 */
const LAG_CAP = 0.06;

type Geometry = { start: number; travel: number } | null;

function useDescentValues() {
  const { scrollY } = useScroll();
  const target = useMotionValue(0);
  const spring = useSpring(target, { stiffness: 420, damping: 41, mass: 1, restDelta: 0.0005, restSpeed: 0.01 });
  return useMemo(() => ({ scrollY, target, spring }), [scrollY, target, spring]);
}

function attachDescent(
  el: HTMLElement,
  progress: { current: number },
  { scrollY, target, spring }: { scrollY: MotionValue<number>; target: MotionValue<number>; spring: MotionValue<number> },
  measure: () => Geometry,
  watch: Element[],
  queries: MediaQueryList[],
) {
  const reduced = window.matchMedia(REDUCED);
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  let geometry: Geometry = null;
  let raw = 0;
  let raf = 0;

  const write = () => {
    if (!geometry) {
      progress.current = 0;
      el.style.removeProperty('--p');
      return;
    }
    const p = clamp(reduced.matches ? raw : clamp(spring.get(), raw - LAG_CAP, raw + LAG_CAP), 0, 1);
    progress.current = p;
    el.style.setProperty('--p', p.toFixed(4));
  };

  const sync = (y: number, snap: boolean) => {
    raw = geometry && geometry.travel > 0 ? clamp((y - geometry.start) / geometry.travel, 0, 1) : 0;
    target.set(raw);
    if (snap || reduced.matches) spring.jump(raw);
    write();
  };

  const remeasure = () => {
    raf = 0;
    geometry = measure();
    sync(window.scrollY, true);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(remeasure);
  };

  remeasure();
  const stopScroll = scrollY.on('change', (y) => sync(y, false));
  const stopSpring = spring.on('change', write);
  const observer = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
  for (const node of watch) observer?.observe(node);
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  for (const mq of [reduced, ...queries]) mq.addEventListener('change', schedule);

  return () => {
    cancelAnimationFrame(raf);
    stopScroll();
    stopSpring();
    observer?.disconnect();
    window.removeEventListener('resize', schedule);
    window.removeEventListener('load', schedule);
    for (const mq of [reduced, ...queries]) mq.removeEventListener('change', schedule);
  };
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
  const values = useDescentValues();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (): Geometry => {
      const r = el.getBoundingClientRect();
      return { start: r.top + window.scrollY, travel: (r.height - window.innerHeight) * end };
    };
    return attachDescent(el, progress, values, measure, [el], []);
  }, [end, values]);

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
  const values = useDescentValues();

  useEffect(() => {
    const el = ref.current;
    const track = el?.parentElement;
    if (!el || !track) return;
    const mq = window.matchMedia(media);
    const measure = (): Geometry => {
      const style = getComputedStyle(el);
      if (!mq.matches || style.position !== 'sticky') return null;
      const top = parseFloat(style.top) || 0;
      const t = track.getBoundingClientRect();
      // Progress 0 is where the track's top sits `top` below the viewport top.
      return { start: t.top + window.scrollY - top, travel: (t.height - el.offsetHeight) * end };
    };
    // The track's own parent too: what sits above the track in it (the plate) moves the track.
    return attachDescent(el, progress, values, measure, [el, track, ...(track.parentElement ? [track.parentElement] : [])], [mq]);
  }, [media, end, values]);

  return [ref, progress] as const;
}
