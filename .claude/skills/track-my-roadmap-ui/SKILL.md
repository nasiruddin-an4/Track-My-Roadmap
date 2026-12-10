---
name: track-my-roadmap-ui
description: UI conventions for Track My Roadmap. Use before adding or changing any button, floating action, "Ask AI" entry point, chat window or AI feature on any page (home, /roadmaps, roadmap pages, tracker, tools, CV, etc.).
---

# Track My Roadmap UI conventions

## One floating AI button, and it opens the AI Tutor page

The app has exactly **one** floating AI button: the blue "Ask AI Tutor" pill in
`components/ai/AiTutorButton.tsx` (bottom-right, `bg-route`, sparkle icon, shine on hover).
Clicking it goes to the AI Tutor page, `/ai` (`components/ai/AiChat.tsx`). That page is the
only place the tutor chat is shown.

- **Always reuse it.** On any page that needs a floating AI button, render `<AiTutorButton />`.
- **Never create a new one.** Don't add page-specific floating AI buttons ("Ask AI", orange pills,
  new FABs), or copies of its markup or styles.
- **No chat popups.** Don't build chat modals, side panels or widgets. A floating chat panel was
  tried and rejected; tutor conversations belong on `/ai`.
- **Changing the button:** if a page needs something new from it, add an optional prop to
  `AiTutorButton` and keep its look, label and destination.

### How to use it

```tsx
import { AiTutorButton } from "@/components/ai/AiTutorButton";

<section className="relative ...">   {/* the hero, a toolbar... */}
  ...
  <AiTutorButton />
</section>
```

Placement: put it **inside** the section it should appear after, and give that section
`position: relative` (`relative`). The button stays hidden until that section has scrolled above
the viewport, then slides in. It portals to `<body>`, so it can sit anywhere in that section.

Current uses: home page (in the hero) and `/roadmaps` (in the search toolbar).

Small inline "Ask AI" controls that belong to a specific widget are fine, such as the button
inside the /roadmaps search box, which shows AI picks inline (`components/roadmap/AiSuggest.tsx`).
The rule is about the floating, page-level AI button.
