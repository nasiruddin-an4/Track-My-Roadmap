"use client";

import { useEffect, useRef, useState } from "react";
import type { CvData, PageSize } from "@/lib/cv/schema";
import { CvSheet } from "./CvSheet";

/*
 * The CV on screen in its design (CvSheet), drawn at real page size and scaled to fit, one sheet per page.
 * The HTML page is one long column, so it's cut into pages here: never through a line of text, a tag or a heading's
 * first line, and each later page gets a top margin, like the PDF. Where exactly a page breaks can differ a little
 * from the PDF; the page count is a close guide.
 */
export const PAGE = { a4: { w: 793.7, h: 1122.5 }, letter: { w: 816, h: 1056 } } as const;
/** Top and bottom margin of a page after the first, and bottom margin of the first (36pt, as in the PDF). */
const MARGIN = 48;

type Span = [number, number];

/** Where things are drawn in the sheet, top to bottom, in page pixels: text lines, small boxes (tags, rules), and keep-togethers. */
function measure(root: HTMLElement, scale: number): { spans: Span[]; end: number } {
  const base = root.getBoundingClientRect().top;
  const y = (v: number) => (v - base) / scale;
  const spans: Span[] = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent?.trim()) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.height > 0) spans.push([y(r.top), y(r.bottom)]);
  }
  let end = spans.reduce((m, sp) => Math.max(m, sp[1]), 0);
  root.querySelectorAll<HTMLElement>("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    const top = y(r.top), bottom = y(r.bottom);
    if (el.tagName === "H3") spans.push([top, bottom + 30]); // a heading stays with the first line under it
    else if (el.hasAttribute("data-keep")) spans.push([top, bottom + 16]); // a job's title lines stay with its first point
    else if (bottom - top > 0 && bottom - top < 40) {
      const cs = getComputedStyle(el);
      if (cs.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0) {
        spans.push([top, bottom]);
        end = Math.max(end, bottom);
      }
    }
  });
  return { spans, end };
}

/** Cut the sheet into pages: each [from, to] in sheet pixels. */
function paginate(spans: Span[], end: number, h: number): Span[] {
  const pages: Span[] = [];
  let from = 0, room = h - MARGIN; // the first page's top margin is the sheet's own padding
  while (end > from + room && pages.length < 20) {
    let cut = from + room;
    for (;;) { // move the cut up above anything it would go through
      const hit = spans.find(([a, b]) => a < cut - 0.5 && b > cut + 0.5);
      if (!hit) break;
      cut = hit[0] - 1;
    }
    if (cut < from + room / 3) cut = from + room; // something taller than a page: cut through it
    pages.push([from, cut]);
    // the next page starts at the first thing below the cut
    const next = spans.reduce((m, [a]) => (a >= cut && a < m ? a : m), Infinity);
    from = Number.isFinite(next) ? Math.max(cut, next - 2) : cut;
    room = h - 2 * MARGIN;
  }
  pages.push([from, Math.max(from, end) + 4]);
  return pages;
}

/**
 * `maxScale`: the most the page is enlarged to fill a wide box (1 = real size). `onPages` hears the page count
 * whenever it changes.
 */
export function CvPreview({ data, pageSize, maxScale = 1, onPages }: {
  data: CvData; pageSize: PageSize; maxScale?: number; onPages?: (n: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const { w, h } = PAGE[pageSize];
  const [pages, setPages] = useState<Span[]>([[0, h]]);

  useEffect(() => {
    const el = box.current, page = sheet.current;
    if (!el || !page) return;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sc = Math.min(maxScale, el.clientWidth / w);
        setScale(sc);
        const { spans, end } = measure(page, sc);
        const next = paginate(spans, end, h);
        setPages((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      });
    };
    const ro = new ResizeObserver(run);
    ro.observe(el);
    ro.observe(page);
    run();
    void document.fonts?.ready.then(run);
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [w, h, data, maxScale]);

  const n = pages.length;
  useEffect(() => { onPages?.(n); }, [n, onPages]);
  const tall = (pages[n - 1][0]) + h; // so a coloured side column runs to the bottom of the last page
  const sheetEl = (k: number) => (
    <div ref={k === 0 ? sheet : undefined} lang="en" className="cv-sheet"
      style={{ width: w, padding: 0, transform: k === 0 ? undefined : `translateY(${-pages[k][0]}px)` }}>
      {/* a new design draws a new page, rather than restyling the old one in place */}
      <CvSheet key={data.template ?? "classic"} data={data} minHeight={n > 1 ? tall : h} />
    </div>
  );

  return (
    <div ref={box} className="grid w-full gap-5">
      {pages.map(([from, to], k) => (
        <figure key={k} className="m-0 grid gap-2">
          <div className="relative overflow-hidden rounded-[3px] bg-white ring-1 ring-black/10" style={{ height: h * scale }}>
            <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
              {/* the part of the sheet on this page: the rest of the page is margin */}
              <div className="absolute inset-x-0 overflow-hidden"
                style={{ top: k === 0 ? 0 : MARGIN, height: n === 1 ? h : k === n - 1 ? h - MARGIN : k === 0 ? to : to - from }}>
                {sheetEl(k)}
              </div>
            </div>
          </div>
          {n > 1 && <figcaption className="text-center font-mono text-[.72rem] text-muted">Page {k + 1} of {n}</figcaption>}
        </figure>
      ))}
      <p className="m-0 text-center font-mono text-[.74rem] text-muted">
        {pageSize === "a4" ? "A4" : "US Letter"} · {n} {n === 1 ? "page" : "pages"}{n > 2 ? " · most CVs fit on 1–2 pages" : ""}
      </p>
    </div>
  );
}

/** The first page of a CV, scaled to the width of its box and cut off at the page's height (for template cards). */
export function SheetThumb({ data, pageSize = "a4", crop = 1 }: { data: CvData; pageSize?: PageSize; crop?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const { w, h } = PAGE[pageSize];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  return (
    <div ref={box} className="relative w-full overflow-hidden bg-white" style={{ aspectRatio: `${w} / ${h * crop}` }} aria-hidden="true">
      {scale > 0 && (
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, minHeight: h, transform: `scale(${scale})`, colorScheme: "light" }}>
          <CvSheet data={data} minHeight={h} />
        </div>
      )}
    </div>
  );
}
