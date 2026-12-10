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

- **It's already on every page.** The root layout (`app/layout.tsx`) renders `<AiTutorButton />`
  once, so the button shows on every page, from the moment it loads. Don't render it again in a
  page or component; that would put two buttons on screen.
- **Where it hides:** on `/ai` itself and in the admin area (`HIDDEN_ON` in the component), and
  while the habit setup's sticky "Start tracking" bar (`.setup-f`) is on screen, where it would
  cover that bar's button. If you add another sticky bar along the bottom of the screen, hide the
  button there the same way, or keep the bar's right side clear.
- **Never create a new one.** Don't add page-specific floating AI buttons ("Ask AI", orange pills,
  new FABs), or copies of its markup or styles.
- **No chat popups.** Don't build chat modals, side panels or widgets. A floating chat panel was
  tried and rejected; tutor conversations belong on `/ai`.
- **Changing the button:** change `AiTutorButton` itself, and keep its look, label and
  destination.
- **Keep the bottom-right corner clear.** The button sits 16px from the bottom-right of the
  screen (a 56px circle on phones). The footer keeps its credits on the left for this reason.

Small inline "Ask AI" controls that belong to a specific widget are fine, such as the button
inside the /roadmaps search box, which shows AI picks inline (`components/roadmap/AiSuggest.tsx`).
The rule is about the floating, page-level AI button.
