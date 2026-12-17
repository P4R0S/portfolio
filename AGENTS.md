# Portfolio agent guide

## Scope
- This is a Next.js App Router portfolio site. Treat the code in `app/`, `components/`, `content/`, and `lib/` as the source of truth.
- `design-system/parsa-portfolio/MASTER.md` describes the design system (colors, type, sizing, components, motion); the implementation wins when they differ, so update the doc with design changes.

## Architecture
- `app/layout.tsx` sets the global shell: fonts, metadata, `BackgroundLayer`, `Navbar`, `Footer`, `MotionProvider`, and the pre-paint theme script.
- `app/page.tsx` composes the home page from section components in `components/sections/`, and computes the hero stats from `content/` server-side (passed to `Hero` as a prop).
- Content is data-driven:
  - `content/projects.ts`, `content/experience.ts`, `content/publications.ts`, `content/hobbies.ts`, `content/cv.ts`
  - Facts shared by the site and the CV (roles, dates, titles) must match between `content/experience.ts` and `content/cv.ts`.
  - Skills lists live in `components/sections/Skills.tsx`; the terminal's `skills` output in `HeroTerminal.tsx` should be kept in sync with them.
  - Publications have an optional `status: 'under-review'` (shown as a badge, excluded from the "Papers Published" stat). Publications intentionally carry no PDF/DOI links.
- Routes: `/`, `/cv`, `/hobbies`, plus `app/not-found.tsx` (branded 404).
- CV (`/cv`): `components/cv/CvDocument.tsx` renders `content/cv.ts` (summary, contact, skills, roles, education) plus publications from `content/publications.ts` (`venueShort` gives the short venue label). The CV sheet uses its own `--cv-*` tokens and looks the same in both themes, like a printed page; only the page around it follows the theme. Its fonts (Crimson Pro, Commissioner) are loaded in `app/cv/layout.tsx` as variable fonts without a weight list, because fixed weights break Turbopack's dev font loader.
- The contact flow is client form → `app/api/contact/route.ts` → Resend email delivery (honeypot field `extra`, length limits mirrored on both sides; needs `RESEND_API_KEY`, and `CONTACT_FROM=Portfolio Contact <contact@p4ros.de>` since `p4ros.de` is verified in Resend). The email is sent as plain text plus the HTML template in `lib/email/contactEmail.ts` (inline styles, light-theme hex values, all user input escaped). The owner approved its current design; keep it as is unless asked to change it.
- SEO: `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`, `app/opengraph-image.tsx`, `app/sitemap.ts`, `app/robots.ts`; absolute URLs come from `lib/site.ts` (`SITE_URL`, else the custom domain `https://www.p4ros.de` on Vercel, else localhost).

## Conventions
- Use the `@/` path alias from `tsconfig.json`.
- Keep components server-side by default; add `'use client'` only for interactivity (`Hero`, `Contact`, `Navbar`, `SectionWrapper`, `HeroTerminal`, `ExpandableText`, `NotFoundTerminal`, `HobbiesCarousel`, `ThemeToggle`, `CvDocument`, `MotionProvider`, `CurvedArrow`, `SectionDivider`, `ScrollTimeline`, `ProfileCard`).
- Reuse shared UI primitives instead of re-creating them: `GlassCard`, `GradientText`, `SectionWrapper`, `BackgroundLayer`, `Logo` (the chip monogram), `ExpandableText`.
- Motion: decorative animations are SVG strokes in theme colors (slate `--fg-3` as the base, `--warm`/`--accent` as the signal), drawn in once when scrolled into view, looping only while visible, and still under reduced motion (`useReducedMotion` from `lib/useReducedMotion.ts`, or the global CSS rule for CSS keyframes). Don't import framer-motion's own `useReducedMotion`: it reads `matchMedia` during the first client render and causes a hydration error when reduced motion is on; ours returns `false` until hydration finishes. `SectionDivider` holds one motif per home-page gap; `CurvedArrow` points from the contact intro to the form. Prefer motion that responds to the visitor or carries meaning over ambient effects.
- `BackgroundLayer` is rendered once in the root layout; pages should not add their own or paint an opaque background over it.
- Tailwind v4 + `cn` from `lib/utils.ts` are the standard styling helpers.
- Sizing is fluid: the root font size in `app/globals.css` grows from 16px (≤1280px wide) to 24px (1920px), so a 1080p screen looks like 150% zoom. Size things in `rem` (Tailwind's default scale, or `[1.5rem]` for arbitrary values), not `px`, or they won't scale; keep `px` only for hairlines (borders, 1px rules).
- Theming: two themes, dark (default, bare `:root`) and light (`:root[data-theme="light"]`), both defined as CSS variables in `app/globals.css` and exposed as utilities via `@theme inline` (`bg-bg`, `bg-surface`, `bg-raised`, `bg-btn`, `text-fg`, `text-fg-soft`, `text-fg-2`, `text-fg-3`, `text-accent-fg`, `border-line`, `bg-accent/10`, `text-warm`, `text-danger`, …). Inline styles use `var(--…)`. Never add raw palette classes (`text-slate-400`, `bg-white/5`, `text-orange-400`) or hex colors in components; add/extend a token with both a dark and a light value instead.
- Use `--accent-fg` for orange text (passes contrast in light mode) and `--accent` for icons, borders and tints. Don't put opacity modifiers on text colors.
- The initial theme is set before paint by the inline script in `app/layout.tsx` (saved choice in `localStorage.theme`, else OS preference); `components/ui/ThemeToggle.tsx` switches it. Use the `light:` variant only for one-offs a token can't express.
- Look the same in both themes on purpose: `NotFoundTerminal`, the CV sheet, the logo's chip body, the hobby cover labels, and the profile card's stickers (`--stk-*`). The profile card itself is themed through `--pcard-*` tokens. `HeroTerminal` is themed through `--term-*` tokens: the amber CRT in dark mode, "Paper Ember" (brown ink on warm paper) in light mode.
- There is no blog (removed deliberately); don't reintroduce MDX/blog tooling.
- Keep anchor IDs aligned with the navbar links (`about`, `skills`, `projects`, `experience`, `publications`, `contact`).

## Workflow
- Dev: `npm run dev`
- Validate: `npm run build` and `npm run lint`
- Serve production build: `npm run start`
- There is no dedicated test runner in `package.json`; build + lint are the main checks.
- Before framework-level changes, consult the matching Next.js docs under `node_modules/next/dist/docs/` because this repo uses Next 16.x conventions.

## Key files
- `app/layout.tsx`, `app/page.tsx`
- `app/api/contact/route.ts`
- `components/sections/Hero.tsx`, `About.tsx`, `Skills.tsx`, `Projects.tsx`, `Experience.tsx`, `Publications.tsx`, `Contact.tsx`
- `app/cv/*`, `components/cv/*`, `content/cv.ts`
- `app/not-found.tsx`, `app/hobbies/page.tsx`, `app/opengraph-image.tsx`, `app/sitemap.ts`, `app/robots.ts`, `lib/site.ts`
- `components/ui/Navbar.tsx`, `Footer.tsx`, `Logo.tsx`, `GlassCard.tsx`, `SectionWrapper.tsx`, `GradientText.tsx`, `BackgroundLayer.tsx`, `ExpandableText.tsx`, `NotFoundTerminal.tsx`, `ThemeToggle.tsx`, `SectionDivider.tsx`, `CurvedArrow.tsx`, `ScrollTimeline.tsx`
- `components/card/ProfileCard.tsx` (the floating, flippable card in About), `components/card/Stickers.tsx` (vector stickers + their layout on the back)
- `components/terminal/HeroTerminal.tsx`, `lib/terminal/*`, `lib/email/contactEmail.ts`, `content/*`
- `design-system/parsa-portfolio/MASTER.md`
