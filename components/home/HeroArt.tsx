import { getImageProps } from "next/image";

/**
 * Full-bleed mountain + summit-flag artwork behind the hero, art-directed: a wide landscape image from 768px up,
 * a portrait one on phones. On phones the image is pinned full-width to the bottom (its empty sky fading into the
 * page), so the hero's bottom padding (~68vw, see app/page.tsx) keeps the flagged peak clear of the buttons.
 * Scrims keep the copy readable on larger screens and the bottom fades into the next section.
 */
export function HeroBackdrop() {
  const common = { alt: "", sizes: "100vw", fetchPriority: "high", loading: "eager" } as const;
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: "/hero/summit-flag.png", width: 1774, height: 887 });
  const { props: { srcSet: tall, ...img } } = getImageProps({ ...common, src: "/hero/summit-flag-mobile.png", width: 1024, height: 1536 });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <picture>
        <source media="(min-width: 768px)" srcSet={wide} />
        <img {...img} srcSet={tall} alt=""
          className="absolute inset-x-0 -bottom-[14vw] h-auto w-full [mask-image:linear-gradient(to_bottom,transparent,black_40%)]
            md:inset-0 md:bottom-0 md:h-full md:object-cover md:object-[78%_center] md:[mask-image:none]" />
      </picture>
      {/* tablets: text spans the width, so an even tint; desktop: tint only behind the left column */}
      <div className="absolute inset-0 max-md:hidden bg-[rgba(15,23,42,.72)] lg:bg-transparent lg:bg-[linear-gradient(90deg,rgba(15,23,42,.92)_0%,rgba(15,23,42,.75)_38%,rgba(15,23,42,.15)_70%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-b from-transparent to-band md:h-1/3" />
    </div>
  );
}
