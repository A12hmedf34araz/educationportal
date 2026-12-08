# Project memory

## Product intent & audience

- Teacher portal with quiz creation: teacher pastes a full set of MCQs into one box to auto-generate a quiz.
- Quiz workflow includes a separate answer-key input (e.g. `1-b, 2-c, 3-a`) that auto-selects the correct option per question; inline `Answer: b` lines in pasted text are also parsed.
- Automatic grading: correct options stored per question, so student submissions are scored instantly.
- Audience: teachers (quiz authoring) and students (quiz taking). Students also have notes/messages features; roles include students, teachers, admins.
- Core portal features surfaced on landing page: notes, self-grading quizzes, messages, progress.

## Brand personality & voice

- Assistant/teacher-facing copy is bilingual Hinglish/Urdu-English mix; UI follows same pragmatic, helpful tone.
- Landing headline style: short, friendly, benefit-driven ("Teach clearly. Grow together.").

## Visual design & UX direction

- Vite + React SPA; JSX with Tailwind CSS, lucide-react icons (no other UI/icon packages per `.bolt/prompt`). Missing icon imports have caused build crashes before — always verify icon imports.
- Landing page: horizontal image marquee slider at top (HD education-themed images, scrolling right-to-left); responsive.
- Landing layout: compact hero with login button + animated live class-overview card → "The essentials" (4 feature cards) → "One simple flow" (3 steps) → roles cards → small footer.
- Hero section: professional classroom photo beside the headline; two floating badges ("5000+ Students today", "92% Quiz results in") gently animate up/down; responsive on mobile.
- Spacing: tight section gaps preferred; avoid large py-20/py-24 vertical gaps between sections.
- Scroll-reveal animations on landing sections (left/right/scale variants with stagger delays).
- Cards on landing (essentials, steps, roles) have hover effects: slight lift, soft shadow, sky-colored border with smooth transition.
- **Navbar (current design):** professional pill-style — links in rounded pill container with active-link highlight driven by scroll-based section tracking (IntersectionObserver-style effect); glass-blur + light shadow appear on scroll; logo icon has hover scale/rotate with gradient shadow; "TPR" is a white bordered button, Login has hover lift + shadow. Links: Home, Features, How It Works, Roles — must map to existing sections only.
- Mobile menu mirrors nav links; fully responsive.
- Quiz creation is paste-centric: large textarea plus answer-key field with explicit "Select correct" action button.
- Anti-cheat UX on student quiz screen: selection, copy/cut/paste, Ctrl+C/V/A, right-click, drag-and-drop all disabled during active quiz and result review; lift on submit/exit; other app areas unaffected.

## Decisions, constraints & rationale

- Hero badge updated from "24 Students today" to "5000+ Students today" per user request.
- "See It In Action" and stats landing sections removed along with their heavy demo code — page is lighter and faster; nav re-pointed to live sections.
- Games section previously removed entirely (code included) for performance.
- Two parallel answer-detection paths: `Answer: x` line parsing and separate answer-key box with quick-select.
- Correct option persisted per question for automatic grading on submission.
- Copy/paste blocking scoped to active quiz sessions (event handlers + user-select CSS) to avoid degrading app-wide usability.
- User requested hero imagery over empty space; used a photo with subtle animated badges rather than heavy animation to stay professional and performant.
- User emphasizes site speed and full responsiveness; changes must not break other features. Navbar update was done with no heavy additions (no new animations beyond lightweight scroll/hover effects).
- Navbar links previously contained dead/duplicate entries (e.g. "Why Us") — cleaned to live sections only.

## Open questions & assumptions

- Answer-key format `1-b, 2-c, 3-a` assumed to match teacher habits; loose-formatting robustness unverified.
- Whether students see score immediately vs. after deadline not yet specified.
- Marquee image sources/refresh cadence not specified; static HD education images assumed acceptable.
- Hero photo choice is provisional — user offered to swap it if not liked.
- "5000+ Students today" is aspirational copy, not real-time data.
- Accepted limitation: browser-level copy blocking isn't foolproof (screenshots, devtools); teacher aware no stronger enforcement requested.