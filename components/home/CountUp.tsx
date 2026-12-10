"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * A number that counts up from 0 the first time it scrolls into view, e.g. "5,500+".
 * The page is sent with the real number (for search engines, and for anyone without JavaScript).
 * Only a number that starts off screen drops to 0 to wait; one already in view stays as it is.
 * With reduced motion it never moves.
 */
export function CountUp({
  value,
  suffix = "",
  suffixClassName,
}: {
  value: number;
  suffix?: string;
  /** style the suffix ("+", "%") apart from the number */
  suffixClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const n = useMotionValue(value);
  const text = useTransform(n, (v) => Math.round(v).toLocaleString("en-US"));
  const waiting = useRef(false);

  // on load: if it's off screen, wait at 0 so it can count up when it's seen
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const r = el.getBoundingClientRect();
    if (r.top > window.innerHeight || r.bottom < 0) {
      n.set(0);
      waiting.current = true;
    }
  }, [n, reduce]);

  useEffect(() => {
    if (!seen || !waiting.current) return;
    waiting.current = false;
    const run = animate(n, value, { duration: 1.6, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [seen, n, value]);

  return (
    <span ref={ref} className="tabular-nums">
      <motion.span>{text}</motion.span>
      {suffix && <span className={suffixClassName}>{suffix}</span>}
    </span>
  );
}
