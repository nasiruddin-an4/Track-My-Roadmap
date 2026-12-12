/*
 * The overview banner's picture: a green road winding up a mountain to an orange flag, with the sun behind the
 * peak. Light comes from the sun (upper right), so each slope's lit side faces it and its shadow side falls left.
 * Drawn wide and cropped by the banner (xMaxYMid slice), so the peak stays in view at every width.
 */
export function HeroArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F172A" />
          <stop offset="1" stopColor="#123B38" />
        </linearGradient>
        <linearGradient id="ha-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC9A1" />
          <stop offset="1" stopColor="#FF5A00" />
        </linearGradient>
        <linearGradient id="ha-road" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#43D399" />
          <stop offset="1" stopColor="#B7F3D9" />
        </linearGradient>
      </defs>

      <rect width="640" height="200" fill="url(#ha-sky)" />
      {[[248, 26], [302, 48], [356, 20], [418, 40], [600, 22], [470, 16], [622, 58], [388, 62]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.3" fill="#F1F5F9" opacity=".55" />
      ))}

      {/* sun behind the peak, with two soft rings drawn as flat shapes (no blur) */}
      <circle cx="548" cy="80" r="70" fill="#FF5A00" opacity=".07" />
      <circle cx="548" cy="80" r="56" fill="#FF5A00" opacity=".1" />
      <circle cx="548" cy="80" r="42" fill="url(#ha-sun)" />

      {/* far range: palest, closest to the sky */}
      <path d="M0 150C70 128 120 112 180 126C232 104 286 96 344 112C400 88 452 92 500 110C560 96 604 102 640 108V200H0Z" fill="#1D4744" opacity=".75" />
      {/* middle range */}
      <path d="M150 200C210 160 252 142 300 150C346 128 384 132 420 146C452 134 476 140 500 150V200Z" fill="#17383A" />

      {/* the mountain with the flag: lit face on the right (towards the sun), shadow face on the left */}
      <path d="M318 200C392 150 458 96 522 66C566 92 604 128 640 146V200Z" fill="#163437" />
      <path d="M522 66C566 92 604 128 640 146V200H566C560 150 542 102 522 66Z" fill="#1F4A48" />
      <path d="M318 200C392 150 458 96 522 66" fill="none" stroke="#2C6460" strokeWidth="1.5" />
      {/* snow cap */}
      <path d="M522 66C512 72 504 78 497 84L506 82L512 88L520 80L528 86L534 80L544 84C536 76 530 70 522 66Z" fill="#E2F7EE" />

      {/* the road: wide in front, narrowing as it climbs, with a dashed centre line */}
      <path d="M300 200C358 178 312 160 382 142C446 126 414 110 474 98C500 92 498 82 518 72L524 74C512 84 524 96 494 104C440 118 478 138 412 152C352 166 424 184 408 200Z"
        fill="url(#ha-road)" />
      <path d="M354 200C368 182 342 166 398 148C454 130 432 112 484 101C506 94 506 84 521 73" fill="none"
        stroke="#0F172A" strokeWidth="1.6" strokeDasharray="5 6" opacity=".45" />

      {/* flag on the summit */}
      <path d="M522 66V38" stroke="#F1F5F9" strokeWidth="2" strokeLinecap="round" />
      <path d="M523 39L546 45L523 52Z" fill="#FF5A00" />

      {/* near hills, darkest, in front of everything */}
      <path d="M0 182C90 162 190 172 290 188C330 194 360 192 380 200H0Z" fill="#0E2427" />
      <path d="M440 200C500 184 570 178 640 184V200Z" fill="#0E2427" />
    </svg>
  );
}
