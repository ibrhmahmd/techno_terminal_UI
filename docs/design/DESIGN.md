# Design System Document: The Precision Engine

Techno Terminal is a high-density admin tool for a robotics school. It should feel engineered, like a lab console: calm neutral surfaces, a dark navy sidebar, one teal for every action, and dense, readable data. This document describes the app **as it is built**, plus the rules every new screen follows. Where existing code disagrees with a rule, the rule wins and the code is migrated (tracked in the `ux-audit` issues).

Components marked *(planned)* don't exist yet; their issue builds them.

---

## 1. Colors

Tokens live in `tailwind.config.js`. Use them by name.

| Token | Value | Use |
|---|---|---|
| `primary-container` | #131b2e | Sidebar background |
| `secondary` | #006a61 | Every primary action, links, focus rings, active tab, progress |
| `secondary-container` | #86f2e4 | Active sidebar item, accents on dark surfaces |
| `surface` / `background` | #f8f9ff | App background |
| `surface-container-*` | #eff4ff → #d3e4fe | Section backgrounds, hover fills |
| `on-surface` | #0b1c30 | Body text (never pure black) |
| `on-surface-variant` | #45464d | Strong secondary text |
| `outline` / `outline-variant` | #76777d / #c6c6cd | Rare dividers on tinted surfaces |
| `error` / `error-container` | #ba1a1a / #ffdad6 | Available; red-* is the standard (below) |
| `inverse-surface` | #213145 | Info toasts, dark tooltips |

Rules:
- **Neutrals:** Tailwind `slate-*` is accepted alongside the on-surface tokens (borders `border-slate-200`, inputs `border-slate-300`). Don't use `gray-*`.
- **Secondary text:** text people read is `text-slate-500` at minimum (4.8:1) or `text-on-surface-variant`. `text-slate-400` is only for placeholders, disabled text and icons.
- **Danger and errors use Tailwind red:** danger buttons `bg-red-600 text-white`, error surfaces `bg-red-50 text-red-700 border-red-200`.
- **Interactive state is teal, never standard blue:** focus rings `focus:ring-secondary`, links `text-secondary`.

## 2. Status colours

One shared `StatusChip` *(planned, #90)* maps every status to a colour family by meaning. Chips use the 2px `rounded` radius and `text-xs font-semibold`.

| Family | Classes | Statuses |
|---|---|---|
| Green | `bg-green-100 text-green-700` | active, paid, present, done |
| Blue | `bg-blue-100 text-blue-700` | scheduled, in progress, completed |
| Amber | `bg-amber-100 text-amber-700` | due, partial, pending, overdue |
| Red | `bg-red-100 text-red-700` | cancelled, dropped, absent, refunded |
| Slate | `bg-slate-100 text-slate-600` | inactive, archived, to do |

Emerald and teal chips are retired. Amber is the only warning hue.

## 3. Typography

- **Headings:** `font-headline` = Space Grotesk, with Noto Kufi Arabic for Arabic glyphs.
- **Everything else:** `font-body` = Inter, with Noto Sans Arabic.
- **Page title:** `font-headline text-3xl font-bold text-on-surface` (through `PageHeader` / `EntityPageHeader`).
- **Field labels:** `text-sm font-medium text-on-surface`, sentence case. Never uppercase: Arabic has no letter case, so uppercase labels look different in the two languages.
- **Minimum size:** 12px (`text-xs`), for badges and captions only. No `text-[9px]`–`text-[11px]`.
- User text never uses `font-mono`/`font-sans`, which drop the Arabic fallback.

## 4. Radius

| Radius | Class | Used for |
|---|---|---|
| 2px | `rounded` | Badges, tags, status chips, progress bars |
| 4px | `rounded-lg` | Buttons, inputs, selects, textareas, dropdown triggers, pill selectors, menu items |
| 8px | `rounded-xl` | Cards, panels, dropdown menus, modals, popovers |
| circle | `rounded-full` | Avatars, dots, pills |

- `lg` and `xl` are remapped in `tailwind.config.js` and are **smaller** than Tailwind's defaults.
- **Retired:** `rounded-md`, `rounded-2xl`, `rounded-3xl` and any arbitrary `rounded-[…]`. ESLint warns on them.
- `rounded-none` and one-sided variants (`rounded-t-xl`, `rounded-e-lg`) are fine.

## 5. Surfaces and elevation

- **App background:** `bg-surface`.
- **Card (standard):** `bg-white border border-slate-200 rounded-xl shadow-sm`. 1px borders are part of the system.
- **Modal:** use `common/Modal`. It is white, `rounded-xl` and `shadow-xl` over `bg-black/50 backdrop-blur-sm`, with a `border-b` header and a `ModalFooter` with `border-t`. Never hand-roll an overlay.
- **Dropdown menus and popovers:** white, `rounded-xl`, `border-slate-200`, `shadow-lg`.

## 6. Layout and navigation

- **Desktop sidebar:** fixed, `w-64`, `bg-primary-container`, white and `slate-300` text, Material icons. The active item uses `secondary-container`. Section spacing is compact so every link fits at 1024×768.
- **Top bar:** the only sticky element, `sticky top-0` with a solid `bg-white border-b border-slate-200` (no glass). Page headers (`PageHeader`, `EntityPageHeader`) scroll with the page: `sticky={false}` is the default.
- **Content:** `max-w-[1400px] mx-auto`, gutters `px-4 sm:px-6 lg:px-8`.
- **Card grids:** `grid-cols-1 lg:grid-cols-2 xl:grid-cols-4`. At 1024px only about 700px sits beside the sidebar.
- **Mobile (< 1024px):** `BottomNav` with 4 tabs plus a More sheet. Sheets and overlays use `z-[60]`, above BottomNav (`z-50`). `<main>` has `min-w-0`; nothing scrolls the page sideways.
- **Unknown URLs** show a 404 page and **forbidden pages** a 403 page that says who the page is for *(planned, #111)*. Nothing silently redirects.
- **Navigation items are links** (`NavLink` with `aria-current`), not buttons.

## 7. Components

Use the shared component when one exists.

- **Buttons** (`ActionButton`, `rounded-lg`, at least 40px tall):
  - primary `bg-secondary text-white`
  - secondary `bg-white border border-slate-300 text-on-surface`
  - danger `bg-red-600 text-white`
- **Inputs:** fully bordered `border border-slate-300 rounded-lg`, with a teal focus ring. No bottom-border-only inputs. Search uses `SearchBar`.
- **Tabs:** teal underline. The active tab is `text-secondary border-b-2 border-secondary`; inactive tabs are `text-slate-500`. One shared Tabs component *(planned, #85)* with `role="tablist"`/`"tab"`, `aria-selected` and arrow-key navigation.
- **Tables:** `DataTable`. The header is `bg-slate-50/80`, sticky inside the table, with row dividers. Sortable headers are buttons with `aria-sort`.
- **Row actions:** `RowActions`, always visible on every device. Never hover-only.
- **Icons:** Material Symbols only (`lucide-react` is being removed, #105).
  - Always `aria-hidden="true"`.
  - Directional icons (arrows, chevrons, back, logout) get `icon-flip-rtl`. The diagonal ↗ "open" arrow doesn't flip.
- **Loading:** `LoadingSpinner` for inline waits, `Skeleton` for content placeholders.
- **Empty:** `EmptyState` with a next action, never a blank region.
- **Load errors:** `ErrorState` with retry.
- **Long labels:** wrap with `line-clamp-2` instead of `truncate`, because in Arabic truncation eats the start of the word.

## 8. Feedback and forms

- **Toasts:**

  | Kind | Background | Duration | Role |
  |---|---|---|---|
  | Success | `bg-secondary` | 4s | `role="status"` |
  | Info | `bg-inverse-surface` | 4s | `role="status"` |
  | Error | `bg-red-600` | 8s, with a close button | `role="alert"` |

  All toasts use white text.
- **Mutations:**
  - Success shows a toast.
  - Failure shows an error toast with `extractErrorMessage(err)`. Never fail silently.
  - A form stays open until its save succeeds.
- **Validation:**
  - Submit stays enabled.
  - On submit, each invalid field gets `aria-invalid`, `border-red-600` and its own message (`FieldError` *(planned, #99)*, `role="alert"`, linked with `aria-describedby`).
  - Focus moves to the first invalid field.
  - One `role="alert"` banner only for server errors that don't belong to a field.
- **Destructive actions:**
  - Always confirm with `ConfirmDialog` (`variant="danger"`), with the confirm button disabled while pending.
  - No `window.confirm`, no one-click removes.

## 9. RTL and Arabic

- **Logical utilities only:** `ms/me`, `ps/pe`, `start/end`, `text-start/text-end`, `border-s/border-e`, `rounded-s/rounded-e`.
- **Drag gestures mirror fully in RTL.** For slide-to-confirm, the handle starts at the right and drags left.
- **User-supplied text** (names, emails) gets `dir="auto"`.
- Dates and money go through `src/utils/formatting.ts`. Digits stay Latin.

## 10. Do and don't

**Do**
- Use one teal (`secondary`) for every action and focus state.
- Use the shared component (`Modal`, `ConfirmDialog`, `DataTable`, `EmptyState`, `RowActions`, `SearchBar`) before writing markup.
- Keep secondary text at `slate-500` or darker.
- Confirm every destructive action.

**Don't**
- Use pure black text, standard blue, or `gray-*`.
- Hide actions behind hover, or show a disabled Submit with no reason.
- Use uppercase labels, text under 12px, or arbitrary radius values.
- Make page headers sticky, or redirect without telling the user why.

---

Decisions recorded in GitHub issue #167 (UX audit, December 2026).
