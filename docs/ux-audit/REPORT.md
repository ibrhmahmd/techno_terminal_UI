# UI/UX design-system audit

Tracking: #60 · Branch: `docs/60-ux-audit`. Scope was agreed in the audit grilling session.

## Summary

**75 inconsistency patterns** (24 high, 33 medium, 18 low).
- **Code pass (UX-01 to UX-56).** A static scan of the code produced 74 raw findings. They were merged into patterns, and every cited line was re-checked by a separate agent: 46 confirmed as written, 10 confirmed after corrections, none refuted.
- **Live pass (UX-57 to UX-75).** 462 screenshots of staging were taken (25 pages × admin/system_admin/instructor × 1440/1024/390 × EN/AR, plus public pages and form flows) and reviewed by 6 agents. A skeptic agent then re-checked every new finding. 32 of the 56 code-pass patterns are **visible at runtime**. The review added **19 runtime-only patterns** and **7 translation-string issues**, which are handed to the i18n tracker.

The biggest themes are:
- **Mobile layout (UX-57).** `<main>` can't shrink, so at 390px and 1024px every page with a wide child scrolls sideways. On a phone the Create Course modal's submit button sits off-screen and can't be tapped.
- **Role-unaware UI (UX-01, UX-62).** Instructors see nav links, call-to-action buttons and admin actions that either redirect them to the dashboard or fail with a 403.
- **Overlays and destructive actions bypass `Modal` / `ConfirmDialog` (UX-02, UX-03).** The Delete confirmation button even shows the raw key `buttons.delete` (UX-58).
- **Silent failures, misleading empty states and unannounced errors (UX-04, UX-09, UX-12, UX-59, UX-60).**
- **RTL breakage (UX-05 to UX-07, UX-35, UX-61).** The shell doesn't mirror, and Latin names are cut off at the start in Arabic.
- **Accessibility basics (UX-10 to UX-19, UX-63).**

## Method and limits

- **Baseline.** `docs/design/DESIGN.md` wins over `docs/design/design-system.html`. Where both are silent, the majority pattern in the code is canonical (counts are given in each pattern). AGENTS.md project rules (logical RTL utilities, `icon-flip-rtl`, `z-[60]` sheets, `extractErrorMessage`) also count as canonical.
- **Live capture.** Script: `e2e/ux-audit/capture.ts` (`npx playwright test -c playwright.ux-audit.config.ts`), run against staging only.
  - Every non-GET API call was aborted, except one `e2e-…-ux-` course that the script created and deleted. Those courses were purged through the staging e2e purge endpoint; nothing from this audit remains on staging.
  - The full screenshot set is gitignored (`docs/ux-audit/shots/`). The shots cited below are committed as reduced JPEGs under `docs/ux-audit/evidence/`.
- **Gap capture.** A second targeted script (`e2e/ux-audit/gaps.ts`, project `gaps`) reached the states the page capture could not: viewport shots after scrolling, Arabic toggles and input adornments, a failed mutation, remove-member, mobile dialogs at 390, and accessibility-tree snapshots of the nav. Its results are filed under *gap capture* in each live check.
- **Still not observed.** These code-pass findings still stand; the capture just could not reach them:
  - The translate-x switches inside AddSessionDialog, EditSessionModal and ProgressLevelDialog (UX-05).
  - The global toast timeout and role (UX-12). The failure path the capture could trigger uses an inline banner instead.
  - The large spinner (UX-08).
  - The TaskDetailDrawer at 390.
  - The certificates page load error, which is an artifact: that backend was blocked on purpose.
  - In some full-page shots the Material Symbols font loaded late, so icon names show as words. This is not an app bug.
- **Out of scope.** Translation strings are owned by `docs/i18n-audit-tracker.md`; runtime string defects are listed in the handoff section. Non-UI code quality is also out of scope.
- **Severity.** High means it blocks or misleads a task, or is an accessibility failure. Medium means a visible inconsistency across pages. Low means cosmetic drift.

## Decisions needed before fixing (design-doc conflicts)

In each of these, the written spec and the code (or the two docs) disagree everywhere. Pick a side before delegating the related patterns.

1. Sticky navigation: DESIGN.md l.25 asks for `surface` at 80% opacity with a 20px backdrop blur. Every sticky header in the app is solid bg-white with border-b border-slate-200. Decision needed: adopt the glass header or drop the rule.
2. No-Line rule: DESIGN.md l.11 bans 1px section borders. Yet design-system.html's own sample cards are `bg-white rounded border border-slate-200`, its sidebar uses slate-500 and hover:bg-slate-50, and the code follows the HTML (border-slate-200 420 uses in 133 files vs border-outline-variant 16). Decision needed: is the border+shadow card the standard?
3. Sidebar: design-system.html l.60-77 shows a light sidebar of <a> links with the active item as bg-secondary/5, text-secondary and border-r-2. The app Sidebar is a dark bg-primary-container column of <button>s with a secondary-container active item. DESIGN.md is silent. Decision needed on which sidebar is canonical.
4. Button radius: DESIGN.md asks for md = 0.375rem. tailwind.config.js remaps rounded-lg to 0.25rem and leaves rounded-md at 0.375rem. The code majority is rounded-lg (0.25rem; ActionButton md and 49 of 75 bg-secondary buttons), and the spec value is also written as rounded-md (87) and rounded-[6px] (108). Decision needed: pick one radius token.
5. Modals: DESIGN.md §2/§4 asks for glassmorphism (surface 80%, 20px blur) and the ambient shadow 0 12px 40px rgba(11,28,48,.06). common/Modal uses bg-white rounded-xl shadow-xl over bg-black/50 backdrop-blur-sm, and its header and footer use border-b/border-t dividers that DESIGN forbids. Decision needed.
6. Tables: DESIGN.md asks for no dividers and a surface_container_low header. No table meets this; DataTable uses a sticky bg-slate-50/80 header. Decision needed.
7. Missing tokens: DESIGN.md names secondary-fixed (#89f5e7; config has secondary-container #86f2e4), tertiary, tertiary-container, on-error-container and surface-variant, none of which exist in tailwind.config.js. The documented Debt chip (error_container + on_error_container) cannot be built. Decision: add the tokens or amend the doc.
8. Status chips: DESIGN.md §5 says Active/Paid = secondary-container. The code majority for active is bg-green-100 text-green-700 (8 maps). Decide before UX-21.
9. Error palette: DESIGN.md says error_container. The code majority is Tailwind red (bg-red-50 85 uses in 59 files, text-red-* 218), and danger buttons are bg-red-600 (~10) vs bg-error (2). Decide before UX-26 and UX-22.
10. Neutrals: DESIGN.md asks for on-surface / on-surface-variant / outline-variant. slate-* appears in 199 of 227 files (text-slate-500 480, text-slate-900 77 vs text-on-surface 417). Decide whether slate is accepted before UX-46 step 2.
11. DESIGN.md 'spacing-3 = 0.6rem' and the 'Ghost Input' (bottom border only, l.54) match no Tailwind token and nothing in the code; all inputs are fully bordered. Decision: drop or implement.
12. rounded-full is remapped to 0.75rem in tailwind.config.js, so large circles render as squircles. Neither doc says whether that is intended (UX-54). design-system.html only sets borderRadius.DEFAULT and has no type scale.

## All patterns

| ID | Issue | Sev | Area | Pattern | Code occurrences | Live |
|---|---|---|---|---|---|---|
| [UX-01](#ux-01) | #65 | High | Navigation | Nav surfaces ignore role guards and disagree on items and active state | 18 | seen |
| [UX-02](#ux-02) | #66 | High | Components, A11y/Feedback | Destructive actions: some fire with no confirm, the rest confirm four different ways | 16 | seen |
| [UX-03](#ux-03) | #67 | High | Components, A11y/Feedback, RTL/Mobile | Overlays bypass common/Modal: missing dialog semantics and stacked under BottomNav | 15 | seen |
| [UX-04](#ux-04) | #68 | High | A11y/Feedback | Mutations that fail silently | 7 | — |
| [UX-05](#ux-05) | #69 | High | RTL/Mobile | Toggle switches break in RTL | 5 | seen |
| [UX-06](#ux-06) | #70 | High | RTL/Mobile | Input adornments use physical sides: EGP overlaps the amount in RTL | 15 | seen |
| [UX-07](#ux-07) | #71 | High | RTL/Mobile | SlideToConfirm: chevron flips in RTL but the drag direction does not | 4 | — |
| [UX-08](#ux-08) | #72 | High | Tokens | LoadingSpinner size=lg is invisible (border-3 not generated) | 4 | not visible |
| [UX-09](#ux-09) | #74 | High | A11y/Feedback | Inline error banners not announced (no role=alert) | 25 | not visible |
| [UX-10](#ux-10) | #76 | High | A11y/Feedback | Form controls whose visible label is not associated | 23 | not visible |
| [UX-11](#ux-11) | #78 | High | A11y/Feedback | Low-contrast text-slate-400 on real text | 13 | — |
| [UX-12](#ux-12) | #80 | High | A11y/Feedback | Global toast: failing contrast, polite role and 3s timeout for errors | 3 | not visible |
| [UX-13](#ux-13) | #82 | High | RTL/Mobile, Components | Row action buttons hand-rolled, some visible only on hover | 7 | seen |
| [UX-14](#ux-14) | #83 | High | A11y/Feedback | Clickable divs, rows and sort headers with no keyboard access | 6 | — |
| [UX-15](#ux-15) | #84 | High | Components, A11y/Feedback | Search inputs hand-rolled: weak accessible name or no focus indicator | 8 | — |
| [UX-16](#ux-16) | #85 | High | Navigation | Tabs: several visual styles and two pages without tab semantics | 10 | seen |
| [UX-17](#ux-17) | #86 | High | Navigation, A11y/Feedback | Mobile More sheet focusable when closed, no focus management when open | 4 | seen |
| [UX-18](#ux-18) | #87 | High | Navigation | Desktop Sidebar: no aria-current, unlabeled nav, icon ligatures read aloud | 6 | seen |
| [UX-19](#ux-19) | #88 | High | Navigation | Every route has the same document title | 2 | — |
| [UX-20](#ux-20) | #89 | Medium | Components | Load-error states hand-rolled instead of ErrorState | 21 | seen |
| [UX-21](#ux-21) | #90 | Medium | Tokens | Same status, different chip colours across pages | 22 | seen |
| [UX-22](#ux-22) | #91 | Medium | Tokens, Components | Primary and danger buttons use six fills instead of secondary | 18 | seen |
| [UX-23](#ux-23) | #92 | Medium | Navigation, Components, Tokens | Page headers hand-rolled: h1 drift, fixed px-8 gutters, three max-widths | 20 | seen |
| [UX-24](#ux-24) | #93 | Medium | Components, A11y/Feedback | Empty states hand-rolled instead of EmptyState | 22 | seen |
| [UX-25](#ux-25) | #94 | Medium | Tokens | Standard blue and off-token teal/cyan for interactive state and focus rings | 15 | seen |
| [UX-26](#ux-26) | #95 | Medium | Tokens, A11y/Feedback | Error surfaces split between Tailwind red-* and the error tokens | 12 | — |
| [UX-27](#ux-27) | #96 | Medium | RTL/Mobile | Physical text-left/text-right instead of text-start/text-end | 15 | seen |
| [UX-28](#ux-28) | #97 | Medium | RTL/Mobile | Physical border-l/border-r dividers mis-draw in RTL | 12 | not visible |
| [UX-29](#ux-29) | #98 | Medium | Components, A11y/Feedback | Mutation success reported three ways: toast, inline banner, or nothing | 10 | seen |
| [UX-30](#ux-30) | #99 | Medium | A11y/Feedback | Validation errors only in a form-level banner, never on the field | 11 | seen |
| [UX-31](#ux-31) | #100 | Medium | Components | Inline spinners and pulse skeletons instead of LoadingSpinner/Skeleton | 13 | not visible |
| [UX-32](#ux-32) | #101 | Medium | Components | Raw <table> markup instead of DataTable | 9 | seen |
| [UX-33](#ux-33) | #102 | Low | Tokens | Card radius split between rounded-xl, rounded-lg and rounded-2xl | 10 | seen |
| [UX-34](#ux-34) | #103 | Medium | Navigation | Stacked sticky headers fight for top:0 | 14 | seen |
| [UX-35](#ux-35) | #104 | Medium | Navigation, RTL/Mobile | App shell and fixed chrome pinned to physical sides in RTL | 8 | seen |
| [UX-36](#ux-36) | #105 | Medium | Tokens | Lucide and Material Symbols mixed on the same page | 8 | seen |
| [UX-37](#ux-37) | #106 | Medium | Tokens | Field labels at arbitrary 9-11px uppercase | 6 | seen |
| [UX-38](#ux-38) | #107 | Medium | RTL/Mobile | Header action rows don't wrap at 390px, clipping buttons | 6 | seen |
| [UX-39](#ux-39) | #108 | Medium | Navigation | Inconsistent back navigation on detail pages | 6 | seen |
| [UX-40](#ux-40) | #109 | Medium | RTL/Mobile | Lucide directional and logout icons missing icon-flip-rtl | 5 | seen |
| [UX-41](#ux-41) | #110 | Medium | Navigation | TopNavbar renders on mobile; MobileTopBar only on Dashboard | 4 | seen |
| [UX-42](#ux-42) | #111 | Medium | Navigation | Dead /attendance route and silent redirects instead of not-found/access-denied | 4 | seen |
| [UX-43](#ux-43) | #112 | Medium | Components | Three different Group-by segmented selectors | 3 | — |
| [UX-44](#ux-44) | #113 | Medium | Components | Hand-rolled pagination in Settings tables | 3 | — |
| [UX-45](#ux-45) | #114 | Low | RTL/Mobile, Navigation | Physical margins/padding and space-x instead of logical spacing | 16 | — |
| [UX-46](#ux-46) | #115 | Low | Tokens | Neutral colours mix slate/gray with on-surface tokens | 7 | — |
| [UX-47](#ux-47) | #116 | Low | Tokens | rounded-[6px] and non-generated duration/scale classes | 8 | — |
| [UX-48](#ux-48) | #117 | Low | Components | Dead common components muddy which primitive is canonical | 8 | — |
| [UX-49](#ux-49) | #118 | Low | A11y/Feedback | Error text read from err.message instead of extractErrorMessage | 11 | — |
| [UX-50](#ux-50) | #119 | Low | Components | Modal footers hand-rolled instead of ModalFooter | 4 | not visible |
| [UX-51](#ux-51) | #120 | Low | Navigation | Mobile nav chrome uses raw slate/teal instead of Sidebar tokens | 7 | seen |
| [UX-52](#ux-52) | #121 | Low | Tokens | Hardcoded hex colours in charts and inline styles | 6 | — |
| [UX-53](#ux-53) | #122 | Low | Tokens | Material icon sizes written two ways and in many arbitrary steps | 5 | — |
| [UX-54](#ux-54) | #123 | Low | Tokens | rounded-full is 0.75rem, so large circles render as squircles | 5 | seen |
| [UX-55](#ux-55) | #124 | Low | Navigation | Breadcrumb is decorative only | 3 | seen |
| [UX-56](#ux-56) | #125 | Low | RTL/Mobile | font-mono/font-sans bypass the Arabic font stack on user text | 4 | not visible |
| [UX-57](#ux-57) | #134 | High | RTL/Mobile | App shell main lacks min-w-0: whole page scrolls horizontally at 390 and 1024 | — | new (runtime) |
| [UX-58](#ux-58) | #135 | High | Components | Raw i18n key 'buttons.delete' on destructive confirm buttons (course, student, parent delete) | — | new (runtime) |
| [UX-59](#ux-59) | #136 | High | Components | Groups first visit: 'All' shown selected while body says 'Select a view' and header says 'Groups (0)' | — | new (runtime) |
| [UX-60](#ux-60) | #137 | High | A11y/Feedback | Parent detail 'Children' always shows 'No students linked' (request 422s, error swallowed) | — | new (runtime) |
| [UX-61](#ux-61) | #138 | High | RTL/Mobile | LTR user content in RTL cards truncates from the start: names lose their first word | — | new (runtime) |
| [UX-62](#ux-62) | #139 | Medium | Navigation | Instructor pages call admin-only APIs (403s) and show admin-only actions | — | new (runtime) |
| [UX-63](#ux-63) | #140 | Medium | A11y/Feedback | Auth forms: empty submit gives no feedback, and focus indicators on inputs and button are nearly invisible | — | new (runtime) |
| [UX-64](#ux-64) | #141 | Medium | Components | Raw i18n key 'days.monday' shown in group schedule (EN and AR) | — | new (runtime) |
| [UX-65](#ux-65) | #142 | Medium | A11y/Feedback | Raw i18n key 'labels.searchPlaceholder' shown as search placeholder on Directory and Staff | — | new (runtime) |
| [UX-66](#ux-66) | #143 | Medium | Components | Group schedule time shows raw '14:00:00 - 15:30:00' while the title says '2:00 PM' | — | new (runtime) |
| [UX-67](#ux-67) | #144 | Medium | Navigation | At 1024x768 the sidebar hides Tasks, Notifications and Settings with no scroll cue | — | new (runtime) |
| [UX-68](#ux-68) | #145 | Medium | RTL/Mobile | Mixed numeral systems and currency labels on the same AR page | — | new (runtime) |
| [UX-69](#ux-69) | #146 | Medium | RTL/Mobile | Team member 'Pay' button spills outside its card (and outside the viewport in RTL) | — | new (runtime) |
| [UX-70](#ux-70) | #147 | Medium | Components | MetricsStripCards truncate tab labels at 1024; in RTL the ellipsis eats the start of English words | — | new (runtime) |
| [UX-71](#ux-71) | #148 | Low | Components | Student Overview tab leaves a blank two-thirds column | — | new (runtime) |
| [UX-72](#ux-72) | #149 | Low | Components | 4-column card grids at lg are too cramped beside the 256px sidebar | — | new (runtime) |
| [UX-73](#ux-73) | #150 | Low | Components | Course detail 'Estimated Duration' shows '~4' with no unit | — | new (runtime) |
| [UX-74](#ux-74) | #151 | Low | Tokens | Two input styles: underline-only fields in Settings vs boxed fields everywhere else | — | new (runtime) |
| [UX-75](#ux-75) | #152 | Low | Components | Reset-password invalid state: error icon sits inline next to the link instead of above it | — | new (runtime) |

*Live* column: **seen** means visible in the staging screenshots. **not visible** means that state was not reachable in the static capture; it does not mean the pattern is false. **new** means the pattern was found only at runtime.

## High severity

### UX-01

**Nav surfaces ignore role guards and disagree on items and active state** · #65 · Navigation

**Why it matters:** Instructors see Directory, Finance and New enrollment entry points that InstructorBlockedRoute bounces to /dashboard. The nav surfaces keep separate item lists and different isActive rules, so detail pages such as /students/:id highlight no item.

**Canonical:** Role-filtered nav as in Sidebar.tsx:64-78 and MobileNavSheet.tsx:61-71 (2 of 4 surfaces). Target is one shared nav config.

**Verified occurrences:**

- [src/components/layout/BottomNav.tsx:16](../../src/components/layout/BottomNav.tsx#L16): /directory (and /finance at 17) tab in PRIMARY_TABS for every role; both are InstructorBlockedRoute paths (App.tsx:113-116)
- [src/components/dashboard/TopNavbar.tsx:28](../../src/components/dashboard/TopNavbar.tsx#L28): New enrollment CTA navigates to /enrollments, no role check
- [src/components/dashboard/QuickActionsGrid.tsx:77](../../src/components/dashboard/QuickActionsGrid.tsx#L77): Finance quick action navigates to /finance unconditionally; rendered on DashboardPage:143
- [src/components/layout/Sidebar.tsx:53](../../src/components/layout/Sidebar.tsx#L53): prefix isActive; no /students item exists (student detail sits under /directory), so /students/:id highlights nothing

<details><summary>All 18 occurrences (from the scan)</summary>

- [src/components/layout/BottomNav.tsx:15](../../src/components/layout/BottomNav.tsx#L15): /directory primary tab shown to every role
- [src/components/layout/BottomNav.tsx:16](../../src/components/layout/BottomNav.tsx#L16): /finance primary tab shown to every role
- [src/components/dashboard/TopNavbar.tsx:27](../../src/components/dashboard/TopNavbar.tsx#L27): 'New enrollment' button goes to /enrollments with no role check. TopNavbar renders on 20 pages, including instructor-reachable Dashboard, Groups, GroupDetail, Courses, CourseDetail, Competitions, Certificates, Student/Parent/Team detail
- [src/components/dashboard/QuickActionsGrid.tsx:76](../../src/components/dashboard/QuickActionsGrid.tsx#L76): Finance quick action, rendered unconditionally at DashboardPage.tsx:143
- [src/components/dashboard/QuickActionsGrid.tsx:91](../../src/components/dashboard/QuickActionsGrid.tsx#L91): Reports quick action, no role check
- [src/components/dashboard/MobileDashboardFAB.tsx:52](../../src/components/dashboard/MobileDashboardFAB.tsx#L52): FAB action navigates to /directory
- [src/components/dashboard/MobileDashboardFAB.tsx:65](../../src/components/dashboard/MobileDashboardFAB.tsx#L65): FAB action navigates to /finance
- [src/pages/StudentDetailPage.tsx:317](../../src/pages/StudentDetailPage.tsx#L317): backLink="/directory". Instructors reach this page from HistoryTab.tsx:65, so their back link redirects to the dashboard
- [src/pages/StudentDetailPage.tsx:267](../../src/pages/StudentDetailPage.tsx#L267): Error-state back button also goes to /directory
- [src/pages/ParentDetailPage.tsx:136](../../src/pages/ParentDetailPage.tsx#L136): Back button goes to /directory
- [src/pages/ParentDetailPage.tsx:118](../../src/pages/ParentDetailPage.tsx#L118): Error-state back button goes to /directory
- [src/components/layout/Sidebar.tsx:41](../../src/components/layout/Sidebar.tsx#L41): /capabilities commented out on desktop
- [src/components/layout/MobileNavSheet.tsx:26](../../src/components/layout/MobileNavSheet.tsx#L26): /capabilities shown to all roles on mobile
- [src/components/layout/Sidebar.tsx:65](../../src/components/layout/Sidebar.tsx#L65): Instructor allowlist includes /students, /parents, /attendance and /capabilities, which have no nav item; it diverges from MobileNavSheet.tsx:62
- [src/components/layout/Sidebar.tsx:53](../../src/components/layout/Sidebar.tsx#L53): isActive uses a prefix match, so /students/:id and /parents/:id don't light Directory and /teams/:id doesn't light Competitions
- [src/components/layout/BottomNav.tsx:25](../../src/components/layout/BottomNav.tsx#L25): isMoreActive is true on /students/:id and /parents/:id, though Directory is a primary tab
- [src/components/layout/MobileNavSheet.tsx:58](../../src/components/layout/MobileNavSheet.tsx#L58): Third isActive variant (no dashboard special case)
- [src/pages/StudentDetailPage.tsx:279](../../src/pages/StudentDetailPage.tsx#L279): Breadcrumb says Directory while no nav item is active

</details>

**Fix:** Create src/components/layout/nav.ts with NAV_ITEMS {path, icon, labelKey, roles, matches[]}, canAccess(path, role) mirroring the App.tsx guards, and one isActive(). Use it in Sidebar, BottomNav, MobileNavSheet, the TopNavbar CTA, QuickActionsGrid, MobileDashboardFAB and the student/parent back targets.

**Live check:**

- *confirmed visually* (nav-roles): Instructor dashboard at 1440 shows four CTAs that redirect to /dashboard: Quick Register, Create Payment, Quick Reports and the TopNavbar New Enrollment. At 390 the BottomNav shows the Directory and Finance tabs. On /students/:id the instructor sees 'Back to Directory', a 'Directory' breadcrumb and a Payments tab, all leading to blocked areas. The manifest confirms 8 routes redirect to /dashboard. Active-state drift: /teams/:id highlights no sidebar item although the breadcrumb says Competitions; on /students/:id at 390 the 'More' tab is active instead of Directory. Item-set drift: Capabilities is in the mobile More sheet but not in the desktop sidebar (Sidebar.tsx:41 has it commented out). The instructor sidebar itself is correctly filtered. Evidence: [instructor_a/1440/en/dashboard.png](evidence/instructor_a/1440/en/dashboard.jpg), [instructor_a/390/en/dashboard.png](evidence/instructor_a/390/en/dashboard.jpg), [instructor_a/1440/en/students_id.png](evidence/instructor_a/1440/en/students_id.jpg), [admin/1440/en/teams_id.png](evidence/admin/1440/en/teams_id.jpg), [admin/390/en/students_id.png](evidence/admin/390/en/students_id.jpg), [admin/390/en/_nav_more_sheet.png](evidence/admin/390/en/_nav_more_sheet.jpg)
- *confirmed visually* (mobile-390): The instructor BottomNav shows Directory and Finance. The manifest shows both routes redirect the instructor to /dashboard, so these tabs are dead ends.
- *confirmed visually* (tablet-1024): Instructor sees the TopNavbar 'New Enrollment' CTA, plus Quick Register, Create Payment and Quick Reports dashboard cards. All of them lead to routes that bounce the instructor to /dashboard (manifest: /enrollments, /finance, /reports finalUrl=/dashboard). The Sidebar itself is role-filtered correctly. Evidence: [instructor_a/1024/en/dashboard.png](evidence/instructor_a/1024/en/dashboard.jpg), [instructor_a/1024/en/teams_id.png](evidence/instructor_a/1024/en/teams_id.jpg)
- *confirmed visually* (a11y-feedback-public): The instructor sidebar is filtered correctly, but the same instructor dashboard still shows the 'New Enrollment' button in the TopNavbar and the 'Create Payment' and 'Quick Reports' quick actions. All three lead to InstructorBlockedRoute paths (/enrollments, /finance, /reports). 'New Enrollment' also appears on every instructor page. Evidence: [instructor_a/1440/en/_focus_tab3.png](evidence/instructor_a/1440/en/_focus_tab3.jpg), [instructor_a/1440/en/groups.png](evidence/instructor_a/1440/en/groups.jpg), [instructor_a/1440/en/teams_id.png](evidence/instructor_a/1440/en/teams_id.jpg)

### UX-02

**Destructive actions: some fire with no confirm, the rest confirm four different ways** · #66 · Components, A11y/Feedback

**Why it matters:** Removing a team member, unlinking a parent and deleting a notification recipient happen in one click with no undo. Other deletes use a native confirm(), a Modal with a hand-made footer, a raw overlay, or ConfirmDialog.

**Canonical:** common/ConfirmDialog variant=danger (role=alertdialog), used in 9 files (11 <ConfirmDialog> usages).

**Verified occurrences:**

- [src/pages/TeamDetailPage.tsx:404](../../src/pages/TeamDetailPage.tsx#L404): remove member, handleRemoveMember (183) calls removeMember directly, no confirm
- [src/components/crm/LinkParentModal.tsx:191](../../src/components/crm/LinkParentModal.tsx#L191): unlink parent, handleUnlinkParent (83) has no confirm
- [src/components/notifications/tabs/AdminSettingsTab.tsx:250](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L250): deleteRecipient.mutate on click, no confirm
- [src/components/tasks/SubtaskChecklist.tsx:31](../../src/components/tasks/SubtaskChecklist.tsx#L31): window.confirm with hardcoded English text
- [src/components/tasks/CommentsFeed.tsx:28](../../src/components/tasks/CommentsFeed.tsx#L28): window.confirm
- [src/pages/StudentDetailPage.tsx:361](../../src/pages/StudentDetailPage.tsx#L361): delete confirm built from Modal

<details><summary>All 16 occurrences (from the scan)</summary>

- [src/components/notifications/tabs/AdminSettingsTab.tsx:250](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L250): onClick={() => deleteRecipient.mutate(recipient.id)}: deletes with no confirm
- [src/pages/TeamDetailPage.tsx:404](../../src/pages/TeamDetailPage.tsx#L404): onClick={() => handleRemoveMember(member)} → removeMember() at :186 with no confirm
- [src/components/crm/LinkParentModal.tsx:191](../../src/components/crm/LinkParentModal.tsx#L191): unlink parent: handleUnlinkParent (:83) calls the API right away
- [src/components/tasks/SubtaskChecklist.tsx:31](../../src/components/tasks/SubtaskChecklist.tsx#L31): window.confirm('Delete this subtask?')
- [src/components/tasks/CommentsFeed.tsx:28](../../src/components/tasks/CommentsFeed.tsx#L28): window.confirm(t('comments.delete_confirm'))
- [src/pages/StudentDetailPage.tsx:361](../../src/pages/StudentDetailPage.tsx#L361): soft-delete confirm built from generic <Modal> (also hard delete at :423)
- [src/pages/ParentDetailPage.tsx:271](../../src/pages/ParentDetailPage.tsx#L271): delete confirm built from <Modal>
- [src/pages/TeamDetailPage.tsx:531](../../src/pages/TeamDetailPage.tsx#L531): delete team confirm built from <Modal>
- [src/pages/CompetitionDetailPage.tsx:359](../../src/pages/CompetitionDetailPage.tsx#L359): delete confirm built from <Modal>
- [src/pages/CompetitionsPage.tsx:156](../../src/pages/CompetitionsPage.tsx#L156): delete confirm built from <Modal>
- [src/pages/StaffPage.tsx:337](../../src/pages/StaffPage.tsx#L337): generic confirmAction <Modal> (delete/restore)
- [src/components/settings/UsersTab.tsx:653](../../src/components/settings/UsersTab.tsx#L653): hand-rolled fixed-inset deactivate confirm div
- [src/components/settings/SessionsActivityTab.tsx:135](../../src/components/settings/SessionsActivityTab.tsx#L135): hand-rolled fixed-inset logout-all confirm div
- [src/pages/StudentDetailPage.tsx:397](../../src/pages/StudentDetailPage.tsx#L397): restore confirm = Modal + footer
- [src/pages/StudentDetailPage.tsx:428](../../src/pages/StudentDetailPage.tsx#L428): hard-delete confirm = Modal + footer
- [src/components/finance/CreateReceiptPanel.tsx:599](../../src/components/finance/CreateReceiptPanel.tsx#L599): payment confirm as raw overlay

</details>

**Fix:** Put every destructive action behind <ConfirmDialog variant="danger" disabled={isPending}>. Add confirms where none exist. Replace the 2 window.confirm calls, the Modal+footer confirms and the raw-overlay confirms. Add a 'success' variant for the StaffPage restore.

**Live check:**

- *not visible* (components-tokens): Only one confirm dialog was captured (course delete, ConfirmDialog), so the four different confirm approaches cannot be compared from screenshots. That one dialog has its own bug (raw key, see new findings).
- *confirmed visually* (gap capture (orchestrator)): On /teams/:id one click on the remove-member icon fires the DELETE at once, with no confirmation dialog. The audit aborted the write, so the only feedback is the "Unable to connect…" banner. Evidence: [gaps/ux02_team_before_remove_en.png](evidence/gaps/ux02_team_before_remove_en.jpg), [gaps/ux02_team_after_remove_click_en.png](evidence/gaps/ux02_team_after_remove_click_en.jpg)

### UX-03

**Overlays bypass common/Modal: missing dialog semantics and stacked under BottomNav** · #67 · Components, A11y/Feedback, RTL/Mobile

**Why it matters:** Hand-rolled overlays pick their own styling, and several lack a dialog role, Escape or a focus trap. Modal, ConfirmDialog and most overlays sit at z-50, level with the BottomNav, so on mobile it can cover their Save/Confirm footers.

**Canonical:** common/Modal.tsx (17 importing files: dialog role, trap, Escape, focus restore). AGENTS.md section 5 says z-[60]; only 2 fixed-inset overlays use z-[60] (3 more use z-[70]).

**Verified occurrences:**

- [src/components/finance/CreateReceiptPanel.tsx:598](../../src/components/finance/CreateReceiptPanel.tsx#L598): payment confirm overlay: no role, Escape or trap (it is z-[70], so it does sit above BottomNav)
- [src/components/finance/ReceiptDetailPanel.tsx:27](../../src/components/finance/ReceiptDetailPanel.tsx#L27): has role=dialog/aria-modal, but no Escape and no focus trap; root z-50
- [src/components/common/Modal.tsx:73](../../src/components/common/Modal.tsx#L73): shared root z-50
- [src/components/tasks/TaskDetailDrawer.tsx:77](../../src/components/tasks/TaskDetailDrawer.tsx#L77): backdrop z-40, below BottomNav z-50

<details><summary>All 15 occurrences (from the scan)</summary>

- [src/components/finance/CreateReceiptPanel.tsx:599](../../src/components/finance/CreateReceiptPanel.tsx#L599): payment confirm overlay z-[70], bg-black/60, rounded-2xl; no role/aria-modal/Escape/focus trap (a11y failure)
- [src/components/finance/ReceiptDetailPanel.tsx:27](../../src/components/finance/ReceiptDetailPanel.tsx#L27): bg-black/40, rounded-2xl; has role=dialog but no Escape and no focus trap
- [src/components/groups/detail/EditGroupDialog.tsx:115](../../src/components/groups/detail/EditGroupDialog.tsx#L115): own shell: bg-slate-900/40, bg-surface, re-implements focus trap at :63-79
- [src/components/groups/detail/EditGroupLevelDialog.tsx:151](../../src/components/groups/detail/EditGroupLevelDialog.tsx#L151): same copy-pasted shell and focus trap (:119-134)
- [src/components/groups/detail/ProgressLevelDialog.tsx:130](../../src/components/groups/detail/ProgressLevelDialog.tsx#L130): same copy-pasted shell and focus trap (:100-115)
- [src/components/settings/UsersTab.tsx:238](../../src/components/settings/UsersTab.tsx#L238): Invite-sent overlay, rounded-[6px] shadow-sm, no header/close X
- [src/components/settings/UsersTab.tsx:254](../../src/components/settings/UsersTab.tsx#L254): Invite-user overlay
- [src/components/settings/UsersTab.tsx:545](../../src/components/settings/UsersTab.tsx#L545): Create-user overlay, Escape only via onKeyDown on overlay
- [src/components/settings/UsersTab.tsx:619](../../src/components/settings/UsersTab.tsx#L619): Reset-password overlay
- [src/components/settings/SessionsActivityTab.tsx:136](../../src/components/settings/SessionsActivityTab.tsx#L136): Logout-all overlay, own focus trap at :23-42
- [src/components/tasks/CreateTaskModal.tsx:118](../../src/components/tasks/CreateTaskModal.tsx#L118): own z-[55]/z-[60] shell (AGENTS.md documents the z-[60] layering, but the panel styling still diverges from Modal)
- [src/components/common/Modal.tsx:73](../../src/components/common/Modal.tsx#L73): shared Modal root z-50 (used by about 29 files)
- [src/components/common/ConfirmDialog.tsx:90](../../src/components/common/ConfirmDialog.tsx#L90): z-50 confirm dialog
- [src/components/tasks/TaskDetailDrawer.tsx:77](../../src/components/tasks/TaskDetailDrawer.tsx#L77): backdrop z-40, below BottomNav
- [src/components/tasks/TaskDetailDrawer.tsx:89](../../src/components/tasks/TaskDetailDrawer.tsx#L89): full-width drawer z-50 on mobile, bottom covered by BottomNav

</details>

**Fix:** Raise the Modal.tsx and ConfirmDialog.tsx roots and the TaskDetailDrawer to z-[60]. Port EditGroupDialog, EditGroupLevelDialog, ProgressLevelDialog, ReceiptDetailPanel and the UsersTab/SessionsActivityTab overlays to <Modal>, deleting their per-file focus traps. Add a closeDisabled prop to Modal. Make the payment confirm a ConfirmDialog.

**Live check:**

- *not visible* (mobile-390): All three 390 flow shots are byte-identical captures of /enrollments with no dialog open. The capture script did not navigate or open the dialogs, so no overlay can be checked against BottomNav in this slice.
- *not visible* (components-tokens): All 11 *_dialog.png files are byte-identical (same md5): each shows the Enrollments page, not a dialog. The capture clicked the global 'New Enrollment' button. Only course_delete_confirm.png shows a real modal.
- *confirmed visually* (flows (orchestrator)): At 390 the Create Course modal is laid out partly off-screen (see UX-57), and its submit button is covered by the modal backdrop. Playwright reports "<div class=absolute inset-0 bg-black/50 backdrop-blur-sm> intercepts pointer events". Evidence: [flows/390/en/courses_dialog_viewport.png](evidence/flows/390/en/courses_dialog_viewport.jpg)
- *confirmed visually* (gap capture (orchestrator)): At 390 (viewport shots) the BottomNav (z-50) is painted over the bottom of the Add Employee modal, so its footer and submit are hidden. Create Course and Create Competition render partly off-screen with their footer cut (UX-57). Create Task fits. Evidence: [gaps/ux03_mobile_dialog_staff.png](evidence/gaps/ux03_mobile_dialog_staff.jpg), [gaps/ux03_mobile_dialog_courses.png](evidence/gaps/ux03_mobile_dialog_courses.jpg), [gaps/ux03_mobile_dialog_competitions.png](evidence/gaps/ux03_mobile_dialog_competitions.jpg), [gaps/ux03_mobile_dialog_tasks.png](evidence/gaps/ux03_mobile_dialog_tasks.jpg)

**Verifier notes:** Modal has 17 importing files by grep, not 29. CreateReceiptPanel's overlay starts at 598, not 599, and it is z-[70], so it is not hidden by BottomNav; the semantics gap is still real. ReceiptDetailPanel does have role=dialog, so only the Escape and focus-trap claims hold. A same-z-index sibling stacks by DOM order, so whether BottomNav actually covers Modal needs the screenshot. The '3 of 15' figure is really 2 at z-[60] plus 3 at z-[70].

### UX-04

**Mutations that fail silently** · #68 · A11y/Feedback

**Why it matters:** When a subtask, comment, time log, task status or notification recipient change fails, the user sees nothing. The recipient modal closes before the save resolves, so the typed input is lost.

**Canonical:** showToast(... extractErrorMessage(err) ..., 'error') in about 13 files; the modal stays open until success (EditEnrollmentModal.tsx:63-66 awaits the mutation and then calls onClose).

**Verified occurrences:**

- [src/components/tasks/SubtaskChecklist.tsx:25](../../src/components/tasks/SubtaskChecklist.tsx#L25): addMutation onSuccess only; toggle (20) and delete also have no error handling
- [src/components/tasks/TaskDetailDrawer.tsx:71](../../src/components/tasks/TaskDetailDrawer.tsx#L71): status change, no onError
- [src/components/notifications/tabs/AdminSettingsTab.tsx:277](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L277): setIsRecipientModalOpen(false) runs right after mutate(), before the result
- [src/hooks/useTasks.ts:34](../../src/hooks/useTasks.ts#L34): 8 useMutation hooks (34-107), none with onError

<details><summary>All 7 occurrences (from the scan)</summary>

- [src/components/tasks/SubtaskChecklist.tsx:25](../../src/components/tasks/SubtaskChecklist.tsx#L25): addMutation.mutate with only onSuccess; toggle (:20) and delete (:32) have no error handling and no error UI
- [src/components/tasks/CommentsFeed.tsx:22](../../src/components/tasks/CommentsFeed.tsx#L22): add comment: onSuccess only; delete (:29) has no error handling
- [src/components/tasks/TimeLogPanel.tsx:24](../../src/components/tasks/TimeLogPanel.tsx#L24): add time log: onSuccess only, no error display
- [src/components/tasks/TaskDetailDrawer.tsx:70](../../src/components/tasks/TaskDetailDrawer.tsx#L70): status change updateMutation.mutate has no error handling
- [src/components/notifications/tabs/AdminSettingsTab.tsx:277](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L277): setIsRecipientModalOpen(false) runs right after update/addRecipient.mutate (:273/:275); failure is silent and the form input is lost
- [src/components/notifications/tabs/AdminSettingsTab.tsx:250](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L250): deleteRecipient.mutate has no error handling (and no confirmation)
- [src/hooks/useTasks.ts:34](../../src/hooks/useTasks.ts#L34): all 8 useMutation hooks (:34-:107) define no onError, so components get no fallback

</details>

**Fix:** Add a MutationCache onError in src/lib/queryClient.ts that toasts extractErrorMessage(err) unless meta.silent is set. In AdminSettingsTab, close the modal only in onSuccess.

**Live check:** not covered by the capture (expected: code-only (needs a forced failure); /tasks drawer, /notifications admin settings)

### UX-05

**Toggle switches break in RTL** · #69 · RTL/Mobile

**Why it matters:** In Arabic the switch knob starts on the ON side and slides out of the track when switched on. Two of these switches set the substitute instructor and enrollment migration, so a misread state leads to a wrong action.

**Canonical:** AGENTS.md section 2 logical layout; 0 of 5 switches are RTL-safe (no rtl: variants anywhere in src).

**Verified occurrences:**

- [src/components/groups/detail/AddSessionDialog.tsx:413](../../src/components/groups/detail/AddSessionDialog.tsx#L413): translate-x-5 knob
- [src/components/attendance/EditSessionModal.tsx:320](../../src/components/attendance/EditSessionModal.tsx#L320): translate-x-5 knob
- [src/components/groups/detail/ProgressLevelDialog.tsx:345](../../src/components/groups/detail/ProgressLevelDialog.tsx#L345): translate-x-4 knob (auto_migrate_enrollments)
- [src/components/groups/detail/ProgressLevelDialog.tsx:377](../../src/components/groups/detail/ProgressLevelDialog.tsx#L377): translate-x-4 knob (complete_current_level)
- [src/components/notifications/tabs/AdminSettingsTab.tsx:158](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L158): peer-checked:after:translate-x-full with after:left-[2px], not mirrored

**Fix:** Extract one <Switch> (after:start-[2px] with rtl:-translate-x-*) and use it in all 5 places, or add rtl:-translate-x-N next to each translate-x-N.

**Live check:**

- *not visible* (rtl-1440): The Add Session and Progress Level dialogs were not captured. The /notifications preference toggles render intact in AR: the knob stays inside the track. The ON state still puts the knob on the physical right, so it is not mirrored, but the switch does not look broken. Evidence: [admin/1440/ar/notifications.png](evidence/admin/1440/ar/notifications.jpg)
- *confirmed visually* (gap capture (orchestrator)): Refines the code finding. In AR the Notifications (AdminSettingsTab) toggles keep the knob inside the track, but they are not mirrored: "on" still puts the knob on the physical right, the same as EN. The claimed knob-escape applies to the translate-x-5/4 switches in AddSessionDialog, EditSessionModal and ProgressLevelDialog, which the capture could not open ("Add Session" was not reachable on the first group). Evidence: [gaps/ux05_notifications_toggles_ar.png](evidence/gaps/ux05_notifications_toggles_ar.jpg), [gaps/ux05_notifications_toggles_en.png](evidence/gaps/ux05_notifications_toggles_en.jpg)

### UX-06

**Input adornments use physical sides: EGP overlaps the amount in RTL** · #70 · RTL/Mobile

**Why it matters:** On the receipt form the EGP label is pinned right while the padding is logical (pe-12), so in Arabic it sits over the amount being charged. More inputs put icons, suffixes and the password eye on physical sides.

**Canonical:** start-N/end-N with ps-N/pe-N, used by adornments in StudentCombobox, GroupCombobox and ModifyEnrollmentPanel.

**Verified occurrences:**

- [src/components/finance/CreateReceiptPanel.tsx:445](../../src/components/finance/CreateReceiptPanel.tsx#L445): currency span right-3.5 vs input pe-12 (435)
- [src/components/finance/CreateReceiptPanel.tsx:486](../../src/components/finance/CreateReceiptPanel.tsx#L486): EGP right-3.5 vs input pe-12 (484)
- [src/pages/LoginPage.tsx:172](../../src/pages/LoginPage.tsx#L172): password eye right-2.5
- [src/components/enrollments/EditEnrollmentModal.tsx:108](../../src/components/enrollments/EditEnrollmentModal.tsx#L108): EGP right-3 with pl-3 pr-10 (106); consistent physical, so no overlap, but not mirrored in RTL

<details><summary>All 15 occurrences (from the scan)</summary>

- [src/components/finance/CreateReceiptPanel.tsx:445](../../src/components/finance/CreateReceiptPanel.tsx#L445): currency label right-3.5 vs input pe-12 at :435
- [src/components/finance/CreateReceiptPanel.tsx:486](../../src/components/finance/CreateReceiptPanel.tsx#L486): EGP label right-3.5 vs input pe-12 at :484
- [src/pages/LoginPage.tsx:172](../../src/pages/LoginPage.tsx#L172): password eye right-2.5 with pr-10 at :166
- [src/components/crm/WaitingListPanel.tsx:88](../../src/components/crm/WaitingListPanel.tsx#L88): search left-3 with pl-10 pr-4 at :95
- [src/components/crm/ParentSearchDropdown.tsx:133](../../src/components/crm/ParentSearchDropdown.tsx#L133): search left-3 with pl-10 pr-4 at :142; spinner right-3 at :149
- [src/components/courses/CoursesHeader.tsx:31](../../src/components/courses/CoursesHeader.tsx#L31): search left-3 with pl-10 pr-4 at :39
- [src/components/directory/AdvancedSearchPanel.tsx:183](../../src/components/directory/AdvancedSearchPanel.tsx#L183): icon left-3 with pl-9 at :181
- [src/components/notifications/tabs/LogsTab.tsx:220](../../src/components/notifications/tabs/LogsTab.tsx#L220): search left-2 with pl-8 pr-3 at :229
- [src/components/staff/InstructorCombobox.tsx:164](../../src/components/staff/InstructorCombobox.tsx#L164): search left-3.5 / clear right-3.5 (:185); padding is logical and symmetric, so only un-mirrored
- [src/components/enrollments/EditEnrollmentModal.tsx:108](../../src/components/enrollments/EditEnrollmentModal.tsx#L108): EGP right-3 with pl-3 pr-10 at :106 (also :124/:126)
- [src/components/common/DualNumberInput.tsx:40](../../src/components/common/DualNumberInput.tsx#L40): unit right-2 (also :56)
- [src/components/finance/UnpaidEnrollmentsFilters.tsx:63](../../src/components/finance/UnpaidEnrollmentsFilters.tsx#L63): EGP right-2
- [src/components/certificates/CertificateForm.tsx:334](../../src/components/certificates/CertificateForm.tsx#L334): spinner right-2
- [src/pages/TeamDetailPage.tsx:686](../../src/pages/TeamDetailPage.tsx#L686): spinner right-3
- [src/components/crm/LogActivityModal.tsx:410](../../src/components/crm/LogActivityModal.tsx#L410): select loading spinner right-8 (also 434, 458, 485, 512); in RTL the native select arrow moves to the left, so the spinner lands on the selected text

</details>

**Fix:** Mechanical swap on the listed lines: right-N→end-N, left-N→start-N, pl→ps, pr→pe. Start with CreateReceiptPanel:445/486.

**Live check:**

- *not visible* (rtl-1440): No create-receipt form with a typed amount appears in this slice. The amount inputs on Enrollments have no adornment and show no overlap. Evidence: [admin/1440/ar/enrollments.png](evidence/admin/1440/ar/enrollments.jpg)
- *confirmed visually* (gap capture (orchestrator)): On /login in AR, with a password typed, the right-aligned password dots run into the eye toggle, which stays at the physical right (right-2.5). In EN there is a clear gap. Evidence: [gaps/ux06_login_password_eye_ar.png](evidence/gaps/ux06_login_password_eye_ar.jpg), [gaps/ux06_login_password_eye_en.png](evidence/gaps/ux06_login_password_eye_en.jpg)

### UX-07

**SlideToConfirm: chevron flips in RTL but the drag direction does not** · #71 · RTL/Mobile

**Why it matters:** In Arabic the payment slider's arrow points left, but only a left-to-right drag works, so users are told to swipe the wrong way to confirm a payment.

**Canonical:** Icon direction must match the movement.

**Verified occurrences:**

- [src/components/finance/CreateReceipt/SlideToConfirm.tsx:107](../../src/components/finance/CreateReceipt/SlideToConfirm.tsx#L107): chevron_right with icon-flip-rtl
- [src/components/finance/CreateReceipt/SlideToConfirm.tsx:89](../../src/components/finance/CreateReceipt/SlideToConfirm.tsx#L89): fill left-0
- [src/components/finance/CreateReceipt/SlideToConfirm.tsx:98](../../src/components/finance/CreateReceipt/SlideToConfirm.tsx#L98): translateX(dragX) always positive
- [src/components/finance/CreateReceiptPanel.tsx:667](../../src/components/finance/CreateReceiptPanel.tsx#L667): only production consumer

**Fix:** Smallest fix: remove icon-flip-rtl at SlideToConfirm.tsx:107. Fuller fix: mirror the fill, the handle and the sign of dragX using direction from settingsStore.

**Live check:** not covered by the capture (expected: /finance create receipt slider, admin, 390+1440, ar)

### UX-08

**LoadingSpinner size=lg is invisible (border-3 not generated)** · #72 · Tokens

**Why it matters:** Tailwind v3 does not generate border-3 and the config adds no borderWidth. Preflight sets the border width to 0, so the large spinner draws nothing. Every lazy route load and the student payments views show a blank area and look frozen.

**Canonical:** Border widths that exist: border-2 or border-4.

**Verified occurrences:**

- [src/components/common/LoadingSpinner.tsx:10](../../src/components/common/LoadingSpinner.tsx#L10): lg uses border-3
- [src/App.tsx:82](../../src/App.tsx#L82): Suspense fallback lg spinner
- [src/components/student/PaymentsTab.tsx:181](../../src/components/student/PaymentsTab.tsx#L181): lg spinner
- [src/components/student/PaymentDetailsDialog.tsx:98](../../src/components/student/PaymentDetailsDialog.tsx#L98): lg spinner

**Fix:** Change border-3 to border-4 at LoadingSpinner.tsx:10.

**Live check:**

- *not visible* (components-tokens): Every capture was taken after the page settled, so no loading states appear.
- *not visible* (gap capture (orchestrator)): Capture attempt failed: the "Payments" locator hit a different control, so the delayed-payments spinner was not reached. The code finding (border-3 is not a Tailwind v3 class) stands.

### UX-09

**Inline error banners not announced (no role=alert)** · #74 · A11y/Feedback

**Why it matters:** After a failed submit the error shows visually, but screen readers never announce it, so blind users don't know the save failed (WCAG 4.1.3).

**Canonical:** role=alert as in LoginPage.tsx:118, GroupsPage.tsx:294, GroupForm.tsx:128 (22 role=alert in src).

**Verified occurrences:**

- [src/components/certificates/CertificateForm.tsx:320](../../src/components/certificates/CertificateForm.tsx#L320): no role
- [src/components/courses/CourseForm.tsx:101](../../src/components/courses/CourseForm.tsx#L101): no role; icon also lacks aria-hidden
- [src/pages/TeamDetailPage.tsx:376](../../src/pages/TeamDetailPage.tsx#L376): 6 error blocks (310, 375, 560, 595, 660, 802), none with a role
- [src/pages/StaffPage.tsx:176](../../src/pages/StaffPage.tsx#L176): uses common/ErrorState, which has no role; fix ErrorState itself

<details><summary>All 25 occurrences (from the scan)</summary>

- [src/components/certificates/CertificateForm.tsx:320](../../src/components/certificates/CertificateForm.tsx#L320): no role
- [src/components/competitions/CompetitionForm.tsx:68](../../src/components/competitions/CompetitionForm.tsx#L68): no role
- [src/components/competitions/TeamRegistrationModal.tsx:147](../../src/components/competitions/TeamRegistrationModal.tsx#L147): no role
- [src/components/courses/CourseForm.tsx:101](../../src/components/courses/CourseForm.tsx#L101): no role
- [src/components/crm/LinkParentModal.tsx:107](../../src/components/crm/LinkParentModal.tsx#L107): no role
- [src/components/crm/ParentForm.tsx:64](../../src/components/crm/ParentForm.tsx#L64): no role
- [src/components/crm/StudentForm.tsx:123](../../src/components/crm/StudentForm.tsx#L123): no role
- [src/components/enrollments/EditEnrollmentModal.tsx:79](../../src/components/enrollments/EditEnrollmentModal.tsx#L79): no role
- [src/components/enrollments/ModifyEnrollmentPanel.tsx:224](../../src/components/enrollments/ModifyEnrollmentPanel.tsx#L224): no role
- [src/components/finance/PaymentMethodPills.tsx:61](../../src/components/finance/PaymentMethodPills.tsx#L61): no role
- [src/components/finance/TodayReceiptsList.tsx:182](../../src/components/finance/TodayReceiptsList.tsx#L182): no role
- [src/components/groups/detail/AddSessionDialog.tsx:315](../../src/components/groups/detail/AddSessionDialog.tsx#L315): no role
- [src/components/notifications/tabs/AdminSettingsTab.tsx:110](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L110): no role
- [src/components/reports/molecules/ReportEmailSender.tsx:86](../../src/components/reports/molecules/ReportEmailSender.tsx#L86): no role
- [src/components/staff/CreateAccountModal.tsx:95](../../src/components/staff/CreateAccountModal.tsx#L95): no role
- [src/components/staff/EmployeeForm.tsx:156](../../src/components/staff/EmployeeForm.tsx#L156): no role
- [src/components/teams/TeamEditModal.tsx:69](../../src/components/teams/TeamEditModal.tsx#L69): no role
- [src/pages/CompetitionDetailPage.tsx:392](../../src/pages/CompetitionDetailPage.tsx#L392): deleteError, no role
- [src/pages/CompetitionEditPage.tsx:70](../../src/pages/CompetitionEditPage.tsx#L70): saveError, no role
- [src/pages/CompetitionsPage.tsx:189](../../src/pages/CompetitionsPage.tsx#L189): deleteError, no role
- [src/pages/CourseDetailPage.tsx:245](../../src/pages/CourseDetailPage.tsx#L245): mutationError, no role
- [src/pages/CoursesPage.tsx:165](../../src/pages/CoursesPage.tsx#L165): mutationError, no role
- [src/pages/TeamDetailPage.tsx:376](../../src/pages/TeamDetailPage.tsx#L376): removeError; also :561 deleteError, :596 addMemberError, :661 payError, :803 refundError, none with a role
- [src/pages/FinancePage.tsx:133](../../src/pages/FinancePage.tsx#L133): no role
- [src/pages/StaffPage.tsx:175](../../src/pages/StaffPage.tsx#L175): no role

</details>

**Fix:** Create common/FormError({message}) with role=alert and the error-token styling (UX-26), then swap it into every {error && <div>} block. Add role=alert to ErrorState.

**Live check:**

- *not visible* (a11y-feedback-public): No error banner renders on the auth pages in these captures. LoginPage's banners already have role=alert (lines 118, 126). Evidence: [public/1440/en/login_empty_submit.png](evidence/public/1440/en/login_empty_submit.jpg)

### UX-10

**Form controls whose visible label is not associated** · #76 · A11y/Feedback

**Why it matters:** Many controls have a sibling label with no htmlFor/id, or only a placeholder. Screen readers announce them as 'edit text', and clicking the label does nothing.

**Canonical:** <label htmlFor> + id, or aria-label (htmlFor appears in 35 files).

**Verified occurrences:**

- [src/components/crm/LogActivityModal.tsx:288](../../src/components/crm/LogActivityModal.tsx#L288): 13 controls, 0 htmlFor in file
- [src/components/staff/EmployeeForm/PersonalInfoSection.tsx:27](../../src/components/staff/EmployeeForm/PersonalInfoSection.tsx#L27): 6 of 7 controls unassociated (only is_graduate has id)
- [src/components/enrollments/EnrollPanel.tsx:227](../../src/components/enrollments/EnrollPanel.tsx#L227): 3 controls, 0 htmlFor/aria-label
- [src/components/crm/LogActivityModal.tsx:557](../../src/components/crm/LogActivityModal.tsx#L557): icon-only Trash2 button, no aria-label

<details><summary>All 23 occurrences (from the scan)</summary>

- [src/components/staff/EmployeeForm/PersonalInfoSection.tsx:27](../../src/components/staff/EmployeeForm/PersonalInfoSection.tsx#L27): label at :24 not associated; same for :41, :59, :73, :89, :100
- [src/components/staff/EmployeeForm/WorkSettingsSection.tsx:33](../../src/components/staff/EmployeeForm/WorkSettingsSection.tsx#L33): also :47 select, :66, :82
- [src/components/staff/CreateAccountModal.tsx:104](../../src/components/staff/CreateAccountModal.tsx#L104): email; also password :118, role select :136
- [src/components/crm/LogActivityModal.tsx:286](../../src/components/crm/LogActivityModal.tsx#L286): activity type select; also :304, :320, :336, :351, :363, :392, :416, :440, :464, :491, :543, :550
- [src/components/crm/LogActivityModal.tsx:557](../../src/components/crm/LogActivityModal.tsx#L557): icon-only Trash2 remove-row button with no aria-label or title (the only unnamed icon button found)
- [src/components/enrollments/EnrollPanel.tsx:227](../../src/components/enrollments/EnrollPanel.tsx#L227): also :243, :265
- [src/components/enrollments/EditEnrollmentModal.tsx:97](../../src/components/enrollments/EditEnrollmentModal.tsx#L97): also :116, :133
- [src/components/enrollments/ModifyEnrollmentPanel.tsx:233](../../src/components/enrollments/ModifyEnrollmentPanel.tsx#L233): also :252, :269
- [src/components/enrollments/DropEnrollmentPanel.tsx:282](../../src/components/enrollments/DropEnrollmentPanel.tsx#L282): reason textarea
- [src/components/finance/CreateReceiptPanel.tsx:365](../../src/components/finance/CreateReceiptPanel.tsx#L365): payer name; also notes :375
- [src/components/groups/detail/EditGroupDialog.tsx:304](../../src/components/groups/detail/EditGroupDialog.tsx#L304): notes textarea
- [src/components/settings/AuditLogTable.tsx:100](../../src/components/settings/AuditLogTable.tsx#L100): date filters :100, :109
- [src/components/settings/UsersTab.tsx:123](../../src/components/settings/UsersTab.tsx#L123): select
- [src/components/student/ActivityHistoryTab.tsx:131](../../src/components/student/ActivityHistoryTab.tsx#L131): From/To date inputs :131, :139, placeholder only
- [src/components/notifications/tabs/LogsTab.tsx:221](../../src/components/notifications/tabs/LogsTab.tsx#L221): search input, placeholder only
- [src/components/courses/CoursesHeader.tsx:34](../../src/components/courses/CoursesHeader.tsx#L34): search input, placeholder only
- [src/components/crm/LinkParentModal.tsx:117](../../src/components/crm/LinkParentModal.tsx#L117): search, placeholder only
- [src/components/crm/ParentSearchDropdown.tsx:134](../../src/components/crm/ParentSearchDropdown.tsx#L134): placeholder only
- [src/components/common/SearchablePillSelector.tsx:126](../../src/components/common/SearchablePillSelector.tsx#L126): shared component, placeholder only
- [src/components/common/StudentMultiSelector.tsx:158](../../src/components/common/StudentMultiSelector.tsx#L158): fee input, placeholder only
- [src/components/common/dialogs/EntitySelectionDialog.tsx:146](../../src/components/common/dialogs/EntitySelectionDialog.tsx#L146): search, placeholder only
- [src/pages/CertificatesPage.tsx:123](../../src/pages/CertificatesPage.tsx#L123): filter select
- [src/pages/CoursesPage.tsx:139](../../src/pages/CoursesPage.tsx#L139): filter select

</details>

**Fix:** Use useId() per field with htmlFor/id; add aria-label to placeholder-only inputs and to the LogActivityModal:557 button.

**Live check:**

- *not visible* (a11y-feedback-public): Auth labels look associated (LoginPage uses htmlFor at lines 134 and 153). The UX-10 examples (staff, enrollments forms) are outside this slice. Evidence: [public/1440/en/register.png](evidence/public/1440/en/register.jpg)

### UX-11

**Low-contrast text-slate-400 on real text** · #78 · A11y/Feedback

**Why it matters:** slate-400 (#94a3b8) on white is 2.56:1 (AA needs 4.5:1). It is used for hints, metadata, labels and empty-state lines.

**Canonical:** text-on-surface-variant (#45464d, ~9:1) or text-slate-500 (4.76:1, 480 uses). text-slate-400 has 236 uses in total.

**Verified occurrences:**

- [src/components/staff/shared/FieldLabel.tsx:24](../../src/components/staff/shared/FieldLabel.tsx#L24): shared fallback text
- [src/components/finance/CreateReceiptPanel.tsx:398](../../src/components/finance/CreateReceiptPanel.tsx#L398): 7 uses in file
- [src/components/notifications/tabs/LogsTab.tsx:172](../../src/components/notifications/tabs/LogsTab.tsx#L172): 10 uses in file
- [src/components/directory/StudentCard.tsx:61](../../src/components/directory/StudentCard.tsx#L61): card metadata

<details><summary>All 13 occurrences (from the scan)</summary>

- [src/components/tasks/CommentsFeed.tsx:41](../../src/components/tasks/CommentsFeed.tsx#L41): empty state text-sm text-slate-400
- [src/components/tasks/TimeLogPanel.tsx:43](../../src/components/tasks/TimeLogPanel.tsx#L43): empty state text-slate-400
- [src/components/groups/GroupFilters.tsx:187](../../src/components/groups/GroupFilters.tsx#L187): also :212
- [src/components/staff/shared/FieldLabel.tsx:24](../../src/components/staff/shared/FieldLabel.tsx#L24): shared label helper text in slate-400
- [src/components/finance/CreateReceiptPanel.tsx:398](../../src/components/finance/CreateReceiptPanel.tsx#L398): also :491, :526, :635, :654
- [src/components/notifications/tabs/LogsTab.tsx:172](../../src/components/notifications/tabs/LogsTab.tsx#L172): also :387, :392, :408, :415
- [src/components/student/ActivityHistoryTab.tsx:304](../../src/components/student/ActivityHistoryTab.tsx#L304): also :364, :381
- [src/components/certificates/CertificateForm.tsx:204](../../src/components/certificates/CertificateForm.tsx#L204): also :220, :339
- [src/pages/GroupsPage.tsx:285](../../src/pages/GroupsPage.tsx#L285): also :400
- [src/components/enrollments/EditEnrollmentModal.tsx:108](../../src/components/enrollments/EditEnrollmentModal.tsx#L108): also :126
- [src/components/common/lists/RelatedEntityList.tsx:96](../../src/components/common/lists/RelatedEntityList.tsx#L96): also :103
- [src/components/directory/StudentCard.tsx:61](../../src/components/directory/StudentCard.tsx#L61): card metadata
- [src/components/tasks/TaskListTable.tsx:61](../../src/components/tasks/TaskListTable.tsx#L61): table metadata

</details>

**Fix:** Codemod text-slate-400 to text-on-surface-variant on xs/sm text; icons and placeholders can stay.

**Live check:** not covered by the capture (expected: /tasks drawer empty comments, admin, 1440, en)

### UX-12

**Global toast: failing contrast, polite role and 3s timeout for errors** · #80 · A11y/Feedback

**Why it matters:** Every toast is white text on green-500, red-500 or blue-500 (about 2.3-3.8:1), which fails AA. Error toasts are also role=status and vanish after 3 s, before long messages can be read.

**Canonical:** bg-secondary / bg-error / bg-inverse-surface tokens (exist in tailwind.config.js); errors use role=alert and stay visible.

**Verified occurrences:**

- [src/components/common/Toast.tsx:24](../../src/components/common/Toast.tsx#L24): green/red/blue-500 bgs
- [src/components/common/Toast.tsx:38](../../src/components/common/Toast.tsx#L38): role=status for all
- [src/components/common/Toast.tsx:11](../../src/components/common/Toast.tsx#L11): duration=3000 default; ToastHost passes no duration

**Fix:** In Toast.tsx map success to bg-secondary, error to bg-error and info to bg-inverse-surface. Use role alert for errors with an ~8000ms duration (or until dismissed).

**Live check:**

- *not visible* (a11y-feedback-public): No toast appears in the shot. CoursesPage.tsx:93-96 calls showToast only after `await refresh()` (the list refetch), and the shot was taken 300 ms after the POST returned. So success feedback is delayed until the refetch finishes, but toast contrast couldn't be checked. The create toast string is also hardcoded English (see new finding). Evidence: [flows/1440/en/course_create_success.png](evidence/flows/1440/en/course_create_success.jpg)
- *not visible* (gap capture (orchestrator)): The failure path the capture could trigger (Notifications toggle) uses an inline banner, not the global toast, so the toast's 3s timeout and role were not observed. The code finding stands.

### UX-13

**Row action buttons hand-rolled, some visible only on hover** · #82 · RTL/Mobile, Components

**Why it matters:** Some edit/delete icons stay hidden until hover, so touch users can't see them, and in ActivityHistoryTab keyboard users tab onto invisible buttons. Icon size, colour and labelling also vary from row to row.

**Canonical:** common/RowActions (5 consumers); otherwise opacity-100 lg:opacity-0 lg:group-hover:opacity-100.

**Verified occurrences:**

- [src/components/student/ActivityHistoryTab.tsx:312](../../src/components/student/ActivityHistoryTab.tsx#L312): opacity-0 group-hover only, no focus-visible/focus-within
- [src/components/tasks/SubtaskChecklist.tsx:85](../../src/components/tasks/SubtaskChecklist.tsx#L85): hover/focus-visible only
- [src/components/tasks/CommentsFeed.tsx:63](../../src/components/tasks/CommentsFeed.tsx#L63): hover/focus-visible only
- [src/pages/TeamDetailPage.tsx:403](../../src/pages/TeamDetailPage.tsx#L403): title-only label, no aria-label

<details><summary>All 7 occurrences (from the scan)</summary>

- [src/components/student/ActivityHistoryTab.tsx:312](../../src/components/student/ActivityHistoryTab.tsx#L312): admin add/edit/delete group, opacity-0 group-hover only, no focus fallback
- [src/components/tasks/CommentsFeed.tsx:62](../../src/components/tasks/CommentsFeed.tsx#L62): delete comment, hover/focus only
- [src/components/tasks/SubtaskChecklist.tsx:84](../../src/components/tasks/SubtaskChecklist.tsx#L84): delete subtask, hover/focus only
- [src/components/notifications/tabs/AdminSettingsTab.tsx:243](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L243): edit/delete text-lg icons (:243-255)
- [src/components/student/ActivityHistoryTab.tsx:320](../../src/components/student/ActivityHistoryTab.tsx#L320): edit/delete 18px, title-only labels (:320-333)
- [src/pages/TeamDetailPage.tsx:403](../../src/pages/TeamDetailPage.tsx#L403): person_remove text-sm, title-only label
- [src/components/tasks/CommentsFeed.tsx:58](../../src/components/tasks/CommentsFeed.tsx#L58): delete opacity-0 group-hover (hover-only on touch)

</details>

**Fix:** Replace the hand-rolled icons with <RowActions visible="always"> (add the prop if missing). At minimum, use the responsive opacity pattern.

**Live check:**

- *confirmed visually* (nav-roles): /courses has an 'ACTIONS' column that is blank in every row because the actions only appear on hover (common/datatable/TableActions.tsx:19 opacity-0 group-hover). Evidence: [admin/1440/en/courses.png](evidence/admin/1440/en/courses.jpg), [instructor_a/1440/en/courses.png](evidence/instructor_a/1440/en/courses.jpg)
- *confirmed visually* (mobile-390): The /courses table shows an 'ACTIONS' column header, but every row's cell is empty at 390. TableActions.tsx:19 uses 'opacity-0 group-hover/row:opacity-100', so touch users have no visible view/edit/delete control.
- *confirmed visually* (a11y-feedback-public): In the Courses table the view/edit/delete actions show only on the hovered row (Course-4f7dabaa). Every other row has an empty ACTIONS column. Evidence: [flows/1440/en/course_create_success.png](evidence/flows/1440/en/course_create_success.jpg)
- *confirmed visually* (flows (orchestrator)): Courses table ACTIONS column is empty except on the hovered row. Evidence: [flows/1440/en/course_create_success.png](evidence/flows/1440/en/course_create_success.jpg)

### UX-14

**Clickable divs, rows and sort headers with no keyboard access** · #83 · A11y/Feedback

**Why it matters:** Certificate cards, linked students, related rows and sortable headers respond only to the mouse.

**Canonical:** role=button tabIndex=0 with Enter/Space, as in StudentCard.tsx:43-45.

**Verified occurrences:**

- [src/components/certificates/CertificateCard.tsx:44](../../src/components/certificates/CertificateCard.tsx#L44): div onClick, no tabIndex/onKeyDown
- [src/pages/ParentDetailPage.tsx:232](../../src/pages/ParentDetailPage.tsx#L232): div onClick
- [src/components/common/lists/RelatedEntityList.tsx:66](../../src/components/common/lists/RelatedEntityList.tsx#L66): shared row div onClick
- [src/components/common/datatable/FlatTable.tsx:101](../../src/components/common/datatable/FlatTable.tsx#L101): sortable th onClick, no aria-sort or key handler

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/components/certificates/CertificateCard.tsx:44](../../src/components/certificates/CertificateCard.tsx#L44): div onClick opens certificate
- [src/pages/ParentDetailPage.tsx:230](../../src/pages/ParentDetailPage.tsx#L230): linked student div navigates on click
- [src/components/common/lists/RelatedEntityList.tsx:64](../../src/components/common/lists/RelatedEntityList.tsx#L64): shared related-entity row div onClick
- [src/components/common/cards/StatusDataCard.tsx:135](../../src/components/common/cards/StatusDataCard.tsx#L135): shared card div onClick
- [src/components/finance/CreateReceipt/ReceiptLineItemRow.tsx:47](../../src/components/finance/CreateReceipt/ReceiptLineItemRow.tsx#L47): div onClick activates line item
- [src/components/common/datatable/FlatTable.tsx:101](../../src/components/common/datatable/FlatTable.tsx#L101): sortable <th> onClick only, no button, no aria-sort (0 aria-sort in repo)

</details>

**Fix:** Use <button type="button"> or the StudentCard pattern. In FlatTable, wrap the header text in a button and set aria-sort.

**Live check:** not covered by the capture (expected: code-only; /certificates and /parents/:id, admin, 1440)

### UX-15

**Search inputs hand-rolled: weak accessible name or no focus indicator** · #84 · Components, A11y/Feedback

**Why it matters:** Search boxes look different on each page. CoursesHeader relies on the placeholder for its name, and three inputs remove the outline with no ring, so focus is invisible (WCAG 2.4.7).

**Canonical:** common/SearchBar (aria-label, focus ring, clear, debounce), only 3 users (StaffPage, DirectoryPage, CertificatesHeader).

**Verified occurrences:**

- [src/components/courses/CoursesHeader.tsx:36](../../src/components/courses/CoursesHeader.tsx#L36): no aria-label (placeholder only); does have a focus ring
- [src/components/notifications/tabs/LogsTab.tsx:229](../../src/components/notifications/tabs/LogsTab.tsx#L229): focus:outline-none focus:ring-0, no indicator; also physical pl-8/pr-3
- [src/components/groups/GroupsHeader.tsx:39](../../src/components/groups/GroupsHeader.tsx#L39): outline-none, no ring, no focus-within on wrapper
- [src/components/common/SpyCombobox.tsx:274](../../src/components/common/SpyCombobox.tsx#L274): outline-none, no ring, no focus-within

<details><summary>All 8 occurrences (from the scan)</summary>

- [src/components/courses/CoursesHeader.tsx:34](../../src/components/courses/CoursesHeader.tsx#L34): no aria-label (placeholder only), icon not aria-hidden, physical left-3/pl-10
- [src/components/notifications/tabs/LogsTab.tsx:221](../../src/components/notifications/tabs/LogsTab.tsx#L221): no aria-label, hardcoded placeholder, physical left-2/pl-8
- [src/components/groups/GroupsHeader.tsx:32](../../src/components/groups/GroupsHeader.tsx#L32): near-copy of SearchBar markup without clear/debounce
- [src/components/settings/UsersTab.tsx:461](../../src/components/settings/UsersTab.tsx#L461): underline-only style, own clear button
- [src/components/crm/WaitingListPanel.tsx:89](../../src/components/crm/WaitingListPanel.tsx#L89): bordered surface-container-low style, physical left-3/pl-10
- [src/components/common/SpyCombobox.tsx:273](../../src/components/common/SpyCombobox.tsx#L273): outline-none; wrapper (:257) has no focus-within style
- [src/components/groups/GroupsHeader.tsx:38](../../src/components/groups/GroupsHeader.tsx#L38): outline-none; wrapper (:30) has no focus-within style
- [src/components/notifications/tabs/LogsTab.tsx:229](../../src/components/notifications/tabs/LogsTab.tsx#L229): focus:outline-none focus:ring-0 on search input

</details>

**Fix:** Replace the CoursesHeader, LogsTab, GroupsHeader, UsersTab and WaitingListPanel searches with <SearchBar> (add value/variant props if needed). Add focus-within:ring-2 ring-secondary/30 to the SpyCombobox wrapper.

**Live check:** not covered by the capture (expected: /groups and /notifications Logs, Tab into search, admin, 1440)

**Verifier notes:** CoursesHeader has a placeholder, which accname uses as a fallback name, so 'no accessible name' overstates it; a missing visible or ARIA label is still a weakness. The focus-indicator claims hold, with lines shifted by one or two to the className lines. I did not verify the second unnamed input.

### UX-16

**Tabs: several visual styles and two pages without tab semantics** · #85 · Navigation

**Why it matters:** Course and Student detail tabs have no role=tab or aria-selected, so screen readers can't tell which tab is selected. Visually, tabs are metric cards, an underline, or blue pills depending on the page.

**Canonical:** CompetitionDetailPage.tsx:172-190 underline: tablist/tab, aria-selected, secondary tokens.

**Verified occurrences:**

- [src/pages/CourseDetailPage.tsx:219](../../src/pages/CourseDetailPage.tsx#L219): button tabs, no role/aria-selected anywhere in file
- [src/components/student/StudentTabs.tsx:44](../../src/components/student/StudentTabs.tsx#L44): aria-current=page, not tabs
- [src/pages/CourseDetailPage.tsx:225](../../src/pages/CourseDetailPage.tsx#L225): bg-blue-50 text-blue-700 pills instead of tokens
- [src/components/reports/molecules/TabNavigation.tsx:58](../../src/components/reports/molecules/TabNavigation.tsx#L58): blue segmented track (semantics OK: tablist/tab/aria-selected)

<details><summary>All 10 occurrences (from the scan)</summary>

- [src/pages/CourseDetailPage.tsx:219](../../src/pages/CourseDetailPage.tsx#L219): 'info' tab button: no role or aria-selected; container at 218 has no role=tablist
- [src/pages/CourseDetailPage.tsx:230](../../src/pages/CourseDetailPage.tsx#L230): 'groups' tab button, same
- [src/components/student/StudentTabs.tsx:44](../../src/components/student/StudentTabs.tsx#L44): Uses aria-current='page' instead of aria-selected; the <nav> at :30 is not a tablist
- [src/pages/GroupDetailPage.tsx:226](../../src/pages/GroupDetailPage.tsx#L226): MetricsStripCards used as tabs
- [src/pages/NotificationsPage.tsx:74](../../src/pages/NotificationsPage.tsx#L74): MetricsStripCards used as tabs
- [src/pages/SettingsPage.tsx:186](../../src/pages/SettingsPage.tsx#L186): MetricsStripCards used as tabs
- [src/pages/CompetitionDetailPage.tsx:184](../../src/pages/CompetitionDetailPage.tsx#L184): Underline border-b-2 border-secondary
- [src/components/student/StudentTabs.tsx:40](../../src/components/student/StudentTabs.tsx#L40): Underline, but -mb-[2px] and space-x-1
- [src/pages/CourseDetailPage.tsx:223](../../src/pages/CourseDetailPage.tsx#L223): Filled bg-blue-50 text-blue-700 pills (raw blue, violates DESIGN.md:78)
- [src/components/reports/molecules/TabNavigation.tsx:58](../../src/components/reports/molecules/TabNavigation.tsx#L58): Segmented track bg-blue-50 border-blue-100 (raw blue)

</details>

**Fix:** Extract a shared <Tabs> from CompetitionDetailPage and use it in CourseDetailPage, StudentTabs and Reports TabNavigation. Decide separately on MetricsStripCards-as-tabs.

**Live check:**

- *confirmed visually* (nav-roles): /courses/:id uses a blue-50 pill ('Details'). /students/:id and /competitions/:id use a teal underline. /groups/:id stacks three tab styles on one page: metric cards as tabs (Levels & Sessions / History / Competitions), a level pill strip, and a white segmented control (Attendance & Sessions / Payments). Evidence: [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/students_id.png](evidence/admin/1440/en/students_id.jpg), [admin/1440/en/competitions_id.png](evidence/admin/1440/en/competitions_id.jpg), [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg)
- *confirmed visually* (mobile-390): The 7-tab student bar does not scroll and widens the page to 926px. Settings tabs are 4 tall stacked cards (about 500px before any content) with mismatched eyebrow and title pairs (NAME/Name, SETTINGS/Language, USERS/Accounts). The Reports tabs wrap onto 2 lines.
- *confirmed visually* (tablet-1024): Four tab styles at 1024: blue-50 pill on /courses/:id, teal underline on /students/:id, blue segmented track on /reports, and metric cards on /settings, /notifications, /finance and /groups/:id. The /settings cards also use three different value colours (green Devices, grey Language, blue Accounts). Evidence: [admin/1024/en/courses_id.png](evidence/admin/1024/en/courses_id.jpg), [admin/1024/en/students_id.png](evidence/admin/1024/en/students_id.jpg), [admin/1024/en/reports.png](evidence/admin/1024/en/reports.jpg), [admin/1024/en/settings.png](evidence/admin/1024/en/settings.jpg)
- *confirmed visually* (components-tokens): At least four tab styles are visible at 1440: big card tiles (finance, enrollments, settings, notifications, groups_id), underline tabs (students_id, competitions_id), a blue pill (courses_id) and a segmented bar (reports, groups). Evidence: [admin/1440/en/finance.png](evidence/admin/1440/en/finance.jpg), [admin/1440/en/students_id.png](evidence/admin/1440/en/students_id.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/reports.png](evidence/admin/1440/en/reports.jpg), [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg)

### UX-17

**Mobile More sheet focusable when closed, no focus management when open** · #86 · Navigation, A11y/Feedback

**Why it matters:** The closed sheet is only translated off-screen, so its buttons stay in the tab order. When open, it claims aria-modal but never moves or traps focus.

**Canonical:** Inert when closed, focus taken and trapped when open, like common/Modal.

**Verified occurrences:**

- [src/components/layout/MobileNavSheet.tsx:96](../../src/components/layout/MobileNavSheet.tsx#L96): closed = translate-y-full only, no inert/aria-hidden
- [src/components/layout/MobileNavSheet.tsx:92](../../src/components/layout/MobileNavSheet.tsx#L92): aria-modal=true, never focused
- [src/components/layout/MobileNavSheet.tsx:37](../../src/components/layout/MobileNavSheet.tsx#L37): comment says 'Focus trap' but the effect (38-45) only handles Escape

<details><summary>All 4 occurrences (from the scan)</summary>

- [src/components/layout/MobileNavSheet.tsx:96](../../src/components/layout/MobileNavSheet.tsx#L96): Closed state is just translate-y-full: no inert, aria-hidden or unmount
- [src/components/layout/MobileNavSheet.tsx:91](../../src/components/layout/MobileNavSheet.tsx#L91): role=dialog aria-modal=true, but sheetRef is never focused
- [src/components/layout/MobileNavSheet.tsx:37](../../src/components/layout/MobileNavSheet.tsx#L37): Comment says 'Focus trap', but only an Escape handler exists
- [src/components/layout/MobileNavSheet.tsx:94](../../src/components/layout/MobileNavSheet.tsx#L94): aria-modal sheet with Escape but no Tab trap; focus walks into the page behind

</details>

**Fix:** Add inert and aria-hidden when closed. On open, focus the first item and reuse Modal's Tab trap. On close, return focus to the More button.

**Live check:**

- *confirmed visually* (nav-roles): In the full-page 390 captures the closed More sheet is still painted just below the viewport; on /groups/:id the whole sheet appears mid-page. So 'closed' means only translated off-screen: it stays rendered and reachable. Part of what the captures show is a full-page capture artifact; the underlying state is real. Evidence: [admin/390/en/groups_id.png](evidence/admin/390/en/groups_id.jpg), [admin/390/en/dashboard.png](evidence/admin/390/en/dashboard.jpg), [instructor_a/390/en/dashboard.png](evidence/instructor_a/390/en/dashboard.jpg)
- *confirmed visually* (mobile-390): After 3 Tab presses on /dashboard the focus ring is on 'Competitions' inside the More sheet, which was closed. The closed sheet is still rendered right under BottomNav: dashboard.png is 908px tall against an 844px viewport, the sheet's 'MORE' header peeks out, and tall full-page shots show the whole sheet mid-page.
- *confirmed visually* (a11y-feedback-public): The capture leaves the sheet open after _nav_more_sheet, so the 'focusable when closed' half can't be seen here. The open-sheet half is confirmed: focus is not moved into the sheet when it opens. It stays on the More button behind the backdrop, so the sheet's first item gets focus only on Tab 1, and Tab 3 lands on the third tile (Competitions / Certificates). The focus ring itself (white outline) is visible. The capture script's own comment (e2e/ux-audit/capture.ts:228) also notes that the closed sheet keeps role=dialog. Evidence: [admin/390/en/_focus_tab3.png](evidence/admin/390/en/_focus_tab3.jpg), [admin/390/ar/_focus_tab3.png](evidence/admin/390/ar/_focus_tab3.jpg), [instructor_a/390/en/_focus_tab3.png](evidence/instructor_a/390/en/_focus_tab3.jpg)
- *confirmed visually* (flows (orchestrator)): At 390 the closed MobileNavSheet still exposes role=dialog: Playwright found two visible dialogs after a modal closed, so dialog-based automation (and assistive tech) cannot tell which dialog is open.
- *confirmed visually* (gap capture (orchestrator)): In the accessibility tree at 390, with the More sheet closed, a `dialog "More navigation"` is still exposed right after the "More navigation options" button, together with all of its items. Evidence: [gaps/aria_mobile_nav.txt](evidence/gaps/aria_mobile_nav.txt)

### UX-18

**Desktop Sidebar: no aria-current, unlabeled nav, icon ligatures read aloud** · #87 · Navigation

**Why it matters:** Screen-reader users can't tell the active page, and items are read as 'dashboard Dashboard'. Items are buttons, so they can't be opened in a new tab.

**Canonical:** BottomNav.tsx:42 aria-current with aria-hidden icons.

**Verified occurrences:**

- [src/components/layout/Sidebar.tsx:95](../../src/components/layout/Sidebar.tsx#L95): nav has no aria-label (file has no aria-* at all)
- [src/components/layout/Sidebar.tsx:106](../../src/components/layout/Sidebar.tsx#L106): button, no aria-current
- [src/components/layout/Sidebar.tsx:115](../../src/components/layout/Sidebar.tsx#L115): icon span not aria-hidden
- [src/components/layout/MobileNavSheet.tsx:113](../../src/components/layout/MobileNavSheet.tsx#L113): button, no aria-current (icons there are aria-hidden)

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/components/layout/Sidebar.tsx:95](../../src/components/layout/Sidebar.tsx#L95): <nav> has no aria-label (BottomNav.tsx:30 and MobileNavSheet.tsx:93 have one)
- [src/components/layout/Sidebar.tsx:107](../../src/components/layout/Sidebar.tsx#L107): Nav item is a <button> with no aria-current; active state is color only
- [src/components/layout/Sidebar.tsx:115](../../src/components/layout/Sidebar.tsx#L115): Item icon span not aria-hidden
- [src/components/layout/Sidebar.tsx:131](../../src/components/layout/Sidebar.tsx#L131): 'person' avatar icon not aria-hidden
- [src/components/layout/Sidebar.tsx:143](../../src/components/layout/Sidebar.tsx#L143): 'logout' icon not aria-hidden
- [src/components/layout/MobileNavSheet.tsx:115](../../src/components/layout/MobileNavSheet.tsx#L115): More-sheet items have no aria-current either

</details>

**Fix:** Use react-router <NavLink> in Sidebar and MobileNavSheet, add an aria-label to the nav, and add aria-hidden to the icon spans.

**Live check:**

- *not visible* (a11y-feedback-public): After 3 Tabs at 1440/1024, focus is on the Dashboard sidebar item and has a clear white focus ring in en and ar, so keyboard focus visibility on the sidebar is fine. aria-current and the nav label are accessibility-tree problems that screenshots can't show. Evidence: [admin/1440/en/_focus_tab3.png](evidence/admin/1440/en/_focus_tab3.jpg), [admin/1440/ar/_focus_tab3.png](evidence/admin/1440/ar/_focus_tab3.jpg), [admin/1024/en/_focus_tab3.png](evidence/admin/1024/en/_focus_tab3.jpg)
- *confirmed visually* (flows (orchestrator)): The accessibility tree names the Course detail Delete button "delete Delete" (CourseInfoCard.tsx:46-47; the icon ligature is not aria-hidden), so exact-name lookups for "Delete" fail. The same problem as the Sidebar, outside the nav.
- *confirmed visually* (gap capture (orchestrator)): The desktop accessibility tree shows an unnamed `navigation` whose items read "dashboard Dashboard", "group Groups", "person_search Directory" and so on, as buttons with no current-page state. Evidence: [gaps/aria_sidebar.txt](evidence/gaps/aria_sidebar.txt)

### UX-19

**Every route has the same document title** · #88 · Navigation

**Why it matters:** Every one of the 25 routes is titled 'Techno Terminal', so browser tabs, history and screen readers can't tell pages apart (WCAG 2.4.2).

**Canonical:** None exists (no document.title anywhere in src); 20 pages already pass activePage to TopNavbar.

**Verified occurrences:**

- [index.html:8](../../index.html#L8): static title
- [src/components/dashboard/TopNavbar.tsx:13](../../src/components/dashboard/TopNavbar.tsx#L13): displayPage = activePage available

**Fix:** Add a useDocumentTitle hook, called from TopNavbar and directly on Capabilities and the mobile Dashboard.

**Live check:** not covered by the capture (expected: code-only (browser tab label))

### UX-57

**App shell main lacks min-w-0: whole page scrolls horizontally at 390 and 1024** · #134 · RTL/Mobile · *found at runtime*

**Why it matters:** <main> is a flex-1 item with the default min-width:auto, so any wide child (a table, the tab row, the day bar) widens the whole page. The table's own overflow-x-auto wrapper never engages. The full-page captures come out much wider than the viewport: at 390, /courses is 1012px, /students/:id 926, /notifications 694, /reports 653, /directory 619, /certificates 611, /finance 564, /groups 551, plus 7 more pages; AR is the same. At 1024, /dashboard is 1061px, /students/:id 1182 and /courses 1300. Users must pan sideways, and header CTAs end up off-screen. Worst effect, measured live: at 390 the Create Course modal renders at x=201 with its submit button at x=560, outside the 390px screen. document.elementFromPoint at the button returns the modal backdrop, so a course cannot be created on a phone (flows/390/en/courses_dialog_viewport.png).

**Source:** src/components/layout/AppLayout.tsx:10 (main 'ml-0 lg:ml-64 flex-1 min-h-screen' has no min-w-0); contributing DaySelectorBar.tsx:75 lg:min-w-[680px]

**Evidence:** [admin/390/en/courses.png](evidence/admin/390/en/courses.jpg), [admin/390/en/students_id.png](evidence/admin/390/en/students_id.jpg), [admin/390/en/groups.png](evidence/admin/390/en/groups.jpg), [admin/1024/en/dashboard.png](evidence/admin/1024/en/dashboard.jpg), [admin/1024/en/students_id.png](evidence/admin/1024/en/students_id.jpg), [admin/390/ar/courses.png](evidence/admin/390/ar/courses.jpg), [flows/390/en/courses_dialog_viewport.png](evidence/flows/390/en/courses_dialog_viewport.jpg)

**Fix:** Add min-w-0 to <main> (className 'ml-0 lg:ml-64 flex-1 min-w-0 ...'). Then check that the StudentTabs row and the dashboard day bar have their own overflow-x-auto.

**Verifier notes:** Confirmed. The PNG widths match: 390/en courses 1012, students_id 926, notifications 694, groups 551. 1024/en courses 1300, students_id 1182, dashboard 1061. In 1024/ar/courses the table runs under the fixed sidebar, so the Status/Actions columns are hidden. This is the primary entry; 14, 22 and 50 merge into it. It is different from UX-38 (PageHeader wrap) and UX-35 (physical ml-64), though the AR sidebar overlap compounds UX-35.

### UX-58

**Raw i18n key 'buttons.delete' on destructive confirm buttons (course, student, parent delete)** · #135 · Components · *found at runtime*

**Why it matters:** The confirm button of an irreversible delete shows 'buttons.delete' instead of 'Delete'. The key is missing from common.json in both en and ar (buttons only has cancel/reset/apply). The same missing key is used by the student and parent delete confirms in Directory. 'buttons.retry' is missing too and is used by the retry buttons on Tasks and Directory.

**Source:** src/pages/CourseDetailPage.tsx:353; src/pages/DirectoryPage.tsx:194,214 (buttons.delete); src/pages/TasksPage.tsx:123, DirectoryPage.tsx:336 (buttons.retry); src/locales/{en,ar}/common.json buttons{} has only cancel/reset/apply

**Evidence:** 

**Fix:** Add buttons.delete and buttons.retry to src/locales/en/common.json and ar/common.json (ar: 'امسح' / 'جرّب تاني').

**Verifier notes:** Verified in source: the keys are missing from both locales. It is the irreversible-action confirm button, and its accessible name is the raw key.

### UX-59

**Groups first visit: 'All' shown selected while body says 'Select a view' and header says 'Groups (0)'** · #136 · Components · *found at runtime*

**Why it matters:** With no stored choice, groupBy is undefined and no list loads, but the selector receives `groupBy ?? null`, so 'All' is highlighted. The header reads 'Groups (0)'. Every role sees what looks like zero groups and has to click an already-selected chip.

**Source:** src/hooks/useGroups.ts:41-46 (returns undefined when nothing is stored); src/pages/GroupsPage.tsx:237 (groupBy ?? null), :282 (groupBy === undefined empty state)

**Evidence:** [instructor_a/1440/en/groups.png](evidence/instructor_a/1440/en/groups.jpg), [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg), [admin/390/en/groups.png](evidence/admin/390/en/groups.jpg)

**Fix:** Default groupBy to null (the All view) when localStorage has no value, or pass undefined through so no chip is highlighted. Hide the count until the data loads.

**Verifier notes:** Confirmed on admin/1440/en/groups.png. 'All' is highlighted while the page shows 'Groups (0)' and 'Select a view above to load groups'. This is the primary entry; 15, 23, 37 and 45 are duplicates.

### UX-60

**Parent detail 'Children' always shows 'No students linked' (request 422s, error swallowed)** · #137 · A11y/Feedback · *found at runtime*

**Why it matters:** The page calls searchStudents(''), which the backend rejects with 422 ('String should have at least 1 character'). The catch only console.errors, so the card shows the empty state. Even on success it would match students whose name contains the parent's name, not real links. Every parent therefore appears to have no children, for all roles.

**Source:** src/pages/ParentDetailPage.tsx:54-62

**Evidence:** [admin/1440/en/parents_id.png](evidence/admin/1440/en/parents_id.jpg), [manifest/admin-1440-en.json](evidence/manifest/admin-1440-en.json)

**Fix:** Use a real parent→students endpoint (or student.parent_id), and show ErrorState on failure instead of the empty text.

**Verifier notes:** Confirmed. The code calls searchStudents('') and fuzzy-matches student names against the parent name, and the catch only calls console.error. The manifest records a 422 on /parents/66 for instructor_a, and admin shows the same 'مفيش طلاب مرتبطين' card. This is a wrong-data bug, not the ErrorState styling covered by UX-20. 44 is a duplicate.

### UX-61

**LTR user content in RTL cards truncates from the start: names lose their first word** · #138 · RTL/Mobile · *found at runtime*

**Why it matters:** Staff names, emails and student group/schedule lines are Latin text inside dir=rtl. The ellipsis or clip lands at the start, so the identifying part is cut ('...ashat Mahmoud', 'ving - Saturday 4:00 PM', 'TML - Thursday'). Cards become hard to tell apart.

**Source:** src/components/staff/EmployeeCard.tsx:50 (h3 truncate, no dir=auto); src/components/directory/StudentCard.tsx:80; src/pages/ParentDetailPage.tsx:184,188 (phone)

**Evidence:** [admin/1440/ar/staff.png](evidence/admin/1440/ar/staff.jpg), [admin/1440/ar/directory.png](evidence/admin/1440/ar/directory.jpg), [admin/1440/en/directory.png](evidence/admin/1440/en/directory.jpg)

**Fix:** Add dir="auto" to user-supplied text spans (names, emails, enrollment line). In StudentCard, put truncate on an inner text span, not on the flex container, which clips without an ellipsis in EN too.

**Verifier notes:** Confirmed on admin/1440/ar/staff.png: '...ashat Mahmoud', '...7526798471@example.com' and similar. The root cause is that LTR user data is not bidi-isolated. 49 merges in here (the parent phone renders as '20100e224d2+' in ar/parents_id), since it has the same fix (dir=auto/ltr or bdi). No dir="ltr" exists anywhere in src.

## Medium severity

### UX-20

**Load-error states hand-rolled instead of ErrorState** · #89 · Components

**Why it matters:** A failed load looks different from page to page. Most versions have no Retry, two reload the whole browser, and the shared ErrorState has no role=alert of its own.

**Canonical:** common/ErrorState with onRetry={refetch}: 9 uses in 8 files.

**Verified occurrences:**

- [src/pages/DashboardPage.tsx:86](../../src/pages/DashboardPage.tsx#L86): red-50 box with role=alert, no retry
- [src/pages/DirectoryPage.tsx:335](../../src/pages/DirectoryPage.tsx#L335): Retry button calls window.location.reload() (error block starts at 332)
- [src/pages/ParentDetailPage.tsx:169](../../src/pages/ParentDetailPage.tsx#L169): yellow warning box used for load_failed/update_failed errors, no role
- [src/components/groups/LevelsTab.tsx:538](../../src/components/groups/LevelsTab.tsx#L538): bare red text, hardcoded English 'Failed to load attendance'

<details><summary>All 21 occurrences (from the scan)</summary>

- [src/pages/DashboardPage.tsx:85](../../src/pages/DashboardPage.tsx#L85): red box, no retry (also :156)
- [src/pages/TasksPage.tsx:120](../../src/pages/TasksPage.tsx#L120): text + teal text link retry
- [src/pages/DirectoryPage.tsx:330](../../src/pages/DirectoryPage.tsx#L330): retry = window.location.reload()
- [src/components/notifications/tabs/LogsTab.tsx:259](../../src/components/notifications/tabs/LogsTab.tsx#L259): retry = window.location.reload(), red-600 button
- [src/components/crm/WaitingListPanel.tsx:64](../../src/components/crm/WaitingListPanel.tsx#L64): text only, no retry, no role
- [src/pages/CertificatesPage.tsx:162](../../src/pages/CertificatesPage.tsx#L162): red box, no retry, no role
- [src/pages/CourseDetailPage.tsx:165](../../src/pages/CourseDetailPage.tsx#L165): full-page red box
- [src/pages/GroupDetailPage.tsx:178](../../src/pages/GroupDetailPage.tsx#L178): full-page red box
- [src/pages/TeamDetailPage.tsx:310](../../src/pages/TeamDetailPage.tsx#L310): red box, no role
- [src/pages/CompetitionDetailPage.tsx:164](../../src/pages/CompetitionDetailPage.tsx#L164): red box, no role
- [src/pages/CoursesPage.tsx:160](../../src/pages/CoursesPage.tsx#L160): red box, no role
- [src/pages/CompetitionsPage.tsx:101](../../src/pages/CompetitionsPage.tsx#L101): red box, no role
- [src/pages/GroupsPage.tsx:278](../../src/pages/GroupsPage.tsx#L278): red box with role=alert, no retry
- [src/pages/ParentDetailPage.tsx:168](../../src/pages/ParentDetailPage.tsx#L168): YELLOW box for an error
- [src/components/finance/TodayReceiptsList.tsx:148](../../src/components/finance/TodayReceiptsList.tsx#L148): icon + text, no retry
- [src/components/student/PaymentsTab.tsx:186](../../src/components/student/PaymentsTab.tsx#L186): red box, no retry
- [src/components/settings/AuditLogTable.tsx:25](../../src/components/settings/AuditLogTable.tsx#L25): red text card
- [src/components/settings/SessionsActivityTab.tsx:69](../../src/components/settings/SessionsActivityTab.tsx#L69): red text card (also :182)
- [src/components/settings/UsersTab.tsx:512](../../src/components/settings/UsersTab.tsx#L512): red text card
- [src/components/groups/LevelsTab.tsx:538](../../src/components/groups/LevelsTab.tsx#L538): bare red text 'Failed to load attendance: …'
- [src/components/finance/ReceiptDetailPanel.tsx:68](../../src/components/finance/ReceiptDetailPanel.tsx#L68): inline error in panel

</details>

**Fix:** Use <ErrorState message={extractErrorMessage(err)} onRetry={refetch}/>, and add role=alert inside ErrorState.

**Live check:**

- *confirmed visually* (nav-roles): /courses/:id shows a hand-rolled red 'Error' box with no retry and no way back. The trigger was a staging 502. Evidence: [instructor_a/390/en/courses_id.png](evidence/instructor_a/390/en/courses_id.jpg)
- *confirmed visually* (components-tokens): The certs backend was blocked on purpose; only how the error is shown is being judged. It is a hand-rolled red banner with no retry, and the header '(0)' and 'Showing 0 of 0 certificates' still show next to it, so the page also reads as genuinely empty. Evidence: [admin/1440/en/certificates.png](evidence/admin/1440/en/certificates.jpg)
- *confirmed visually* (a11y-feedback-public): The Parent page swallows a load error and shows it as an empty state (see new finding). The instructor /teams/1 403 renders a different hand-rolled grey centred error with a 'Back' button and no Retry. Evidence: [admin/1440/en/parents_id.png](evidence/admin/1440/en/parents_id.jpg), [admin/1440/ar/parents_id.png](evidence/admin/1440/ar/parents_id.jpg), [instructor_a/1440/en/teams_id.png](evidence/instructor_a/1440/en/teams_id.jpg)

### UX-21

**Same status, different chip colours across pages** · #90 · Tokens

**Why it matters:** Active, Due, Completed and Present change colour from page to page, so the same fact reads as a different severity.

**Canonical:** DESIGN.md section 5: Active/Paid = secondary-container, Debt = error-container (StudentInfo.tsx:14,26). In code, bg-green-100 has 35 uses and bg-emerald-100 has 12.

**Verified occurrences:**

- [src/components/groups/shared/GroupStatusBadge.tsx:7](../../src/components/groups/shared/GroupStatusBadge.tsx#L7): active green-100/700; completed blue-100/700 at line 22
- [src/components/groups/LevelsTab.tsx:469](../../src/components/groups/LevelsTab.tsx#L469): Due tile in amber
- [src/components/attendance/AttendanceCell.tsx:18](../../src/components/attendance/AttendanceCell.tsx#L18): present icon text-green-600
- [src/components/attendance/AttendanceMobileSheet.tsx:285](../../src/components/attendance/AttendanceMobileSheet.tsx#L285): present emerald-100/700

<details><summary>All 22 occurrences (from the scan)</summary>

- [src/components/groups/shared/GroupStatusBadge.tsx:7](../../src/components/groups/shared/GroupStatusBadge.tsx#L7): active bg-green-100/text-green-700; completed blue-100/blue-700 (line 25)
- [src/components/common/cards/EntityDetailCard.tsx:46](../../src/components/common/cards/EntityDetailCard.tsx#L46): active green-100/green-700, inactive slate-100
- [src/components/common/layout/EntityPageHeader.tsx:68](../../src/components/common/layout/EntityPageHeader.tsx#L68): active green-100/green-700
- [src/components/common/lists/RelatedEntityList.tsx:35](../../src/components/common/lists/RelatedEntityList.tsx#L35): active green-100/green-700
- [src/components/groups/GroupColumns.tsx:67](../../src/components/groups/GroupColumns.tsx#L67): active green-100, completed blue-100 (line 70)
- [src/components/directory/StudentCard.tsx:24](../../src/components/directory/StudentCard.tsx#L24): active green-100/green-700
- [src/pages/ParentDetailPage.tsx:240](../../src/pages/ParentDetailPage.tsx#L240): active green-100/green-700
- [src/components/staff/EmployeeDetailModal.tsx:134](../../src/components/staff/EmployeeDetailModal.tsx#L134): active green-100, inactive bg-gray-100 text-gray-700 (gray, not slate)
- [src/components/staff/InstructorCombobox.tsx:294](../../src/components/staff/InstructorCombobox.tsx#L294): active bg-green-50 + border-green-200 (bordered variant)
- [src/components/student/StudentCombobox.tsx:378](../../src/components/student/StudentCombobox.tsx#L378): active green-50 bordered variant
- [src/components/common/StudentMultiSelector.tsx:131](../../src/components/common/StudentMultiSelector.tsx#L131): active green-50 bordered variant
- [src/components/notifications/tabs/AdminSettingsTab.tsx:233](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L233): active bg-secondary/15 text-secondary, rounded-[6px]
- [src/components/staff/EmployeeCard.tsx:54](../../src/components/staff/EmployeeCard.tsx#L54): dot bg-green-500 vs bg-gray-400
- [src/components/crm/WaitingStudentCard.tsx:26](../../src/components/crm/WaitingStudentCard.tsx#L26): active text-green-500, inactive text-gray-400
- [src/components/crm/StudentMobileCard.tsx:21](../../src/components/crm/StudentMobileCard.tsx#L21): active text-green-600; due shown as amber dot (line 64)
- [src/components/groups/LevelsTab.tsx:469](../../src/components/groups/LevelsTab.tsx#L469): 'Due' card amber-50/amber-700; collected emerald (463); collection rate blue (475)
- [src/components/groups/LevelsTab.tsx:86](../../src/components/groups/LevelsTab.tsx#L86): payment completed = emerald-100/700, pending amber
- [src/components/student/PaymentsTab.tsx:63](../../src/components/student/PaymentsTab.tsx#L63): payment status bg-green-100/red-100 (also 123-124, 218-234)
- [src/components/attendance/StudentInfo.tsx:26](../../src/components/attendance/StudentInfo.tsx#L26): due = bg-error-container text-error (doc-correct, conflicts with LevelsTab amber)
- [src/components/attendance/AttendanceCell.tsx:17](../../src/components/attendance/AttendanceCell.tsx#L17): present text-green-600, absent text-red-600 (22)
- [src/components/attendance/AttendanceMobileSheet.tsx:285](../../src/components/attendance/AttendanceMobileSheet.tsx#L285): present emerald-100/700, absent red-100/700
- [src/components/student/OverviewTab.tsx:91](../../src/components/student/OverviewTab.tsx#L91): present green-500, absent red-500

</details>

**Fix:** Build one StatusChip with a status-to-token map and replace the ~15 local maps. Amber stays the only warning hue. Needs the status-chip decision first.

**Live check:**

- *confirmed visually* (mobile-390): 'Active' renders 4 ways: a green pill with a dot (courses), green text with a dot (staff), a teal-grey pill (notifications), and a larger green pill (group detail).
- *confirmed visually* (components-tokens): On one page (groups_id), the group header shows 'Active' as a green pill with a dot, but the Level 1 card shows 'Active' in amber/yellow. Courses uses a green chip with a dot. Staff uses a dot plus green text with no chip. Evidence: [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/staff.png](evidence/admin/1440/en/staff.jpg)

### UX-22

**Primary and danger buttons use six fills instead of secondary** · #91 · Tokens, Components

**Why it matters:** The main call-to-action is teal, blue, teal-600, green, navy or near-black depending on the module, so 'teal means do it' is lost. Danger buttons mix red-600 and bg-error.

**Canonical:** bg-secondary text-on-secondary/white: 53 class strings. ActionButton variant=primary.

**Verified occurrences:**

- [src/components/common/ModalFooter.tsx:62](../../src/components/common/ModalFooter.tsx#L62): default confirm slate-900; danger red-600 at 61
- [src/components/common/ConfirmDialog.tsx:83](../../src/components/common/ConfirmDialog.tsx#L83): info confirm blue-600
- [src/pages/TasksPage.tsx:53](../../src/pages/TasksPage.tsx#L53): teal-600 primary
- [src/components/enrollments/EditEnrollmentModal.tsx:152](../../src/components/enrollments/EditEnrollmentModal.tsx#L152): blue-600 save

<details><summary>All 18 occurrences (from the scan)</summary>

- [src/components/common/ModalFooter.tsx:62](../../src/components/common/ModalFooter.tsx#L62): default confirm = bg-slate-900 (shared component)
- [src/components/common/ConfirmDialog.tsx:83](../../src/components/common/ConfirmDialog.tsx#L83): info (the default variant) confirm = bg-blue-600
- [src/pages/TasksPage.tsx:53](../../src/pages/TasksPage.tsx#L53): bg-teal-600 primary
- [src/components/tasks/CreateTaskModal.tsx:309](../../src/components/tasks/CreateTaskModal.tsx#L309): bg-teal-600
- [src/components/tasks/TimeLogPanel.tsx:88](../../src/components/tasks/TimeLogPanel.tsx#L88): bg-teal-600
- [src/components/tasks/CommentsFeed.tsx:86](../../src/components/tasks/CommentsFeed.tsx#L86): bg-teal-600
- [src/components/enrollments/EditEnrollmentModal.tsx:152](../../src/components/enrollments/EditEnrollmentModal.tsx#L152): bg-blue-600 save
- [src/components/enrollments/ModifyEnrollmentPanel.tsx:284](../../src/components/enrollments/ModifyEnrollmentPanel.tsx#L284): bg-blue-600 + shadow-blue-600/20
- [src/components/enrollments/DropEnrollmentPanel.tsx:262](../../src/components/enrollments/DropEnrollmentPanel.tsx#L262): bg-slate-800 step button; danger uses bg-error at 293
- [src/pages/FinancePage.tsx:143](../../src/pages/FinancePage.tsx#L143): bg-green-600 px-3 py-1 rounded
- [src/components/staff/EmployeeDetailModal.tsx:41](../../src/components/staff/EmployeeDetailModal.tsx#L41): bg-green-600 (also 118)
- [src/pages/StudentDetailPage.tsx:409](../../src/pages/StudentDetailPage.tsx#L409): bg-green-600; danger bg-red-600 at 378
- [src/pages/DirectoryPage.tsx:742](../../src/pages/DirectoryPage.tsx#L742): bg-primary (black)
- [src/components/crm/WaitingStudentCard.tsx:107](../../src/components/crm/WaitingStudentCard.tsx#L107): bg-primary text-on-primary
- [src/components/common/ActionButton.tsx:71](../../src/components/common/ActionButton.tsx#L71): danger = bg-red-600 (vs bg-error token)
- [src/pages/CompetitionsPage.tsx:173](../../src/pages/CompetitionsPage.tsx#L173): danger bg-red-600
- [src/components/student/ActivityHistoryTab.tsx:121](../../src/components/student/ActivityHistoryTab.tsx#L121): bg-primary
- [src/components/certificates/CertificatesHeader.tsx:32](../../src/components/certificates/CertificatesHeader.tsx#L32): bg-primary

</details>

**Fix:** Set the ModalFooter and ConfirmDialog defaults to bg-secondary. Swap the listed primaries to <ActionButton variant="primary">. Move danger to bg-error after the danger-colour decision.

**Live check:**

- *confirmed visually* (mobile-390): Primary and danger buttons look different from page to page at 390. Certificates uses a black 'Generate' button. Tasks uses a lighter teal 'New Task'. Team and competition detail use a solid red Delete, while student and parent detail use an outlined red Delete.
- *confirmed visually* (tablet-1024): 'New Task' is a lighter teal-600 next to the dark secondary 'Create Course' and 'Create Competition'. Competition cards use a third style: mint/cyan 'View Details' pills. Evidence: [admin/1024/en/tasks.png](evidence/admin/1024/en/tasks.jpg), [admin/1024/en/competitions.png](evidence/admin/1024/en/competitions.jpg), [admin/1024/en/courses.png](evidence/admin/1024/en/courses.jpg)
- *confirmed visually* (components-tokens): Primary is black on Certificates ('Generate'), lighter teal on Tasks ('New Task'), dark teal elsewhere. Delete looks different on each page: solid red (competitions_id, teams_id), red-tinted (courses_id), red outline (students_id, parents_id). The 'View Details' mint pill on competitions is a fourth style. Evidence: [admin/1440/en/certificates.png](evidence/admin/1440/en/certificates.jpg), [admin/1440/en/tasks.png](evidence/admin/1440/en/tasks.jpg), [admin/1440/en/competitions_id.png](evidence/admin/1440/en/competitions_id.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/students_id.png](evidence/admin/1440/en/students_id.jpg), [admin/1440/en/parents_id.png](evidence/admin/1440/en/parents_id.jpg)

### UX-23

**Page headers hand-rolled: h1 drift, fixed px-8 gutters, three max-widths** · #92 · Navigation, Components, Tokens

**Why it matters:** Title size, font and colour change between pages, and the copy-pasted headers keep 32px gutters at 390px. Content width jumps between 1400, 1680 and 1700px.

**Canonical:** PageHeader.tsx:46-50: px-4 sm:px-6 lg:px-8 with h1 font-headline text-3xl font-bold text-on-surface. max-w-[1680px] (8 uses) ties max-w-[1400px] (8 uses); 1700px has 1 use.

**Verified occurrences:**

- [src/pages/FinancePage.tsx:117](../../src/pages/FinancePage.tsx#L117): copy-paste header, px-8, max-w-[1700px], hardcoded English title 'Finance' at 119
- [src/pages/TasksPage.tsx:47](../../src/pages/TasksPage.tsx#L47): h1 text-2xl text-slate-900
- [src/components/courses/CourseInfoCard.tsx:18](../../src/components/courses/CourseInfoCard.tsx#L18): h1 text-2xl, no font-headline
- [src/components/common/layout/EntityPageHeader.tsx:76](../../src/components/common/layout/EntityPageHeader.tsx#L76): px-8, not responsive

<details><summary>All 20 occurrences (from the scan)</summary>

- [src/pages/CompetitionsPage.tsx:77](../../src/pages/CompetitionsPage.tsx#L77): Copy-pasted PageHeader markup with fixed px-8
- [src/pages/EnrollmentsPage.tsx:78](../../src/pages/EnrollmentsPage.tsx#L78): Copy-paste, px-8
- [src/pages/FinancePage.tsx:117](../../src/pages/FinancePage.tsx#L117): Copy-paste, px-8
- [src/components/groups/GroupsHeader.tsx:19](../../src/components/groups/GroupsHeader.tsx#L19): Copy-paste (responsive px)
- [src/pages/ParentDetailPage.tsx:133](../../src/pages/ParentDetailPage.tsx#L133): Hand-rolled copy of EntityPageHeader
- [src/pages/CompetitionDetailPage.tsx:120](../../src/pages/CompetitionDetailPage.tsx#L120): Hand-rolled copy of EntityPageHeader
- [src/pages/CompetitionEditPage.tsx:56](../../src/pages/CompetitionEditPage.tsx#L56): Hand-rolled header
- [src/pages/TeamDetailPage.tsx:271](../../src/pages/TeamDetailPage.tsx#L271): Hand-rolled copy of EntityPageHeader
- [src/pages/TasksPage.tsx:47](../../src/pages/TasksPage.tsx#L47): h1 text-2xl text-slate-900 (raw slate, not on-surface)
- [src/components/courses/CoursesHeader.tsx:18](../../src/components/courses/CoursesHeader.tsx#L18): h1 text-2xl, no font-headline, icon not aria-hidden
- [src/components/groups/detail/GroupInfoCard.tsx:74](../../src/components/groups/detail/GroupInfoCard.tsx#L74): h1 inside a card, text-2xl font-extrabold slate-900
- [src/components/courses/CourseInfoCard.tsx:18](../../src/components/courses/CourseInfoCard.tsx#L18): h1 inside a card, text-2xl slate-900, no font-headline
- [src/pages/CapabilitiesPage.tsx:102](../../src/pages/CapabilitiesPage.tsx#L102): Gradient text-4xl/5xl on a dark theme, unlike every other page
- [src/pages/DashboardPage.tsx:140](../../src/pages/DashboardPage.tsx#L140): Desktop dashboard has no h1 (breadcrumb only)
- [src/pages/FinancePage.tsx:119](../../src/pages/FinancePage.tsx#L119): hand copy of PageHeader h1
- [src/pages/EnrollmentsPage.tsx:80](../../src/pages/EnrollmentsPage.tsx#L80): hand copy
- [src/pages/CompetitionsPage.tsx:80](../../src/pages/CompetitionsPage.tsx#L80): hand copy
- [src/components/groups/GroupsHeader.tsx:22](../../src/components/groups/GroupsHeader.tsx#L22): hand copy
- [src/components/common/layout/EntityPageHeader.tsx:76](../../src/components/common/layout/EntityPageHeader.tsx#L76): shared entity header px-8 py-6 non-responsive
- [src/pages/TasksPage.tsx:46](../../src/pages/TasksPage.tsx#L46): px-8 py-6 header block

</details>

**Fix:** Use PageHeader on the list pages and EntityPageHeader on the detail pages. Make EntityPageHeader padding responsive, change body p-8 to p-4 md:p-8, and choose a single max width. 1680 and 1400 are tied, so this needs a decision.

**Live check:**

- *confirmed visually* (tablet-1024): Tasks h1 is visibly smaller than the Finance/Reports h1. The Finance title stays English 'Finance' in AR. The px-8 gutters themselves look fine at 1024; the drift shows only in h1 size. Evidence: [admin/1024/en/tasks.png](evidence/admin/1024/en/tasks.jpg), [admin/1024/en/finance.png](evidence/admin/1024/en/finance.jpg), [admin/1024/ar/finance.png](evidence/admin/1024/ar/finance.jpg)
- *confirmed visually* (components-tokens): Tasks h1 is visibly smaller and has no white header band. Courses puts an icon before its h1. Directory and Certificates show the count in grey parentheses, while Groups puts it inside the h1 at full weight. courses_id and groups_id have no page header band at all. Staff, Reports, Settings, Notifications and Directory have a faint '$ # >' pattern behind the header that the other pages lack. Evidence: [admin/1440/en/groups.png](evidence/admin/1440/en/groups.jpg), [admin/1440/en/directory.png](evidence/admin/1440/en/directory.jpg), [admin/1440/en/tasks.png](evidence/admin/1440/en/tasks.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg)

**Verifier notes:** All lines hold. The max-width counting claim is wrong: 1680px and 1400px each appear 8 times and 1700px once, so 1680 is not a majority. The fix now flags this as a decision instead of assuming 1680.

### UX-24

**Empty states hand-rolled instead of EmptyState** · #93 · Components, A11y/Feedback

**Why it matters:** 'Nothing here' looks different on every list: icon size, card vs bare text, padding, and often low-contrast grey.

**Canonical:** common/EmptyState: 20 uses in 15 files.

**Verified occurrences:**

- [src/pages/DashboardPage.tsx:93](../../src/pages/DashboardPage.tsx#L93): bordered card with text-4xl icon
- [src/pages/DirectoryPage.tsx:488](../../src/pages/DirectoryPage.tsx#L488): bare block, text-5xl icon, text-slate-400
- [src/pages/TeamDetailPage.tsx:382](../../src/pages/TeamDetailPage.tsx#L382): bare <p>
- [src/components/attendance/AttendanceGrid.tsx:487](../../src/components/attendance/AttendanceGrid.tsx#L487): ad-hoc text-outline-variant (low contrast)

<details><summary>All 22 occurrences (from the scan)</summary>

- [src/pages/DashboardPage.tsx:92](../../src/pages/DashboardPage.tsx#L92): bordered card + icon (also :163)
- [src/pages/DirectoryPage.tsx:487](../../src/pages/DirectoryPage.tsx#L487): text-5xl inbox icon, slate-400 (also :603, :689, :844, :891)
- [src/pages/CertificatesPage.tsx:164](../../src/pages/CertificatesPage.tsx#L164): text-4xl icon, py-20
- [src/pages/CompetitionsPage.tsx:112](../../src/pages/CompetitionsPage.tsx#L112): text-4xl icon, py-12
- [src/pages/CompetitionDetailPage.tsx:261](../../src/pages/CompetitionDetailPage.tsx#L261): text-4xl icon, py-8
- [src/pages/TeamDetailPage.tsx:381](../../src/pages/TeamDetailPage.tsx#L381): bare <p>
- [src/pages/ParentDetailPage.tsx:225](../../src/pages/ParentDetailPage.tsx#L225): bare <p>
- [src/components/finance/UnpaidEnrollmentsPanel.tsx:247](../../src/components/finance/UnpaidEnrollmentsPanel.tsx#L247): text-6xl icon, p-12 card
- [src/components/finance/TodayReceiptsList.tsx:286](../../src/components/finance/TodayReceiptsList.tsx#L286): text-5xl icon card
- [src/components/competitions/TeamsTab.tsx:98](../../src/components/competitions/TeamsTab.tsx#L98): rounded-2xl icon tile, py-16
- [src/components/crm/WaitingListPanel.tsx:125](../../src/components/crm/WaitingListPanel.tsx#L125): bare text h-48
- [src/components/notifications/tabs/LogsTab.tsx:290](../../src/components/notifications/tabs/LogsTab.tsx#L290): table row
- [src/components/settings/UsersTab.tsx:514](../../src/components/settings/UsersTab.tsx#L514): white card text
- [src/components/settings/AuditLogTable.tsx:30](../../src/components/settings/AuditLogTable.tsx#L30): white card text
- [src/components/settings/SessionsActivityTab.tsx:103](../../src/components/settings/SessionsActivityTab.tsx#L103): bare <p> (also :203)
- [src/components/tasks/CommentsFeed.tsx:40](../../src/components/tasks/CommentsFeed.tsx#L40): bare <p> text-slate-400
- [src/components/tasks/TimeLogPanel.tsx:42](../../src/components/tasks/TimeLogPanel.tsx#L42): bare <p> text-slate-400
- [src/pages/GroupsPage.tsx:398](../../src/pages/GroupsPage.tsx#L398): ad-hoc <p>
- [src/components/crm/WaitingListPanel.tsx:77](../../src/components/crm/WaitingListPanel.tsx#L77): also :127
- [src/components/attendance/AttendanceGrid.tsx:488](../../src/components/attendance/AttendanceGrid.tsx#L488): also :497
- [src/components/tasks/TaskListTable.tsx:19](../../src/components/tasks/TaskListTable.tsx#L19): ad-hoc
- [src/components/groups/LevelsTab.tsx:256](../../src/components/groups/LevelsTab.tsx#L256): ad-hoc

</details>

**Fix:** Use <EmptyState icon title message> with one icon size, plus a compact size for inline lists.

**Live check:**

- *confirmed visually* (mobile-390): Each page builds its own empty state: a large icon with grey text on /groups, plain 'No students linked' text on the parent page, and a small centred 'No parent linked / Link a parent' on the student page.
- *confirmed visually* (tablet-1024): Four different empty-state looks: a boxed grey calendar icon (dashboard), a pale grid icon with no container (groups), an icon inside a card (reports), and plain faint text (group detail). Evidence: [admin/1024/en/dashboard.png](evidence/admin/1024/en/dashboard.jpg), [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg), [admin/1024/en/reports.png](evidence/admin/1024/en/reports.jpg), [instructor_a/1024/en/groups_id.png](evidence/instructor_a/1024/en/groups_id.jpg)
- *confirmed visually* (components-tokens): Empty states come in at least four styles: dark-grey icon and dark text in a card (dashboard), very pale icon and slate-400 text with no card (groups), plain left-aligned text (parents_id 'No students linked'), and centred faint two-line text (groups_id 'No students enrolled'). Evidence: [admin/1440/en/dashboard.png](evidence/admin/1440/en/dashboard.jpg), [admin/1440/en/groups.png](evidence/admin/1440/en/groups.jpg), [admin/1440/en/reports.png](evidence/admin/1440/en/reports.jpg), [admin/1440/en/parents_id.png](evidence/admin/1440/en/parents_id.jpg), [admin/1440/en/students_id.png](evidence/admin/1440/en/students_id.jpg), [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg)

### UX-25

**Standard blue and off-token teal/cyan for interactive state and focus rings** · #94 · Tokens

**Why it matters:** DESIGN forbids blue for interactive intent, yet the segmented controls use blue shells and focus rings are blue, teal-500 or cyan depending on the form.

**Canonical:** secondary focus ring/border: 261 uses vs teal-500 38, blue-500 12, cyan-400 12.

**Verified occurrences:**

- [src/components/dashboard/DaySelectorBar.tsx:75](../../src/components/dashboard/DaySelectorBar.tsx#L75): bg-blue-50 border-blue-100 tablist shell
- [src/components/groups/GroupBySelector.tsx:47](../../src/components/groups/GroupBySelector.tsx#L47): bg-blue-50 shell
- [src/components/common/SearchBar.tsx:39](../../src/components/common/SearchBar.tsx#L39): focus ring-cyan-400/70
- [src/components/tasks/CreateTaskModal.tsx:144](../../src/components/tasks/CreateTaskModal.tsx#L144): focus ring/border teal-500

<details><summary>All 15 occurrences (from the scan)</summary>

- [src/components/dashboard/DaySelectorBar.tsx:75](../../src/components/dashboard/DaySelectorBar.tsx#L75): bg-blue-50 border-blue-100 shell; selected border-blue-200 (84)
- [src/components/groups/GroupBySelector.tsx:47](../../src/components/groups/GroupBySelector.tsx#L47): blue-50 shell, blue-200 selected (66)
- [src/components/reports/molecules/ReportDaySelectorBar.tsx:34](../../src/components/reports/molecules/ReportDaySelectorBar.tsx#L34): blue-50 shell
- [src/components/reports/molecules/ReportMonthSelectorBar.tsx:42](../../src/components/reports/molecules/ReportMonthSelectorBar.tsx#L42): blue-50 shell
- [src/components/notifications/tabs/LogsGroupBySelector.tsx:42](../../src/components/notifications/tabs/LogsGroupBySelector.tsx#L42): blue-50 shell
- [src/components/notifications/tabs/LogsFilters.tsx:48](../../src/components/notifications/tabs/LogsFilters.tsx#L48): border-blue-200 selected chip
- [src/components/enrollments/EditEnrollmentModal.tsx:106](../../src/components/enrollments/EditEnrollmentModal.tsx#L106): focus:ring-blue-500/20 focus:border-blue-500
- [src/components/enrollments/ModifyEnrollmentPanel.tsx:242](../../src/components/enrollments/ModifyEnrollmentPanel.tsx#L242): focus blue-500
- [src/components/finance/CreateReceipt/EnrollmentSelection.tsx:15](../../src/components/finance/CreateReceipt/EnrollmentSelection.tsx#L15): selected enrollment bg-blue-600
- [src/components/tasks/CreateTaskModal.tsx:144](../../src/components/tasks/CreateTaskModal.tsx#L144): focus teal-500 (11 occurrences in file)
- [src/pages/TasksPage.tsx:67](../../src/pages/TasksPage.tsx#L67): focus teal-500
- [src/components/common/SearchBar.tsx:39](../../src/components/common/SearchBar.tsx#L39): focus-visible:ring-cyan-400/70 (shared search)
- [src/components/directory/StudentGroupBySelector.tsx:64](../../src/components/directory/StudentGroupBySelector.tsx#L64): ring-cyan-400
- [src/components/directory/AlphabetSlider.tsx:13](../../src/components/directory/AlphabetSlider.tsx#L13): cyan/teal focus
- [src/components/dashboard/MobileDashboardFAB.tsx:81](../../src/components/dashboard/MobileDashboardFAB.tsx#L81): focus:ring-teal-500/30

</details>

**Fix:** Change the selector shells to bg-surface-container-low with border-secondary/20. Swap blue-500/teal-500/cyan-400 focus classes to secondary.

**Live check:**

- *confirmed visually* (mobile-390): The 'View Details' pill on competition cards is a bright cyan fill that matches no other button.
- *confirmed visually* (tablet-1024): Day bars and segmented selectors use bg-blue-50/border-blue-100 on dashboard, finance, reports and groups, next to the teal brand. Evidence: [admin/1024/en/dashboard.png](evidence/admin/1024/en/dashboard.jpg), [admin/1024/en/finance.png](evidence/admin/1024/en/finance.jpg), [admin/1024/en/reports.png](evidence/admin/1024/en/reports.jpg), [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg)
- *confirmed visually* (components-tokens): The course detail 'Details' tab is active in blue, while every other active tab is teal. The day/date bars (dashboard, finance, reports) and the groups toolbar sit on blue-50/blue-100. Competitions uses a bright mint/cyan 'View Details' pill. Evidence: [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/dashboard.png](evidence/admin/1440/en/dashboard.jpg), [admin/1440/en/finance.png](evidence/admin/1440/en/finance.jpg), [admin/1440/en/reports.png](evidence/admin/1440/en/reports.jpg), [admin/1440/en/groups.png](evidence/admin/1440/en/groups.jpg), [admin/1440/en/competitions.png](evidence/admin/1440/en/competitions.jpg)

### UX-26

**Error surfaces split between Tailwind red-* and the error tokens** · #95 · Tokens, A11y/Feedback

**Why it matters:** The same failure looks slightly different from screen to screen (red-50, red-500/10, error-container), and on-error-container cannot be used because tailwind.config.js doesn't define it.

**Canonical:** DESIGN.md error_container + on_error_container. In code, bg-red-50 has 85 uses, bg-red-500/10 has 8 and error-container has 9.

**Verified occurrences:**

- [src/components/common/ErrorState.tsx:23](../../src/components/common/ErrorState.tsx#L23): red-100 / red-600
- [src/components/settings/UsersTab.tsx:258](../../src/components/settings/UsersTab.tsx#L258): bg-red-500/10
- [src/components/enrollments/EditEnrollmentModal.tsx:79](../../src/components/enrollments/EditEnrollmentModal.tsx#L79): bg-error-container/20 + text-error
- [src/pages/GroupsPage.tsx:294](../../src/pages/GroupsPage.tsx#L294): majority bg-red-50

<details><summary>All 12 occurrences (from the scan)</summary>

- [src/components/common/ErrorState.tsx:23](../../src/components/common/ErrorState.tsx#L23): shared error state bg-red-100 / text-red-600 icon
- [src/components/student/PaymentsTab.tsx:188](../../src/components/student/PaymentsTab.tsx#L188): bg-red-50 border-red-100 text-red-700 banner
- [src/components/settings/UsersTab.tsx:258](../../src/components/settings/UsersTab.tsx#L258): bg-red-500/10 text-red-700 (third variant)
- [src/components/settings/ProfileTab.tsx:121](../../src/components/settings/ProfileTab.tsx#L121): bg-red-500/10
- [src/components/common/ErrorMessage.tsx:16](../../src/components/common/ErrorMessage.tsx#L16): inline CSS #ffdad6 / #93000a instead of tokens
- [src/components/enrollments/DropEnrollmentPanel.tsx:293](../../src/components/enrollments/DropEnrollmentPanel.tsx#L293): bg-error text-on-error (token variant)
- [src/components/attendance/AttendanceFooter.tsx:42](../../src/components/attendance/AttendanceFooter.tsx#L42): error token variant
- [src/components/enrollments/EditEnrollmentModal.tsx:79](../../src/components/enrollments/EditEnrollmentModal.tsx#L79): bg-error-container/20 border-error/20 rounded-xl text-error
- [src/components/enrollments/ModifyEnrollmentPanel.tsx:224](../../src/components/enrollments/ModifyEnrollmentPanel.tsx#L224): bg-error-container/20 rounded-xl
- [src/components/attendance/AttendanceGrid.tsx:513](../../src/components/attendance/AttendanceGrid.tsx#L513): bg-error-container/30 border-b
- [src/components/staff/CreateAccountModal.tsx:95](../../src/components/staff/CreateAccountModal.tsx#L95): border-red-200 text-red-600 (vs red-100/red-700)
- [src/pages/GroupsPage.tsx:294](../../src/pages/GroupsPage.tsx#L294): majority style: bg-red-50 border-red-100 text-red-700

</details>

**Fix:** Add on-error-container (#93000a) to the config and use it in ErrorState and FormError. Codemod red-50/100/500-10 to error-container and red-600/700 to text-error. Needs the error-palette decision.

**Live check:** not covered by the capture (expected: /settings Users invalid submit vs /courses create error, admin, 1440)

### UX-27

**Physical text-left/text-right instead of text-start/text-end** · #96 · RTL/Mobile

**Why it matters:** In Arabic, forced text-left headers and rows stay left-aligned while the surrounding content aligns right.

**Canonical:** text-start/text-end: 74 of 100 uses (26 physical).

**Verified occurrences:**

- [src/components/notifications/tabs/LogsTab.tsx:272](../../src/components/notifications/tabs/LogsTab.tsx#L272): table text-left
- [src/components/common/datatable/TableSkeleton.tsx:18](../../src/components/common/datatable/TableSkeleton.tsx#L18): th text-left, plus text-right at 25
- [src/components/finance/TodayReceiptsList.tsx:46](../../src/components/finance/TodayReceiptsList.tsx#L46): text-left
- [src/components/common/SpyCombobox.tsx:318](../../src/components/common/SpyCombobox.tsx#L318): text-left (with border-l-2)

<details><summary>All 15 occurrences (from the scan)</summary>

- [src/components/notifications/tabs/LogsTab.tsx:272](../../src/components/notifications/tabs/LogsTab.tsx#L272): table text-left (also :189 and :286 text-right)
- [src/components/notifications/tabs/AdminSettingsTab.tsx:198](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L198): table text-left
- [src/components/common/datatable/TableSkeleton.tsx:18](../../src/components/common/datatable/TableSkeleton.tsx#L18): text-left / :25 text-right
- [src/components/common/datatable/TableActions.tsx:18](../../src/components/common/datatable/TableActions.tsx#L18): text-right
- [src/components/finance/TodayReceiptsList.tsx:46](../../src/components/finance/TodayReceiptsList.tsx#L46): text-left (also :59, :62, :316, :317 text-right)
- [src/components/finance/UnpaidEnrollmentCard.tsx:38](../../src/components/finance/UnpaidEnrollmentCard.tsx#L38): text-right ml-3
- [src/components/finance/ReceiptDetailPanel.tsx:104](../../src/components/finance/ReceiptDetailPanel.tsx#L104): text-right
- [src/components/reports/organisms/ProgressTab.tsx:54](../../src/components/reports/organisms/ProgressTab.tsx#L54): text-right
- [src/components/crm/StudentMobileCard.tsx:46](../../src/components/crm/StudentMobileCard.tsx#L46): text-left
- [src/components/crm/ParentMobileCard.tsx:19](../../src/components/crm/ParentMobileCard.tsx#L19): text-left
- [src/components/common/SpyCombobox.tsx:318](../../src/components/common/SpyCombobox.tsx#L318): text-left (also :379)
- [src/components/common/StudentMultiSelector.tsx:124](../../src/components/common/StudentMultiSelector.tsx#L124): text-left
- [src/components/dashboard/QuickActionWidget.tsx:31](../../src/components/dashboard/QuickActionWidget.tsx#L31): text-left
- [src/components/common/MetricsStripCards.tsx:48](../../src/components/common/MetricsStripCards.tsx#L48): text-left
- [src/pages/TeamDetailPage.tsx:701](../../src/pages/TeamDetailPage.tsx#L701): text-left

</details>

**Fix:** Swap text-left→text-start and text-right→text-end on the listed lines.

**Live check:**

- *confirmed visually* (rtl-1440): Column order mirrors in the Additional Recipients table (ACTIONS on the left, EMAIL on the right), but header labels and cell text stay left-aligned inside each column instead of start (right) aligned. The Finance receipts table shows the same: TIME, AMOUNT and METHOD are left-aligned and only PAYER is on the right. Evidence: [admin/1440/ar/notifications.png](evidence/admin/1440/ar/notifications.jpg), [admin/1440/ar/finance.png](evidence/admin/1440/ar/finance.jpg)
- *confirmed visually* (tablet-1024): The AR receipts table keeps TIME/AMOUNT/METHOD clustered on the left and PAYER on the right, and the payer name collides with the Cash chip. Evidence: [admin/1024/ar/finance.png](evidence/admin/1024/ar/finance.jpg)

### UX-28

**Physical border-l/border-r dividers mis-draw in RTL** · #97 · RTL/Mobile

**Why it matters:** In Arabic the attendance grid loses its student/session divider and doubles the outer edge. Segment dividers and accent stripes also land on the wrong side.

**Canonical:** border-s/border-e per AGENTS.md section 2: 1 logical use vs 17 physical.

**Verified occurrences:**

- [src/components/attendance/AttendanceHeader.tsx:34](../../src/components/attendance/AttendanceHeader.tsx#L34): border-r (also AttendanceTableBody:26, SessionNotesRow:19, SessionActionsRow:75)
- [src/components/attendance/AttendanceTableBody.tsx:41](../../src/components/attendance/AttendanceTableBody.tsx#L41): border-l (also SessionNotesRow:31, SessionActionsRow:83)
- [src/components/groups/GroupBySelector.tsx:55](../../src/components/groups/GroupBySelector.tsx#L55): divider border-l (also :77; LogsGroupBySelector:50,72; TeamGroupBySelector:65)
- [src/components/finance/CreateReceipt/EnrollmentSelection.tsx:88](../../src/components/finance/CreateReceipt/EnrollmentSelection.tsx#L88): border-l-4 + rounded-r-xl alert with hardcoded dir="rtl" and invalid text-rose-905

<details><summary>All 12 occurrences (from the scan)</summary>

- [src/components/attendance/AttendanceHeader.tsx:34](../../src/components/attendance/AttendanceHeader.tsx#L34): student header border-r
- [src/components/attendance/AttendanceHeader.tsx:47](../../src/components/attendance/AttendanceHeader.tsx#L47): session header border-l
- [src/components/attendance/AttendanceTableBody.tsx:26](../../src/components/attendance/AttendanceTableBody.tsx#L26): student cell border-r
- [src/components/attendance/AttendanceTableBody.tsx:41](../../src/components/attendance/AttendanceTableBody.tsx#L41): status cell border-l
- [src/components/attendance/SessionActionsRow.tsx:75](../../src/components/attendance/SessionActionsRow.tsx#L75): border-r (also :83 border-l)
- [src/components/attendance/SessionNotesRow.tsx:19](../../src/components/attendance/SessionNotesRow.tsx#L19): border-r (also :31 border-l)
- [src/components/groups/GroupBySelector.tsx:55](../../src/components/groups/GroupBySelector.tsx#L55): segment divider border-l (also :77)
- [src/components/competitions/TeamGroupBySelector.tsx:65](../../src/components/competitions/TeamGroupBySelector.tsx#L65): segment divider border-l
- [src/components/notifications/tabs/LogsGroupBySelector.tsx:50](../../src/components/notifications/tabs/LogsGroupBySelector.tsx#L50): border-l pl-1 (also :72 ml-auto pl-1 border-l)
- [src/components/common/SpyCombobox.tsx:312](../../src/components/common/SpyCombobox.tsx#L312): pane divider border-r; :318 active indicator border-l-2
- [src/components/finance/CreateReceipt/EnrollmentSelection.tsx:88](../../src/components/finance/CreateReceipt/EnrollmentSelection.tsx#L88): alert border-l-4 + rounded-r-xl
- [src/components/notifications/tabs/LogsTab.tsx:376](../../src/components/notifications/tabs/LogsTab.tsx#L376): error accent border-l-4

</details>

**Fix:** border-l→border-s, border-r→border-e, rounded-r→rounded-e, pl→ps. Remove the hardcoded dir="rtl" in EnrollmentSelection. Re-run src/tests/attendance/.

**Live check:**

- *not visible* (rtl-1440): The dashboard has no groups scheduled on the captured day, so no attendance grid renders. Evidence: [admin/1440/ar/dashboard.png](evidence/admin/1440/ar/dashboard.jpg)

### UX-29

**Mutation success reported three ways: toast, inline banner, or nothing** · #98 · Components, A11y/Feedback

**Why it matters:** Most saves confirm with a toast, Finance and Settings use inline banners, and Teams, Competitions and Parents show nothing, so users can't tell whether those saves worked.

**Canonical:** showToast(msg, 'success') via ToastHost: 29 files.

**Verified occurrences:**

- [src/pages/FinancePage.tsx:138](../../src/pages/FinancePage.tsx#L138): green-50 banner, cleared after 5s (setTimeout at 94)
- [src/components/settings/ProfileTab.tsx:126](../../src/components/settings/ProfileTab.tsx#L126): inline secondary/15 success box with role=alert
- [src/pages/TeamDetailPage.tsx:183](../../src/pages/TeamDetailPage.tsx#L183): handleRemoveMember: error only, no success feedback; no showToast in file
- [src/pages/ParentDetailPage.tsx:78](../../src/pages/ParentDetailPage.tsx#L78): update success path closes the modal silently; no toast in file

<details><summary>All 10 occurrences (from the scan)</summary>

- [src/pages/FinancePage.tsx:137](../../src/pages/FinancePage.tsx#L137): green-50 banner, setTimeout 5s at :94, no role
- [src/components/settings/ProfileTab.tsx:125](../../src/components/settings/ProfileTab.tsx#L125): profileSuccess bg-secondary/15 banner
- [src/components/settings/ProfileTab.tsx:207](../../src/components/settings/ProfileTab.tsx#L207): passwordSuccess banner
- [src/components/settings/UsersTab.tsx:549](../../src/components/settings/UsersTab.tsx#L549): createSuccess banner inside modal
- [src/components/settings/UsersTab.tsx:624](../../src/components/settings/UsersTab.tsx#L624): resetSuccess banner inside modal
- [src/pages/TeamDetailPage.tsx:183](../../src/pages/TeamDetailPage.tsx#L183): remove member/add/pay/refund: no success feedback (0 showToast in file)
- [src/pages/CompetitionsPage.tsx:40](../../src/pages/CompetitionsPage.tsx#L40): create/delete: no success feedback
- [src/pages/ParentDetailPage.tsx:78](../../src/pages/ParentDetailPage.tsx#L78): update: no success feedback
- [src/components/crm/LinkParentModal.tsx:83](../../src/components/crm/LinkParentModal.tsx#L83): link/unlink: no success feedback
- [src/components/enrollments/EditEnrollmentModal.tsx:63](../../src/components/enrollments/EditEnrollmentModal.tsx#L63): closes with no success feedback

</details>

**Fix:** Replace the setXSuccess state with showToast(t(...), 'success'), and add toasts where nothing is shown. Keep the Finance PDF link in the receipt list.

**Live check:**

- *not visible* (a11y-feedback-public): At capture time the modal had closed and no success message of any kind was on screen. The user gets no feedback until the refetch-gated toast appears. Evidence: [flows/1440/en/course_create_success.png](evidence/flows/1440/en/course_create_success.jpg)
- *confirmed visually* (gap capture (orchestrator)): A failed Notifications toggle reports its error in an inline red banner ("Failed to toggle enrollment created"), not the global toast. The banner is still there 3.6s later, and it is English inside the AR UI. This is yet another feedback channel next to the toast. Evidence: [gaps/ux12_error_toast_t0_en.png](evidence/gaps/ux12_error_toast_t0_en.jpg), [gaps/ux12_error_toast_t3s_en.png](evidence/gaps/ux12_error_toast_t3s_en.jpg), [gaps/ux12_error_toast_t0_ar.png](evidence/gaps/ux12_error_toast_t0_ar.jpg)

### UX-30

**Validation errors only in a form-level banner, never on the field** · #99 · A11y/Feedback

**Why it matters:** Required-field errors show in one red box at the top of the form. The field isn't highlighted or marked aria-invalid, so in long forms users have to hunt for it.

**Canonical:** No doc rule. The target is field-level text plus a red border, as in ReportEmailSender.tsx:81-86.

**Verified occurrences:**

- [src/components/groups/GroupForm.tsx:93](../../src/components/groups/GroupForm.tsx#L93): course_required goes to the form-level setError
- [src/components/competitions/TeamRegistrationModal.tsx:59](../../src/components/competitions/TeamRegistrationModal.tsx#L59): team_name_required goes to the banner
- [src/components/certificates/CertificateForm.tsx:284](../../src/components/certificates/CertificateForm.tsx#L284): student_name_required goes to the banner
- [src/components/reports/molecules/ReportEmailSender.tsx:82](../../src/components/reports/molecules/ReportEmailSender.tsx#L82): field-level outlier (border-red-300 on validationError)

<details><summary>All 11 occurrences (from the scan)</summary>

- [src/components/groups/GroupForm.tsx:93](../../src/components/groups/GroupForm.tsx#L93): course/instructor/name required go to the banner (:93, :98, :103)
- [src/components/competitions/TeamRegistrationModal.tsx:59](../../src/components/competitions/TeamRegistrationModal.tsx#L59): 5 field validations go to the banner (:59-:79)
- [src/components/certificates/CertificateForm.tsx:284](../../src/components/certificates/CertificateForm.tsx#L284): student/track/level required go to the banner (:284-:292)
- [src/components/competitions/CompetitionForm.tsx:36](../../src/components/competitions/CompetitionForm.tsx#L36): name/location required go to the banner
- [src/components/teams/TeamEditModal.tsx:34](../../src/components/teams/TeamEditModal.tsx#L34): also :39
- [src/components/courses/CourseForm.tsx:39](../../src/components/courses/CourseForm.tsx#L39): name required goes to the banner
- [src/components/groups/detail/AddSessionDialog.tsx:160](../../src/components/groups/detail/AddSessionDialog.tsx#L160): date required goes to the banner
- [src/components/settings/ProfileTab.tsx:83](../../src/components/settings/ProfileTab.tsx#L83): password too short/mismatch (:88) go to the banner
- [src/pages/TeamDetailPage.tsx:138](../../src/pages/TeamDetailPage.tsx#L138): invalid amount goes to the banner (:164, :168, :211)
- [src/components/reports/molecules/ReportEmailSender.tsx:82](../../src/components/reports/molecules/ReportEmailSender.tsx#L82): outlier: field-level red border plus message
- [src/components/finance/CreateReceiptPanel.tsx:219](../../src/components/finance/CreateReceiptPanel.tsx#L219): outlier: field-level payment-method error

</details>

**Fix:** Add a shared FieldError (role=alert, aria-describedby) and a per-field errors map; set aria-invalid and border-error and focus the first invalid field.

**Live check:**

- *contradicted* (a11y-feedback-public): Not a banner on auth pages: the empty login submit shows no validation at all. The submit button is disabled while the fields are empty (LoginPage.tsx:111 isSubmitDisabled), so clicking it does nothing and nothing explains why. Logged as a new finding. Evidence: [public/1440/en/login_empty_submit.png](evidence/public/1440/en/login_empty_submit.jpg), [public/1440/ar/login_empty_submit.png](evidence/public/1440/ar/login_empty_submit.jpg), [public/390/en/login.png](evidence/public/390/en/login.jpg)
- *confirmed visually* (flows (orchestrator)): At runtime, validation uses a third and fourth mechanism. The Create Competition and Create Group forms fall back to the browser-native "Please fill out this field." bubble, which the app neither styles nor translates. Create Task and the auth forms keep submit disabled with no hint. Neither shows inline field errors. Evidence: [flows/1440/en/competitions_empty_submit.png](evidence/flows/1440/en/competitions_empty_submit.jpg), [flows/1440/en/groups_empty_submit.png](evidence/flows/1440/en/groups_empty_submit.jpg), [flows/1440/en/tasks_empty_submit.png](evidence/flows/1440/en/tasks_empty_submit.jpg)

### UX-31

**Inline spinners and pulse skeletons instead of LoadingSpinner/Skeleton** · #100 · Components

**Why it matters:** Hand-rolled spinners ignore reduced motion, say nothing to screen readers and vary in colour.

**Canonical:** LoadingSpinner (about 59 importers, motion-safe, role=status); Skeleton/CardSkeleton.

**Verified occurrences:**

- [src/components/crm/LogActivityModal.tsx:410](../../src/components/crm/LogActivityModal.tsx#L410): raw animate-spin, 6 in file; also physical right-8
- [src/pages/TasksPage.tsx:131](../../src/pages/TasksPage.tsx#L131): raw animate-pulse rows
- [src/components/finance/ReceiptDetailPanel.tsx:53](../../src/components/finance/ReceiptDetailPanel.tsx#L53): raw animate-pulse
- [src/components/common/MetricsStripCards.tsx:33](../../src/components/common/MetricsStripCards.tsx#L33): raw animate-pulse inside common/

<details><summary>All 13 occurrences (from the scan)</summary>

- [src/components/crm/LogActivityModal.tsx:410](../../src/components/crm/LogActivityModal.tsx#L410): raw animate-spin span (also :434, :458, :485, :512, :584)
- [src/components/crm/ParentSearchDropdown.tsx:150](../../src/components/crm/ParentSearchDropdown.tsx#L150): raw animate-spin
- [src/components/finance/CreateReceipt/EnrollmentSelection.tsx:43](../../src/components/finance/CreateReceipt/EnrollmentSelection.tsx#L43): raw animate-spin, border-slate-500
- [src/components/student/EnrollmentsTab.tsx:72](../../src/components/student/EnrollmentsTab.tsx#L72): raw animate-spin
- [src/components/notifications/tabs/AdminSettingsTab.tsx:161](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L161): material 'sync' icon animate-spin
- [src/components/attendance/AttendanceMobileSheet.tsx:349](../../src/components/attendance/AttendanceMobileSheet.tsx#L349): material 'refresh' icon spin (has motion-reduce, but bypasses LoadingSpinner)
- [src/pages/TasksPage.tsx:131](../../src/pages/TasksPage.tsx#L131): raw animate-pulse rows (:131-135)
- [src/pages/DirectoryPage.tsx:998](../../src/pages/DirectoryPage.tsx#L998): Suspense fallback raw animate-pulse (also :1019, :1042, :1073)
- [src/components/finance/ReceiptDetailPanel.tsx:53](../../src/components/finance/ReceiptDetailPanel.tsx#L53): raw animate-pulse; title 'Loading...' at :38
- [src/components/finance/TodayReceiptsList.tsx:277](../../src/components/finance/TodayReceiptsList.tsx#L277): raw animate-pulse
- [src/components/finance/UnpaidEnrollmentsPanel.tsx:240](../../src/components/finance/UnpaidEnrollmentsPanel.tsx#L240): raw animate-pulse
- [src/components/common/MetricsStripCards.tsx:33](../../src/components/common/MetricsStripCards.tsx#L33): raw animate-pulse inside a common component
- [src/components/common/cards/MetricSummaryCard.tsx:59](../../src/components/common/cards/MetricSummaryCard.tsx#L59): raw animate-pulse inside a common component

</details>

**Fix:** Use <LoadingSpinner size="sm"/> and Skeleton/CardSkeleton (move CardSkeleton to common/); use motion-safe:animate-pulse.

**Live check:**

- *not visible* (components-tokens): Transient loading state, not captured.

### UX-32

**Raw <table> markup instead of DataTable** · #101 · Components

**Why it matters:** Tables in Settings, Notifications, Tasks and Reports style headers, padding and dividers differently.

**Canonical:** common/DataTable FlatTable (few consumers).

**Verified occurrences:**

- [src/components/tasks/TaskListTable.tsx:26](../../src/components/tasks/TaskListTable.tsx#L26): raw table
- [src/components/settings/AuditLogTable.tsx:36](../../src/components/settings/AuditLogTable.tsx#L36): raw table (already uses text-start)
- [src/components/notifications/tabs/LogsTab.tsx:272](../../src/components/notifications/tabs/LogsTab.tsx#L272): raw table inside DataTableContainer
- [src/components/notifications/tabs/AdminSettingsTab.tsx:198](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L198): raw table inside DataTableContainer

<details><summary>All 9 occurrences (from the scan)</summary>

- [src/components/tasks/TaskListTable.tsx:26](../../src/components/tasks/TaskListTable.tsx#L26): raw table, unstyled thead :27
- [src/components/settings/AuditLogTable.tsx:36](../../src/components/settings/AuditLogTable.tsx#L36): raw table thead bg-slate-50/50
- [src/components/settings/SessionsActivityTab.tsx:208](../../src/components/settings/SessionsActivityTab.tsx#L208): raw table thead bg-slate-50/50
- [src/components/notifications/tabs/LogsTab.tsx:272](../../src/components/notifications/tabs/LogsTab.tsx#L272): raw table in DataTableContainer
- [src/components/notifications/tabs/AdminSettingsTab.tsx:198](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L198): raw table in DataTableContainer
- [src/components/reports/organisms/RevenueAndCollectionsTab.tsx:117](../../src/components/reports/organisms/RevenueAndCollectionsTab.tsx#L117): raw table, unstyled thead
- [src/components/reports/atoms/ReportSessionDetails.tsx:29](../../src/components/reports/atoms/ReportSessionDetails.tsx#L29): raw table
- [src/components/reports/atoms/ReportPaymentDetails.tsx:69](../../src/components/reports/atoms/ReportPaymentDetails.tsx#L69): raw table
- [src/components/reports/atoms/ReportDebtorsDetails.tsx:32](../../src/components/reports/atoms/ReportDebtorsDetails.tsx#L32): raw table (also :63)

</details>

**Fix:** Migrate TaskListTable, AuditLogTable, SessionsActivityTab, LogsTab and the AdminSettingsTab recipients to <DataTable>. AttendanceGrid and ReportHtmlTable are exempt.

**Live check:**

- *confirmed visually* (components-tokens): Tasks table headers are Title Case, medium weight, with no uppercase. Courses and Notifications use uppercase tracked headers. Finance uses a third, lighter uppercase style with right-aligned columns. Evidence: [admin/1440/en/tasks.png](evidence/admin/1440/en/tasks.jpg), [admin/1440/en/notifications.png](evidence/admin/1440/en/notifications.jpg), [admin/1440/en/finance.png](evidence/admin/1440/en/finance.jpg)

### UX-34

**Stacked sticky headers fight for top:0** · #103 · Navigation

**Why it matters:** On several pages a second sticky z-40 header pins at top:0 under the sticky z-40 TopNavbar, so the two overlap on scroll; on other pages this doesn't happen.

**Canonical:** PageHeader sticky={false}, as on Notifications and Settings: only 2 pages. PageHeader defaults to sticky=true and is used in 7 files.

**Verified occurrences:**

- [src/components/dashboard/TopNavbar.tsx:14](../../src/components/dashboard/TopNavbar.tsx#L14): sticky top-0 z-40
- [src/pages/FinancePage.tsx:117](../../src/pages/FinancePage.tsx#L117): second sticky top-0 z-40 header after TopNavbar at 115
- [src/pages/DirectoryPage.tsx:347](../../src/pages/DirectoryPage.tsx#L347): PageHeader with sticky default, after TopNavbar at 344
- [src/components/common/layout/EntityPageHeader.tsx:76](../../src/components/common/layout/EntityPageHeader.tsx#L76): second sticky top-0 z-40 header

<details><summary>All 14 occurrences (from the scan)</summary>

- [src/components/dashboard/TopNavbar.tsx:14](../../src/components/dashboard/TopNavbar.tsx#L14): sticky top-0 z-40
- [src/pages/CompetitionsPage.tsx:77](../../src/pages/CompetitionsPage.tsx#L77): Second sticky top-0 z-40 header
- [src/pages/EnrollmentsPage.tsx:78](../../src/pages/EnrollmentsPage.tsx#L78): Second sticky header
- [src/pages/FinancePage.tsx:117](../../src/pages/FinancePage.tsx#L117): Second sticky header
- [src/components/groups/GroupsHeader.tsx:19](../../src/components/groups/GroupsHeader.tsx#L19): Second sticky header
- [src/pages/CompetitionDetailPage.tsx:120](../../src/pages/CompetitionDetailPage.tsx#L120): Second sticky header
- [src/pages/CompetitionEditPage.tsx:56](../../src/pages/CompetitionEditPage.tsx#L56): Second sticky header
- [src/pages/TeamDetailPage.tsx:271](../../src/pages/TeamDetailPage.tsx#L271): Second sticky header
- [src/pages/ParentDetailPage.tsx:133](../../src/pages/ParentDetailPage.tsx#L133): Second sticky header
- [src/components/common/layout/EntityPageHeader.tsx:76](../../src/components/common/layout/EntityPageHeader.tsx#L76): Second sticky header (StudentDetail)
- [src/pages/DirectoryPage.tsx:347](../../src/pages/DirectoryPage.tsx#L347): PageHeader with default sticky=true
- [src/pages/ReportsPage.tsx:21](../../src/pages/ReportsPage.tsx#L21): PageHeader with default sticky=true
- [src/pages/StaffPage.tsx:159](../../src/pages/StaffPage.tsx#L159): PageHeader with default sticky=true
- [src/components/certificates/CertificatesHeader.tsx:17](../../src/components/certificates/CertificatesHeader.tsx#L17): PageHeader with default sticky=true

</details>

**Fix:** Default PageHeader to sticky=false and remove sticky from the ad-hoc headers, or offset them with top-16.

**Live check:**

- *not visible* (nav-roles): No shot in this slice is captured after scrolling, so the stacked sticky headers cannot be seen.
- *confirmed visually* (mobile-390): On the scrolled full-page capture of /enrollments, the page header ('Enrollments ...') is stuck mid-page and covers the '1. Select Student' section. The unscrolled flow shot shows the section exists. The capture mode may exaggerate this.
- *confirmed visually* (gap capture (orchestrator)): After scrolling 700px on /directory (1440), the sticky "Student Directory" PageHeader sits at top:0 over the sticky TopNavbar: the breadcrumb and the New Enrollment CTA disappear under it. On /finance, /students/:id and /groups only a sliver of the TopNavbar shows at the top edge. At 390 no header stays pinned at all, so the title and actions scroll away. Evidence: [gaps/ux34_sticky_directory_1440.png](evidence/gaps/ux34_sticky_directory_1440.jpg), [gaps/ux34_sticky_finance_1440.png](evidence/gaps/ux34_sticky_finance_1440.jpg), [gaps/ux34_sticky_directory_390.png](evidence/gaps/ux34_sticky_directory_390.jpg)

**Verifier notes:** All lines are exact. The canonical count is wrong: sticky={false} is used only twice (NotificationsPage:69, SettingsPage:181), not on 7 of 20 pages, so it is the minority, not a canonical majority. The '13 pages' figure was not verified; 16 files under pages/components contain 'sticky top-0'.

### UX-35

**App shell and fixed chrome pinned to physical sides in RTL** · #104 · Navigation, RTL/Mobile

**Why it matters:** In Arabic the sidebar stays left, the drawer slides in from the right and the FAB stays bottom-right, while Toast already mirrors, so the shell is half mirrored.

**Canonical:** Logical positioning as in Toast.tsx:38 (end-4).

**Verified occurrences:**

- [src/components/layout/Sidebar.tsx:82](../../src/components/layout/Sidebar.tsx#L82): fixed left-0
- [src/components/layout/AppLayout.tsx:10](../../src/components/layout/AppLayout.tsx#L10): lg:ml-64
- [src/components/tasks/TaskDetailDrawer.tsx:89](../../src/components/tasks/TaskDetailDrawer.tsx#L89): fixed right-0
- [src/components/dashboard/MobileDashboardFAB.tsx:41](../../src/components/dashboard/MobileDashboardFAB.tsx#L41): fixed right-4

<details><summary>All 8 occurrences (from the scan)</summary>

- [src/components/layout/Sidebar.tsx:82](../../src/components/layout/Sidebar.tsx#L82): fixed left-0 (should be start-0)
- [src/components/layout/AppLayout.tsx:10](../../src/components/layout/AppLayout.tsx#L10): lg:ml-64 (should be lg:ms-64)
- [src/components/layout/Sidebar.tsx:88](../../src/components/layout/Sidebar.tsx#L88): Brand button text-left (should be text-start)
- [src/App.tsx:77](../../src/App.tsx#L77): Skip link focus:left-4 (should be focus:start-4)
- [src/components/tasks/TaskDetailDrawer.tsx:89](../../src/components/tasks/TaskDetailDrawer.tsx#L89): drawer fixed right-0
- [src/components/dashboard/MobileDashboardFAB.tsx:41](../../src/components/dashboard/MobileDashboardFAB.tsx#L41): FAB fixed right-4
- [src/components/common/SpyCombobox.tsx:279](../../src/components/common/SpyCombobox.tsx#L279): dropdown left-0 sm:left-auto
- [src/components/common/cards/EntityDetailCard.tsx:58](../../src/components/common/cards/EntityDetailCard.tsx#L58): hero decoration right-0 translate-x-1/2 (cosmetic)

</details>

**Fix:** Sidebar start-0 and text-start, AppLayout lg:ms-64 (same commit), drawer end-0, FAB end-4, skip link focus:start-4, SpyCombobox start-0.

**Live check:**

- *confirmed visually* (nav-roles): In AR the sidebar stays pinned on the physical left while the content mirrors. Evidence: [admin/1440/ar/groups_id.png](evidence/admin/1440/ar/groups_id.jpg)
- *confirmed visually* (rtl-1440): In every AR page the sidebar stays pinned on the physical left, while the content, breadcrumb and header button are mirrored (breadcrumb on the right, 'New Enrollment' on the left). The sidebar contents are right-aligned inside a left-docked rail. The sidebar also stops at 900px on tall captures (groups_id, settings, notifications), but EN does the same, so that is a capture artifact. Evidence: [admin/1440/ar/dashboard.png](evidence/admin/1440/ar/dashboard.jpg), [admin/1440/ar/finance.png](evidence/admin/1440/ar/finance.jpg), [admin/1440/ar/groups_id.png](evidence/admin/1440/ar/groups_id.jpg)
- *confirmed visually* (mobile-390): In en the FAB sits at the right edge (x≈346). In ar it floats near the middle (x≈254): it is neither mirrored to the left nor at the right edge. MobileDashboardFAB.tsx:41 uses 'fixed right-4 ... items-end'. Under RTL, items-end pushes the button to the left side of a wide container. BottomNav and MobileNavSheet grid order mirror correctly.
- *confirmed visually* (tablet-1024): In AR the Sidebar stays on the physical left while content is RTL. On /courses this combines with the overflow bug below, and the sidebar covers page content. Evidence: [admin/1024/ar/dashboard.png](evidence/admin/1024/ar/dashboard.jpg), [admin/1024/ar/groups_id.png](evidence/admin/1024/ar/groups_id.jpg), [admin/1024/ar/courses.png](evidence/admin/1024/ar/courses.jpg)
- *confirmed visually* (a11y-feedback-public): In Arabic the sidebar stays on the physical left while the content, breadcrumb and quick actions mirror. Evidence: [admin/1440/ar/_focus_tab3.png](evidence/admin/1440/ar/_focus_tab3.jpg), [admin/1440/ar/parents_id.png](evidence/admin/1440/ar/parents_id.jpg)

### UX-36

**Lucide and Material Symbols mixed on the same page** · #105 · Tokens

**Why it matters:** Material Symbols is the house icon set, but student detail, the group levels tab and the shared Empty/Error states use Lucide, so mismatched icons sit side by side.

**Canonical:** material-symbols-outlined appears in 140 files; lucide-react in 29.

**Verified occurrences:**

- [src/components/groups/LevelsTab.tsx:3](../../src/components/groups/LevelsTab.tsx#L3): Lucide imports in a file that also uses Material
- [src/components/common/EmptyState.tsx:1](../../src/components/common/EmptyState.tsx#L1): shared state uses Lucide
- [src/components/common/ErrorState.tsx:24](../../src/components/common/ErrorState.tsx#L24): Lucide AlertCircle
- [src/pages/StudentDetailPage.tsx:4](../../src/pages/StudentDetailPage.tsx#L4): Lucide icons

<details><summary>All 8 occurrences (from the scan)</summary>

- [src/components/groups/LevelsTab.tsx:3](../../src/components/groups/LevelsTab.tsx#L3): Lucide import; Material spans at 423, 436 in same component
- [src/components/student/ActivityHistoryTab.tsx:6](../../src/components/student/ActivityHistoryTab.tsx#L6): Lucide import; Material 'add' at 123, 318
- [src/components/enrollments/EnrollPanel.tsx:11](../../src/components/enrollments/EnrollPanel.tsx#L11): Lucide import; Material person_add at 280
- [src/components/groups/detail/GroupInfoCard.tsx:1](../../src/components/groups/detail/GroupInfoCard.tsx#L1): Lucide on group detail header while attendance grid below is Material
- [src/pages/StudentDetailPage.tsx:4](../../src/pages/StudentDetailPage.tsx#L4): Lucide; all student tabs (OverviewTab, PaymentsTab, CoursesTab, …) are Lucide-only
- [src/components/common/EmptyState.tsx:1](../../src/components/common/EmptyState.tsx#L1): shared empty state Lucide (16 consumers, mostly Material pages)
- [src/components/common/ErrorState.tsx:24](../../src/components/common/ErrorState.tsx#L24): Lucide AlertCircle
- [src/components/common/layout/EntityPageHeader.tsx:2](../../src/components/common/layout/EntityPageHeader.tsx#L2): Lucide ArrowLeft/Check

</details>

**Fix:** Migrate the 29 Lucide files to Material Symbols, starting with the shared states and mixed files, then remove lucide-react.

**Live check:**

- *confirmed visually* (components-tokens): On groups_id the 'Attendance & Sessions' tab icon (filled Material 'groups') sits beside thin Lucide outline icons. The groups empty state uses the Material grid_view glyph. Evidence: [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg), [admin/1440/en/groups.png](evidence/admin/1440/en/groups.jpg)

### UX-37

**Field labels at arbitrary 9-11px uppercase** · #106 · Tokens

**Why it matters:** Session, activity and receipt modals use 9-11px labels that are hard to read, especially in Arabic, and look unlike other forms.

**Canonical:** text-sm font-medium text-on-surface on most labels. 50 class strings in the repo combine text-[9/10/11px] with uppercase; that count includes badges.

**Verified occurrences:**

- [src/components/groups/detail/AddSessionDialog.tsx:235](../../src/components/groups/detail/AddSessionDialog.tsx#L235): text-[9px], hardcoded English 'Hours'
- [src/components/attendance/EditSessionModal.tsx:135](../../src/components/attendance/EditSessionModal.tsx#L135): text-[9px]
- [src/components/crm/LogActivityModal.tsx:283](../../src/components/crm/LogActivityModal.tsx#L283): text-[11px] label (9 tiny-size uses in file)
- [src/components/finance/CreateReceiptPanel.tsx:424](../../src/components/finance/CreateReceiptPanel.tsx#L424): text-[11px] label, invalid class text-slate-555

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/components/groups/detail/AddSessionDialog.tsx:235](../../src/components/groups/detail/AddSessionDialog.tsx#L235): text-[9px] 'Hours' label; text-[10/11px] labels at 229, 323, 365, 385, 422
- [src/components/attendance/EditSessionModal.tsx:135](../../src/components/attendance/EditSessionModal.tsx#L135): text-[9px] label; tiny labels 129, 236, 276, 294, 329
- [src/components/attendance/AttendanceMobileSheet.tsx:306](../../src/components/attendance/AttendanceMobileSheet.tsx#L306): text-[9px] status badge (also 315)
- [src/components/crm/LogActivityModal.tsx:283](../../src/components/crm/LogActivityModal.tsx#L283): text-[10/11px] labels (283, 301, 317, 333, 348, 360, 382)
- [src/components/finance/CreateReceiptPanel.tsx:424](../../src/components/finance/CreateReceiptPanel.tsx#L424): text-[11px] labels (also 473)
- [src/components/attendance/StudentInfo.tsx:14](../../src/components/attendance/StudentInfo.tsx#L14): billing chip text-[10px]

</details>

**Fix:** Field labels use text-sm font-medium text-on-surface; badges use text-xs (12px minimum).

**Live check:**

- *confirmed visually* (components-tokens): groups_id level cards use about 10px uppercase labels (START DATE, PAID STUDENTS) next to about 12px uppercase labels (INSTRUCTOR, GROUP NOTES). Settings uses uppercase field labels, while other forms (competitions_id_edit) use sentence-case labels. Evidence: [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [admin/1440/en/settings.png](evidence/admin/1440/en/settings.jpg)

### UX-38

**Header action rows don't wrap at 390px, clipping buttons** · #107 · RTL/Mobile

**Why it matters:** PageHeader keeps title and actions in one non-wrapping row inside overflow-hidden, so on phones the Add and Generate buttons may be cut off.

**Canonical:** A row that stacks on small screens, as CoursesHeader does (flex-col md:flex-row at line 17).

**Verified occurrences:**

- [src/components/common/PageHeader.tsx:48](../../src/components/common/PageHeader.tsx#L48): flex items-end justify-between, no wrap, parent overflow-hidden at 46
- [src/components/common/PageHeader.tsx:62](../../src/components/common/PageHeader.tsx#L62): actions flex gap-3, no wrap
- [src/pages/DirectoryPage.tsx:357](../../src/pages/DirectoryPage.tsx#L357): search min-w-[220px] + action button
- [src/components/certificates/CertificatesHeader.tsx:27](../../src/components/certificates/CertificatesHeader.tsx#L27): search w-64 + Generate button

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/components/common/PageHeader.tsx:48](../../src/components/common/PageHeader.tsx#L48): flex items-end justify-between with no wrap; header :46 is overflow-hidden
- [src/components/common/PageHeader.tsx:61](../../src/components/common/PageHeader.tsx#L61): actions flex items-center gap-3 with no wrap
- [src/pages/DirectoryPage.tsx:357](../../src/pages/DirectoryPage.tsx#L357): SearchBar min-w-[220px] + Add button in PageHeader actions
- [src/components/certificates/CertificatesHeader.tsx:27](../../src/components/certificates/CertificatesHeader.tsx#L27): SearchBar w-64 + Generate button
- [src/components/courses/CoursesHeader.tsx:39](../../src/components/courses/CoursesHeader.tsx#L39): search input w-64 beside the Create button in a non-wrapping row (:28)
- [src/components/notifications/tabs/LogsTab.tsx:219](../../src/components/notifications/tabs/LogsTab.tsx#L219): w-64 search in the tablist rightSlot beside the flex-1 tabs

</details>

**Fix:** PageHeader row: flex-col sm:flex-row; actions: flex-wrap; search width w-full sm:w-64.

**Live check:**

- *confirmed visually* (nav-roles): At 390 the /groups header squeezes the title to 'Groups / (0)' on two lines, and the Group-by bar clips 'Filter Groups'. The bigger cause at 390 is page-level horizontal overflow; see the new finding on AppLayout min-w-0. Evidence: [admin/390/en/groups.png](evidence/admin/390/en/groups.jpg), [admin/390/en/courses.png](evidence/admin/390/en/courses.jpg)
- *confirmed visually* (mobile-390): Header rows stay side by side at 390px. The /groups title breaks into 'Groups / (0)' and the description is squeezed into a narrow column. On /certificates the search and the black Generate button push the page to 611px wide. On /competitions/3 the title '1790438969111' runs under the Edit button. Parent and team titles wrap onto 2 lines beside the actions.
- *not visible* (tablet-1024): No clipping at 1024, but header CTAs wrap inside the button ('Create / Group', 'Add / Student') because the row is squeezed next to the sidebar. Evidence: [admin/1024/en/directory.png](evidence/admin/1024/en/directory.jpg), [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg)
- *confirmed visually* (a11y-feedback-public): Pixel widths only; these shots were not opened. The full-page captures at 390 are wider than the viewport on 16 admin routes (courses 1012px, students_id 926px, notifications 694px, reports 653px, directory 619px, certificates 611px). That means horizontal page overflow, consistent with non-wrapping header rows (and possibly tables). Evidence: [admin/390/en/courses.png](evidence/admin/390/en/courses.jpg), [admin/390/en/students_id.png](evidence/admin/390/en/students_id.jpg), [admin/390/en/notifications.png](evidence/admin/390/en/notifications.jpg)

### UX-39

**Inconsistent back navigation on detail pages** · #108 · Navigation

**Why it matters:** Detail pages put the back link in different places or leave it out. Group detail has no back link on its normal view. Team detail goes back through browser history. Course detail puts the link in the body. The Student page arrow (Lucide ArrowLeft) points the wrong way in Arabic.

**Canonical:** A back link in the page header that goes to a fixed parent route. 4 of 7 detail pages do this: Parent, Competition, CompetitionEdit, and Student (via EntityPageHeader). Of those, only Competition and CompetitionEdit also use Material arrow_back with icon-flip-rtl and aria-hidden.

**Verified occurrences:**

- [src/pages/GroupDetailPage.tsx:210](../../src/pages/GroupDetailPage.tsx#L210): Normal view has only TopNavbar and no back link. The only back-to-groups button is in the invalid-id error state (line 155).
- [src/pages/TeamDetailPage.tsx:276](../../src/pages/TeamDetailPage.tsx#L276): The header back button uses navigate(-1). The not-found state does the same (line 252).
- [src/components/common/layout/EntityPageHeader.tsx:85](../../src/components/common/layout/EntityPageHeader.tsx#L85): Uses Lucide ArrowLeft with no icon-flip-rtl, so the Student back arrow is wrong in Arabic.
- [src/pages/CourseDetailPage.tsx:202](../../src/pages/CourseDetailPage.tsx#L202): The back button sits in the page body, not the header, and its icon has no aria-hidden (line 204).
- [src/pages/ParentDetailPage.tsx:139](../../src/pages/ParentDetailPage.tsx#L139): Header back icon has no aria-hidden (adjacent, same pattern).

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/pages/GroupDetailPage.tsx:208](../../src/pages/GroupDetailPage.tsx#L208): Loaded state has no back link; one exists only in the not-found state at :156
- [src/pages/CourseDetailPage.tsx:201](../../src/pages/CourseDetailPage.tsx#L201): Back link inside the body, below TopNavbar; hover:text-slate-700 vs hover:text-on-surface elsewhere
- [src/pages/TeamDetailPage.tsx:274](../../src/pages/TeamDetailPage.tsx#L274): navigate(-1) leaves the app or lands somewhere random on deep links; the others use a fixed route
- [src/components/common/layout/EntityPageHeader.tsx:83](../../src/components/common/layout/EntityPageHeader.tsx#L83): lucide ArrowLeft with no icon-flip-rtl, so it points away from 'back' in AR
- [src/pages/CourseDetailPage.tsx:204](../../src/pages/CourseDetailPage.tsx#L204): arrow_back icon not aria-hidden, read aloud as 'arrow_back'
- [src/pages/ParentDetailPage.tsx:139](../../src/pages/ParentDetailPage.tsx#L139): arrow_back icon not aria-hidden

</details>

**Fix:** Move every detail page to the EntityPageHeader backLink. Change EntityPageHeader to use Material arrow_back with icon-flip-rtl and aria-hidden. Team should go back to its competition and GroupDetail to /groups.

**Live check:**

- *confirmed visually* (nav-roles): /groups/:id has no back link. /teams/:id shows a bare 'Back' (history) where /competitions/:id shows 'Back to Competitions'. The /courses/:id back link sits in the body above the card, with no header band. In the /courses/:id error state (instructor 390, staging 502) the back link disappears entirely and the user is stranded. Evidence: [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg), [admin/390/en/groups_id.png](evidence/admin/390/en/groups_id.jpg), [admin/1440/en/teams_id.png](evidence/admin/1440/en/teams_id.jpg), [admin/1440/en/competitions_id.png](evidence/admin/1440/en/competitions_id.jpg), [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg), [instructor_a/390/en/courses_id.png](evidence/instructor_a/390/en/courses_id.jpg)

**Verifier notes:** The pattern is real, but every cited line was off by 1 to 2 (fixed). The canonical claim '4 of 7 with arrow_back+flip+aria-hidden' was wrong: 4 of 7 pages have a header back link to a fixed parent, but only 2 have the full icon treatment. GroupDetail does have a back button in its invalid-id error state; the normal view has none. Added ParentDetailPage:139 for the missing aria-hidden.

### UX-40

**Lucide directional and logout icons missing icon-flip-rtl** · #109 · RTL/Mobile

**Why it matters:** In Arabic, the Lucide 'go to' arrows and the logout icons point the wrong way, while every Material arrow is flipped.

**Canonical:** icon-flip-rtl on directional icons. All 16 Material arrow/chevron uses have it (15 static icons plus the SlideToConfirm chevron_right). No Lucide directional icon has it.

**Verified occurrences:**

- [src/components/common/cards/EntityDetailCard.tsx:95](../../src/components/common/cards/EntityDetailCard.tsx#L95): ArrowRight, not flipped
- [src/components/common/cards/FamilyCard.tsx:143](../../src/components/common/cards/FamilyCard.tsx#L143): ArrowRight, not flipped
- [src/components/layout/Sidebar.tsx:143](../../src/components/layout/Sidebar.tsx#L143): Material logout icon, not flipped
- [src/components/layout/MobileNavSheet.tsx:150](../../src/components/layout/MobileNavSheet.tsx#L150): Material logout icon, not flipped
- [src/components/settings/SessionsActivityTab.tsx:96](../../src/components/settings/SessionsActivityTab.tsx#L96): Material logout icon, not flipped (adjacent, same pattern)

**Fix:** Add icon-flip-rtl to the listed icons. The EntityPageHeader back arrow is covered by UX-39. PaymentsTab.tsx:209 ArrowUpRight is diagonal; whether to flip it is a judgement call.

**Live check:**

- *confirmed visually* (rtl-1440): The students_id 'back to directory' arrow points left in both EN and AR, so it is not flipped. The courses_id back arrow does point right in AR, so the two detail pages disagree. The Sign Out icon in the sidebar footer is unflipped in AR. The dashboard quick-action arrows do flip correctly. Evidence: [admin/1440/ar/students_id.png](evidence/admin/1440/ar/students_id.jpg), [admin/1440/en/students_id.png](evidence/admin/1440/en/students_id.jpg), [admin/1440/ar/courses_id.png](evidence/admin/1440/ar/courses_id.jpg), [admin/1440/ar/dashboard.png](evidence/admin/1440/ar/dashboard.jpg)

### UX-41

**TopNavbar renders on mobile; MobileTopBar only on Dashboard** · #110 · Navigation

**Why it matters:** On phones, 19 pages show the desktop breadcrumb bar (px-8, h-16, with a button). Only the Dashboard switches to the branded MobileTopBar, and that bar's h1 is the brand name, not the page title.

**Canonical:** AGENTS.md section 5 says TopNavbar is desktop-only. 20 pages render TopNavbar, and only DashboardPage has an isMobile split.

**Verified occurrences:**

- [src/components/dashboard/TopNavbar.tsx:16](../../src/components/dashboard/TopNavbar.tsx#L16): The header has no 'hidden lg:flex'.
- [src/pages/DashboardPage.tsx:73](../../src/pages/DashboardPage.tsx#L73): The only page that uses MobileTopBar.
- [src/components/layout/MobileTopBar.tsx:9](../../src/components/layout/MobileTopBar.tsx#L9): The h1 is the 'TechnoTerminal' brand; the title prop renders as a span.
- [src/pages/CapabilitiesPage.tsx:104](../../src/pages/CapabilitiesPage.tsx#L104): Has no TopNavbar or MobileTopBar; the page draws its own gradient h1.

**Fix:** Render MobileTopBar once in AppLayout and give TopNavbar 'hidden lg:flex'. Make the page title the heading and remove the Dashboard isMobile branch.

**Live check:**

- *confirmed visually* (nav-roles): Only the 390 Dashboard shows the dark MobileTopBar ('TechnoTerminal' / 'Dashboard'). Every other page shows the white desktop breadcrumb bar with the 'New Enrollment' button. Evidence: [admin/390/en/dashboard.png](evidence/admin/390/en/dashboard.jpg), [admin/390/en/groups_id.png](evidence/admin/390/en/groups_id.jpg), [admin/390/en/groups.png](evidence/admin/390/en/groups.jpg), [admin/390/en/courses.png](evidence/admin/390/en/courses.jpg)
- *confirmed visually* (mobile-390): Every non-dashboard page at 390 shows the desktop TopNavbar (a 'Home / X' breadcrumb plus a 'New Enrollment' button). Only /dashboard shows the dark MobileTopBar ('TechnoTerminal / Dashboard'). In ar the breadcrumb leaf stays English ('Courses', 'Directory', 'Finance', 'Competitions').
- *not visible* (tablet-1024): At 1024 only the TopNavbar shows, as intended (this pattern is about 390). Evidence: [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg)

### UX-42

**Dead /attendance route and silent redirects instead of not-found/access-denied** · #111 · Navigation

**Why it matters:** /attendance renders an unstyled 'Attendance' div. Unknown URLs go to /login, and PublicRoute then sends signed-in users on to /dashboard. Role guards also redirect without telling the user why.

**Canonical:** A NotFound/AccessDenied screen. AccessDenied is exported from RoleBasedRoute.tsx:43, but only the tests import it.

**Verified occurrences:**

- [src/App.tsx:104](../../src/App.tsx#L104): Placeholder div
- [src/App.tsx:137](../../src/App.tsx#L137): The wildcard route goes to /login, which then redirects to /dashboard when the user is signed in.
- [src/components/common/RoleBasedRoute.tsx:43](../../src/components/common/RoleBasedRoute.tsx#L43): AccessDenied is used only in tests; the guard itself uses Navigate (line 37).
- [src/components/common/InstructorBlockedRoute.tsx:10](../../src/components/common/InstructorBlockedRoute.tsx#L10): Redirects instructors with a silent Navigate.

**Fix:** Delete the /attendance route. Add a styled NotFound for '*' inside ProtectedRoute. Optionally render AccessDenied from the guards.

**Live check:**

- *confirmed visually* (nav-roles): For an instructor, /directory, /enrollments, /finance, /reports, /staff, /tasks, /settings and /notifications all render the dashboard with no access-denied message. By contrast /teams/:id shows a proper 'Access denied' state (instructor_a/1440/en/teams_id.png). Evidence: [instructor_a/1440/en/directory.png](evidence/instructor_a/1440/en/directory.jpg)
- *confirmed visually* (a11y-feedback-public): Instructors reach /teams/1 from Competitions. Instead of an AccessDenied screen, the page shows the raw backend 403 message 'Access denied. Admin or team coach required.', and the breadcrumb reads 'Competitions'. Evidence: [instructor_a/1440/en/teams_id.png](evidence/instructor_a/1440/en/teams_id.jpg)

### UX-43

**Three different Group-by segmented selectors** · #112 · Components

**Why it matters:** The same control is built three times. Screen readers announce it as radios on Groups and as tabs on Notifications Logs and Teams. The Teams version looks different (slate-100 instead of blue-50, smaller buttons).

**Canonical:** src/components/groups/GroupBySelector.tsx (radiogroup, logical ms/ps).

**Verified occurrences:**

- [src/components/notifications/tabs/LogsGroupBySelector.tsx:42](../../src/components/notifications/tabs/LogsGroupBySelector.tsx#L42): Near-verbatim copy with role=tablist. It uses physical ml-auto/pl-1/border-l where the original uses ms/ps (line 72).
- [src/components/competitions/TeamGroupBySelector.tsx:45](../../src/components/competitions/TeamGroupBySelector.tsx#L45): Different look (bg-slate-100, rounded-xl), role=tablist, and a hardcoded 'Sub-group:' label (line 66).
- [src/components/groups/GroupBySelector.tsx:47](../../src/components/groups/GroupBySelector.tsx#L47): Canonical

**Fix:** Generalise GroupBySelector to take options and an end slot, then delete the two copies.

**Live check:** not covered by the capture (expected: /groups vs /notifications Logs vs /competitions/:id, admin, 1440)

### UX-44

**Hand-rolled pagination in Settings tables** · #113 · Components

**Why it matters:** The three Settings tables have their own 0-indexed Prev/Next buttons and a hardcoded English 'Showing X–Y of Z', instead of the numbered Pagination used on 7 other surfaces.

**Canonical:** common/Pagination: 7 consumers (Directory, Groups, Courses, Staff, Certificates, UnpaidEnrollmentsPanel, LogsTab).

**Verified occurrences:**

- [src/components/settings/UsersTab.tsx:535](../../src/components/settings/UsersTab.tsx#L535): Own Prev/Next (lines 537–538). The 'Showing' text is hardcoded English.
- [src/components/settings/AuditLogTable.tsx:66](../../src/components/settings/AuditLogTable.tsx#L66): Own Prev/Next
- [src/components/settings/SessionsActivityTab.tsx:238](../../src/components/settings/SessionsActivityTab.tsx#L238): Own Prev/Next

**Fix:** Use <Pagination currentPage={page+1} onPageChange={p=>setPage(p-1)}>.

**Live check:** not covered by the capture (expected: /settings tabs, system_admin, 1440)

### UX-62

**Instructor pages call admin-only APIs (403s) and show admin-only actions** · #139 · Navigation · *found at runtime*

**Why it matters:** For an instructor, /groups and /groups/:id fire GET /hr/employees, which returns 403 (admin/system_admin only). Those pages still offer the 'Instructor' group-by, 'Create Group', and New Level/edit/archive/delete on the group. /students/:id offers Edit, Delete, a Payments tab and 'Link a parent'. Actions the backend refuses are shown as available. This is beyond UX-01, which covers nav links only.

**Source:** src/pages/GroupsPage.tsx:68 and src/components/groups/GroupFilters.tsx:61 (useEmployees('',1,100) with no role gate)

**Evidence:** [instructor_a/1440/en/groups.png](evidence/instructor_a/1440/en/groups.jpg), [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg), [instructor_a/1440/en/students_id.png](evidence/instructor_a/1440/en/students_id.jpg), [manifest/instructor_a-1440-en.json](evidence/manifest/instructor_a-1440-en.json)

**Fix:** Gate employee queries with enabled: isAdmin, and hide admin-only CTAs with the same role helper planned for UX-01's nav config.

**Verifier notes:** Confirmed. The instructor_a-1440-en manifest has GET /hr/employees 403 on /groups and /groups/1306 (and /teams/1 403). instructor_a groups_id shows New Level, edit, archive and delete, and students_id shows Edit, Delete and Link a parent. UX-01 covers nav links only, so this goes beyond it.

### UX-63

**Auth forms: empty submit gives no feedback, and focus indicators on inputs and button are nearly invisible** · #140 · A11y/Feedback · *found at runtime*

**Why it matters:** With the fields empty, Sign In / Create Account / Send reset link are disabled (white text on 50%-opacity teal, low contrast). Clicking them does nothing and no field message says what is missing. The inputs use outline-none + focus:ring-0, so focus shows only as a 1px underline colour change, and the submit button's focus ring is ring-secondary/20 (20% alpha). Keyboard users can barely see where focus is on the first screen anyone sees.

**Source:** src/pages/LoginPage.tsx:111 (isSubmitDisabled), :147,:166 (focus:ring-0 underline inputs), :209 (focus:ring-secondary/20); same pattern in RegisterPage and ForgotPasswordPage

**Evidence:** [public/1440/en/login_empty_submit.png](evidence/public/1440/en/login_empty_submit.jpg), [public/1440/ar/login_empty_submit.png](evidence/public/1440/ar/login_empty_submit.jpg), [public/1440/en/register.png](evidence/public/1440/en/register.jpg), [public/1440/ar/forgot-password.png](evidence/public/1440/ar/forgot-password.jpg)

**Fix:** Keep the submit button enabled and validate on submit with field-level errors (aria-invalid plus a message), or at least add aria-describedby hints. Replace focus:ring-0 / ring-secondary/20 with the app's standard visible focus ring (e.g. focus-visible:ring-2 ring-secondary).

**Verifier notes:** Verified in source. Lowered to medium: the inputs do show a border-colour change on focus, so focus is weak rather than absent. The disabled submit with no hint is real. It is different from UX-30, which covers banner-only errors.

### UX-64

**Raw i18n key 'days.monday' shown in group schedule (EN and AR)** · #141 · Components · *found at runtime*

**Why it matters:** translateDay calls t('days.monday') with the caller's namespace. Its callers use useTranslation('groups'), and the 'days' keys live only in dashboard.json, so the raw key renders on the group detail page and, by the same code path, in group cards, list rows and the group combobox.

**Source:** src/utils/dayTranslation.ts:7-15,19 (DAY_TO_KEY values lack the 'dashboard:' prefix; translateDayShort at :24 has the same problem); callers GroupInfoCard.tsx:169, GroupColumns.tsx:43, GroupCard.tsx:35, GroupCombobox.tsx:147

**Evidence:** [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg), [admin/390/en/groups_id.png](evidence/admin/390/en/groups_id.jpg), [admin/1440/ar/groups_id.png](evidence/admin/1440/ar/groups_id.jpg)

**Fix:** Prefix the keys with the namespace in DAY_TO_KEY ('dashboard:days.monday'), as getTranslatedDays already does.

**Verifier notes:** Confirmed: instructor_a/1440/en/groups_id.png shows 'days.monday'. This is the primary raw-day-key entry; 10 (day part), 17, 25 and 34 are duplicates.

### UX-65

**Raw i18n key 'labels.searchPlaceholder' shown as search placeholder on Directory and Staff** · #142 · A11y/Feedback · *found at runtime*

**Why it matters:** common.json labels only has name/email/password, so the key renders literally. The placeholder is also the only visible hint for the search field.

**Source:** src/pages/DirectoryPage.tsx:354; src/pages/StaffPage.tsx:187; src/locales/en/common.json:14-18 (labels only has name/email/password)

**Evidence:** 

**Fix:** Add labels.searchPlaceholder to both locales/en/common.json and locales/ar/common.json, or point to an existing per-namespace key.

**Verifier notes:** Confirmed: admin/1440/ar/staff.png shows the placeholder 'labels.searchPlaceholder'. Lowered from high to medium: the field still has a search icon, and its accessible name is covered by UX-15. 24 and 33 are duplicates.

### UX-66

**Group schedule time shows raw '14:00:00 - 15:30:00' while the title says '2:00 PM'** · #143 · Components · *found at runtime*

**Why it matters:** formatTime only recognises HH:MM. An HH:MM:SS value fails both branches and comes back unformatted, so one card shows 24h time with seconds right under a 12h title.

**Source:** src/utils/formatting.ts:8 (regex /^\d{1,2}:\d{2}$/), fallback at :21; caller GroupInfoCard.tsx:171

**Evidence:** [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg), [admin/1440/ar/groups_id.png](evidence/admin/1440/ar/groups_id.jpg)

**Fix:** Accept an optional seconds part: /^\d{1,2}:\d{2}(:\d{2})?$/.

**Verifier notes:** Confirmed: '14:00:00 - 15:30:00' appears under the title 'Monday 2:00 PM'. 35 is a duplicate.

### UX-67

**At 1024x768 the sidebar hides Tasks, Notifications and Settings with no scroll cue** · #144 · Navigation · *found at runtime*

**Why it matters:** The nav scrolls (overflow-y-auto), but at 768px height the list stops at 'Staff' right above the user card, with no fade or scrollbar to show there is more.

**Source:** src/components/layout/Sidebar.tsx:95

**Evidence:** [admin/1024/en/dashboard.png](evidence/admin/1024/en/dashboard.jpg), [admin/1024/en/groups.png](evidence/admin/1024/en/groups.jpg)

**Fix:** Tighten section spacing (mb-5 → mb-3) or add a bottom fade or shadow when the nav overflows.

**Verifier notes:** Confirmed on admin/1024/en/finance.png and groups.png: the list stops at Staff and there is no scroll cue. Raised to medium because, per 30, the active item is not scrolled into view on /tasks. 30 merges in.

### UX-68

**Mixed numeral systems and currency labels on the same AR page** · #145 · RTL/Mobile · *found at runtime*

**Why it matters:** Bare toLocaleString() follows the browser locale, so under an Arabic browser amounts show Arabic-Indic digits ('EGP ٧٠٠', '١٦٩', '٩٩٬٩٥٣', receipt time '١٠:٠١ م'). Counts, percentages and dates beside them stay Latin ('30', '0.0%', 'Present: 0'). That contradicts the AGENTS.md rule of Latin digits. The currency label is also 'EGP' hardcoded on Finance, Reports and Courses but 'ج.م' from i18n on Enrollments.

**Source:** src/components/courses/courseColumns.tsx:28; src/components/courses/CourseCard.tsx:53; src/components/courses/CourseInfoCard.tsx:81; src/components/finance/TodayReceiptsList.tsx:60,63,268; src/components/reports/atoms/ReportPaymentDetails.tsx:64,83; src/pages/CourseDetailPage.tsx:291

**Evidence:** [admin/1440/ar/reports.png](evidence/admin/1440/ar/reports.jpg), [admin/1440/ar/courses_id.png](evidence/admin/1440/ar/courses_id.jpg), [admin/1440/ar/finance.png](evidence/admin/1440/ar/finance.jpg), [admin/1440/ar/students_id.png](evidence/admin/1440/ar/students_id.jpg), [admin/1440/ar/enrollments.png](evidence/admin/1440/ar/enrollments.jpg)

**Fix:** Route money and time through one formatter in src/utils/formatting.ts with a fixed Latin locale, and take the currency label from finance:currency.

**Verifier notes:** Confirmed on admin/1024/ar/courses.png: 'EGP ١٬٥٠٠' next to Latin '12' and '50'. The capture used an Arabic browser locale, but real Arabic-browser users hit the same thing, so it is not an artifact. This is the primary digits entry; 20 and 27 are duplicates. The EGP vs ج.م label split is tracked under 28.

### UX-69

**Team member 'Pay' button spills outside its card (and outside the viewport in RTL)** · #146 · RTL/Mobile · *found at runtime*

**Why it matters:** The member row (avatar, name/fees, icon, status chip, Pay) does not wrap at 390. 'Pay' sits past the card's end edge: in en it is cut at the right, and in ar it is pushed left outside the card. Users may not find or reach the action that records a payment.

**Source:** src/pages/TeamDetailPage.tsx:~400-423 (member row; Pay button at :423)

**Evidence:** 

**Fix:** Let the row wrap (flex-wrap) or move the status chip and Pay onto a second line below the name at < sm.

**Verifier notes:** Confirmed on admin/390/en/teams_id.png: the 'Pay' button sits outside the member card at the right edge. The page is also 405px wide, which ties in with 0.

### UX-70

**MetricsStripCards truncate tab labels at 1024; in RTL the ellipsis eats the start of English words** · #147 · Components · *found at runtime*

**Why it matters:** The single-line truncate on the label gives 'TODAY'S RE...', 'CREATE REC...', 'SESSIONS & ...' and 'ADVANCED S...' at 1024. In AR the English labels clip from the start ('...'S RECEIPTS', '...ATE RECEIPT'), so the tab names are unreadable.

**Source:** src/components/common/MetricsStripCards.tsx:54 (label truncate)

**Evidence:** [admin/1024/en/finance.png](evidence/admin/1024/en/finance.jpg), [admin/1024/en/settings.png](evidence/admin/1024/en/settings.jpg), [admin/1024/en/directory.png](evidence/admin/1024/en/directory.jpg), [admin/1024/ar/finance.png](evidence/admin/1024/ar/finance.jpg)

**Fix:** Allow 2-line wrap (line-clamp-2) instead of truncate, or drop to 2 columns below xl.

**Verifier notes:** Confirmed on admin/1024/en/finance.png: 'TODAY'S RE...' and 'CREATE REC...'.

## Low severity

### UX-33

**Card radius split between rounded-xl, rounded-lg and rounded-2xl** · #102 · Tokens

**Why it matters:** Card corners differ between pages and widgets. The receipt panel and auth card use rounded-2xl, which DESIGN reserves for app containers. rounded-xl and rounded-lg are standard Tailwind values here; only rounded and rounded-full are overridden.

**Canonical:** bg-white ... rounded-xl: about 89 class strings vs about 34 with rounded-lg; rounded-2xl 17.

**Verified occurrences:**

- [src/components/dashboard/StatWidget.tsx:33](../../src/components/dashboard/StatWidget.tsx#L33): rounded-lg card
- [src/components/dashboard/QuickActionWidget.tsx:31](../../src/components/dashboard/QuickActionWidget.tsx#L31): rounded-lg card (also physical text-left)
- [src/components/finance/CreateReceiptPanel.tsx:304](../../src/components/finance/CreateReceiptPanel.tsx#L304): rounded-2xl, 8 in file
- [src/components/auth/AuthLayout.tsx:63](../../src/components/auth/AuthLayout.tsx#L63): rounded-2xl

<details><summary>All 10 occurrences (from the scan)</summary>

- [src/components/dashboard/StatWidget.tsx:33](../../src/components/dashboard/StatWidget.tsx#L33): card rounded-lg
- [src/components/dashboard/QuickActionWidget.tsx:31](../../src/components/dashboard/QuickActionWidget.tsx#L31): card rounded-lg
- [src/pages/DashboardPage.tsx:164](../../src/pages/DashboardPage.tsx#L164): empty card rounded-lg; same page uses rounded-xl at 93
- [src/components/student/CompetitionsTab.tsx:82](../../src/components/student/CompetitionsTab.tsx#L82): card rounded-lg
- [src/components/certificates/CertificateDetailModal.tsx:58](../../src/components/certificates/CertificateDetailModal.tsx#L58): rounded-lg card (also 81)
- [src/components/finance/CreateReceiptPanel.tsx:304](../../src/components/finance/CreateReceiptPanel.tsx#L304): rounded-2xl (also 331, 360, 391, 491, 498, 509, 600)
- [src/components/finance/CreateReceipt/ReceiptLineItemRow.tsx:39](../../src/components/finance/CreateReceipt/ReceiptLineItemRow.tsx#L39): rounded-2xl
- [src/components/finance/ReceiptDetailPanel.tsx:29](../../src/components/finance/ReceiptDetailPanel.tsx#L29): rounded-2xl modal
- [src/components/auth/AuthLayout.tsx:63](../../src/components/auth/AuthLayout.tsx#L63): rounded-2xl auth card
- [src/components/competitions/TeamsTab.tsx:100](../../src/components/competitions/TeamsTab.tsx#L100): rounded-2xl icon tile

</details>

**Fix:** Change the listed cards and the finance rounded-2xl to rounded-xl.

**Live check:**

- *confirmed visually* (components-tokens): Subtle but visible: dashboard quick-action cards are almost square-cornered, while staff and competition cards and the groups_id level panel are noticeably rounder. Evidence: [admin/1440/en/dashboard.png](evidence/admin/1440/en/dashboard.jpg), [admin/1440/en/staff.png](evidence/admin/1440/en/staff.jpg), [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg)

**Verifier notes:** All lines are exact, and 8 rounded-2xl in CreateReceiptPanel is confirmed. The '71 vs 24' count could not be reproduced: the literal 'bg-white rounded-xl border' matches 74 vs 7, and a looser grep gives 89 vs 34. Severity lowered to low because the 12px vs 8px corner difference is cosmetic drift.

### UX-45

**Physical margins/padding and space-x instead of logical spacing** · #114 · RTL/Mobile, Navigation

**Why it matters:** In Arabic, gaps fall on the wrong side, ml-auto items sit next to the label instead of at the row end, and space-x tab rows lose their gap between items.

**Canonical:** Logical ms/me/ps/pe: 82 of about 120 margin/padding-x uses (38 are physical). gap-* for rows.

**Verified occurrences:**

- [src/pages/TeamDetailPage.tsx:720](../../src/pages/TeamDetailPage.tsx#L720): ml-auto
- [src/components/notifications/tabs/LogsFilters.tsx:115](../../src/components/notifications/tabs/LogsFilters.tsx#L115): ml-auto
- [src/components/common/Toast.tsx:48](../../src/components/common/Toast.tsx#L48): ml-2
- [src/components/student/StudentTabs.tsx:30](../../src/components/student/StudentTabs.tsx#L30): space-x-1
- [src/components/student/ActivityHistoryTab.tsx:94](../../src/components/student/ActivityHistoryTab.tsx#L94): space-x-1 (the only other space-x use)

<details><summary>All 16 occurrences (from the scan)</summary>

- [src/pages/TeamDetailPage.tsx:720](../../src/pages/TeamDetailPage.tsx#L720): remove-parent button ml-auto (also :704 ml-2)
- [src/components/notifications/tabs/LogsFilters.tsx:115](../../src/components/notifications/tabs/LogsFilters.tsx#L115): actions ml-auto
- [src/components/notifications/tabs/LogsTab.tsx:308](../../src/components/notifications/tabs/LogsTab.tsx#L308): count chip ml-auto (also :20, :21 ml-1; :352 pr-1)
- [src/components/finance/UnpaidEnrollmentsPanel.tsx:243](../../src/components/finance/UnpaidEnrollmentsPanel.tsx#L243): skeleton ml-auto
- [src/components/dashboard/MobileGroupCard.tsx:47](../../src/components/dashboard/MobileGroupCard.tsx#L47): badge ml-2
- [src/components/crm/StudentMobileCard.tsx:81](../../src/components/crm/StudentMobileCard.tsx#L81): chevron ml-2
- [src/components/crm/ParentMobileCard.tsx:42](../../src/components/crm/ParentMobileCard.tsx#L42): chevron ml-2
- [src/components/common/Toast.tsx:48](../../src/components/common/Toast.tsx#L48): close button ml-2
- [src/components/common/SuccessBanner.tsx:11](../../src/components/common/SuccessBanner.tsx#L11): mr-3
- [src/components/common/SearchablePillSelector.tsx:113](../../src/components/common/SearchablePillSelector.tsx#L113): ml-1
- [src/components/common/PillSelector.tsx:69](../../src/components/common/PillSelector.tsx#L69): required asterisk ml-1
- [src/components/common/lists/RelatedEntityList.tsx:96](../../src/components/common/lists/RelatedEntityList.tsx#L96): ml-2
- [src/components/crm/StudentForm.tsx:135](../../src/components/crm/StudentForm.tsx#L135): list ml-4 (bullets indent on the wrong side)
- [src/components/crm/LogActivityModal.tsx:540](../../src/components/crm/LogActivityModal.tsx#L540): scroll pr-1
- [src/components/student/StudentTabs.tsx:30](../../src/components/student/StudentTabs.tsx#L30): nav flex space-x-1
- [src/components/student/ActivityHistoryTab.tsx:94](../../src/components/student/ActivityHistoryTab.tsx#L94): filter pills flex space-x-1

</details>

**Fix:** Change ml-auto→ms-auto, ml/mr→ms/me, pl/pr→ps/pe and space-x-1→gap-1 on the listed lines.

**Live check:** not covered by the capture (expected: /teams/:id, /notifications Logs, admin, 390+1440, ar)

### UX-46

**Neutral colours mix slate/gray with on-surface tokens** · #115 · Tokens

**Why it matters:** Within one component, text and surfaces switch between token colours and slate/gray shades. The shared ConfirmDialog is one example.

**Canonical:** on-surface tokens per the design doc. In practice slate is the majority (197 files), tokens appear in 98 files, and gray-* in only 12 files.

**Verified occurrences:**

- [src/components/common/ConfirmDialog.tsx:100](../../src/components/common/ConfirmDialog.tsx#L100): 5 gray-* uses in the shared dialog
- [src/components/student/PaymentDetailsDialog.tsx:109](../../src/components/student/PaymentDetailsDialog.tsx#L109): 44 gray-* uses
- [src/components/common/PageHeader.tsx:53](../../src/components/common/PageHeader.tsx#L53): slate-400 count
- [src/components/attendance/AttendanceHeader.tsx:48](../../src/components/attendance/AttendanceHeader.tsx#L48): bg-gray-200

<details><summary>All 7 occurrences (from the scan)</summary>

- [src/components/common/ConfirmDialog.tsx:100](../../src/components/common/ConfirmDialog.tsx#L100): gray-100/gray-900/gray-600/gray-50 in shared dialog (5 uses)
- [src/components/student/PaymentDetailsDialog.tsx:109](../../src/components/student/PaymentDetailsDialog.tsx#L109): 43 gray-* uses incl. text-xs text-gray-500 labels
- [src/components/attendance/AttendanceHeader.tsx:48](../../src/components/attendance/AttendanceHeader.tsx#L48): bg-gray-200 for cancelled column (slate elsewhere in grid)
- [src/components/attendance/SessionNotesRow.tsx:32](../../src/components/attendance/SessionNotesRow.tsx#L32): bg-gray-100
- [src/components/common/PageHeader.tsx:53](../../src/components/common/PageHeader.tsx#L53): count text-slate-400 inside token-styled header
- [src/components/attendance/StudentInfo.tsx:36](../../src/components/attendance/StudentInfo.tsx#L36): name text-slate-900 next to token chips
- [src/components/common/ErrorState.tsx:26](../../src/components/common/ErrorState.tsx#L26): text-slate-800 / slate-600 in shared state

</details>

**Fix:** Codemod gray to slate. Mapping slate to tokens waits on the neutral-palette decision.

**Live check:** not covered by the capture (expected: /groups delete confirm, admin, 1440)

### UX-47

**rounded-[6px] and non-generated duration/scale classes** · #116 · Tokens

**Why it matters:** rounded-[6px] is written 108 times across 14 files (Settings, Notifications, Sidebar, CRM forms, PillSelector). The config only extends borderRadius, so rounded-md is still 0.375rem. duration-120 (28 uses) is not generated in v3, so transitions run at the 150ms default. scale-102/98 are not generated, so the SlideToConfirm hover/active scale does nothing.

**Canonical:** rounded-md, duration-150, scale-95/105.

**Verified occurrences:**

- [src/components/settings/UsersTab.tsx:605](../../src/components/settings/UsersTab.tsx#L605): rounded-[6px] (duration-120 elsewhere in the file, e.g. line 537)
- [src/components/settings/ProfileTab.tsx:157](../../src/components/settings/ProfileTab.tsx#L157): rounded-[6px], duration-120
- [src/components/notifications/tabs/AdminSettingsTab.tsx:141](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L141): rounded-[6px], duration-120
- [src/components/finance/CreateReceipt/SlideToConfirm.tsx:104](../../src/components/finance/CreateReceipt/SlideToConfirm.tsx#L104): scale-102/98
- [src/components/layout/Sidebar.tsx:109](../../src/components/layout/Sidebar.tsx#L109): rounded-[6px] (outside Settings/Notifications)

<details><summary>All 8 occurrences (from the scan)</summary>

- [src/components/settings/UsersTab.tsx:605](../../src/components/settings/UsersTab.tsx#L605): rounded-[6px] + duration-120 (31 rounded-[6px] in file)
- [src/components/settings/ProfileTab.tsx:157](../../src/components/settings/ProfileTab.tsx#L157): rounded-[6px] + duration-120 (15 in file)
- [src/components/notifications/tabs/AdminSettingsTab.tsx:141](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L141): duration-120; rounded-[6px] ×15
- [src/components/settings/SessionsActivityTab.tsx:91](../../src/components/settings/SessionsActivityTab.tsx#L91): duration-120; rounded-[6px] ×14
- [src/components/notifications/tabs/LogsTab.tsx:182](../../src/components/notifications/tabs/LogsTab.tsx#L182): rounded-[6px] ×11
- [src/components/settings/AuditLogTable.tsx:69](../../src/components/settings/AuditLogTable.tsx#L69): duration-120
- [src/components/crm/LogActivityModal.tsx:582](../../src/components/crm/LogActivityModal.tsx#L582): rounded-[6px] primary button
- [src/components/finance/CreateReceipt/SlideToConfirm.tsx:104](../../src/components/finance/CreateReceipt/SlideToConfirm.tsx#L104): hover:scale-102 active:scale-98, not generated

</details>

**Fix:** Use sed: rounded-[6px]→rounded-md, duration-120→duration-150, scale-102/98→105/95.

**Live check:** not covered by the capture (expected: /settings Users and Profile vs /staff, admin, 1440)

**Verifier notes:** The pattern is real, but it is wider than 'Settings/Notifications': 108 uses in 14 files, including Sidebar, CRM and PillSelector. Title scope adjusted. UsersTab:605 has rounded-[6px] but no duration-120. Confirmed that borderRadius sits under extend, so rounded-md = 6px. Note: rounded-lg is overridden to 0.25rem, which is smaller than md.

### UX-48

**Dead common components muddy which primitive is canonical** · #117 · Components

**Why it matters:** Eight common components have no users outside their own file and index. ErrorMessage and SuccessBanner duplicate live primitives with off-token styling.

**Canonical:** Keep ErrorState, useToast and EmptyState. The dead files are ActiveFilterTag, ErrorMessage, FloatingActionBar, SuccessBanner, ContactCard, EntitySelectionDialog, ItemDetailDialog and RelatedEntityList.

**Verified occurrences:**

- [src/components/common/ErrorMessage.tsx:5](../../src/components/common/ErrorMessage.tsx#L5): 0 users
- [src/components/common/SuccessBanner.tsx:7](../../src/components/common/SuccessBanner.tsx#L7): 0 users
- [src/components/common/FloatingActionBar.tsx:17](../../src/components/common/FloatingActionBar.tsx#L17): 0 users
- [src/components/common/index.ts:9](../../src/components/common/index.ts#L9): Exports dead items (also lines 20, 29, 32–33, 36)

<details><summary>All 8 occurrences (from the scan)</summary>

- [src/components/common/ErrorMessage.tsx:5](../../src/components/common/ErrorMessage.tsx#L5): 0 users; inline <style>, #ffdad6/#93000a
- [src/components/common/SuccessBanner.tsx:7](../../src/components/common/SuccessBanner.tsx#L7): 0 users
- [src/components/common/dialogs/EntitySelectionDialog.tsx:1](../../src/components/common/dialogs/EntitySelectionDialog.tsx#L1): 0 users
- [src/components/common/dialogs/ItemDetailDialog.tsx:1](../../src/components/common/dialogs/ItemDetailDialog.tsx#L1): 0 users
- [src/components/common/cards/ContactCard.tsx:1](../../src/components/common/cards/ContactCard.tsx#L1): 0 users
- [src/components/common/FloatingActionBar.tsx:1](../../src/components/common/FloatingActionBar.tsx#L1): 0 users
- [src/components/common/ActiveFilterTag.tsx:1](../../src/components/common/ActiveFilterTag.tsx#L1): 0 users
- [src/components/common/index.ts:9](../../src/components/common/index.ts#L9): exports ErrorMessage, SuccessBanner and the unused dialogs/lists

</details>

**Fix:** Delete the files and their exports, then run the build and tests.

**Live check:** not covered by the capture (expected: code-only)

### UX-49

**Error text read from err.message instead of extractErrorMessage** · #118 · A11y/Feedback

**Why it matters:** Many call sites read err.message by hand, and the three report tabs fall back to checking message text for '404'. Both go against the AGENTS.md rule. The user-facing effect is small because the normalizer already fills err.message.

**Canonical:** extractErrorMessage / getErrorStatus (37 non-test files). There are about 41 raw err/error.message reads.

**Verified occurrences:**

- [src/pages/GroupDetailPage.tsx:80](../../src/pages/GroupDetailPage.tsx#L80): 5 call sites (80, 90, 101, 114, 131)
- [src/components/settings/UsersTab.tsx:229](../../src/components/settings/UsersTab.tsx#L229): setError(err.message), plus lines 396 and 415
- [src/components/reports/organisms/WeeklyReportTab.tsx:36](../../src/components/reports/organisms/WeeklyReportTab.tsx#L36): Uses the axios status first and falls back to message.includes('404'). Same in the Daily and Monthly tabs.
- [src/pages/StaffPage.tsx:127](../../src/pages/StaffPage.tsx#L127): 6 call sites (127, 145, 178, 262, 292, 307)

<details><summary>All 11 occurrences (from the scan)</summary>

- [src/pages/GroupDetailPage.tsx:80](../../src/pages/GroupDetailPage.tsx#L80): also :90, :101, :114, :131
- [src/pages/StaffPage.tsx:127](../../src/pages/StaffPage.tsx#L127): also :145, :178
- [src/pages/GroupsPage.tsx:174](../../src/pages/GroupsPage.tsx#L174): also :217
- [src/components/groups/LevelsTab.tsx:223](../../src/components/groups/LevelsTab.tsx#L223): also :245
- [src/components/settings/UsersTab.tsx:229](../../src/components/settings/UsersTab.tsx#L229): setError(err.message); also :396, :415
- [src/components/finance/CreateReceiptPanel.tsx:296](../../src/components/finance/CreateReceiptPanel.tsx#L296): ad-hoc
- [src/components/groups/GroupForm.tsx:119](../../src/components/groups/GroupForm.tsx#L119): ad-hoc
- [src/components/courses/CourseForm.tsx:90](../../src/components/courses/CourseForm.tsx#L90): ad-hoc
- [src/components/competitions/CompetitionForm.tsx:59](../../src/components/competitions/CompetitionForm.tsx#L59): ad-hoc
- [src/pages/CompetitionEditPage.tsx:25](../../src/pages/CompetitionEditPage.tsx#L25): ad-hoc
- [src/components/reports/organisms/WeeklyReportTab.tsx:36](../../src/components/reports/organisms/WeeklyReportTab.tsx#L36): error.message.includes('404') fallback; also DailyReportTab:57, MonthlyReportTab:39

</details>

**Fix:** Replace these with extractErrorMessage(err). In the report tabs use getErrorStatus(err) === 404.

**Live check:** not covered by the capture (expected: code-only)

### UX-50

**Modal footers hand-rolled instead of ModalFooter** · #119 · Components

**Why it matters:** 17 modal footer props re-type the Cancel/Confirm buttons, and the copies have drifted: the Cancel button is white-bordered in one place and slate-100 in another, and some footers use rounded-[6px] or hardcoded English 'Cancel'.

**Canonical:** common/ModalFooter, used only by CertificateForm.

**Verified occurrences:**

- [src/components/staff/CreateAccountModal.tsx:65](../../src/components/staff/CreateAccountModal.tsx#L65): White bordered cancel
- [src/components/notifications/tabs/AdminSettingsTab.tsx:323](../../src/components/notifications/tabs/AdminSettingsTab.tsx#L323): rounded-[6px], duration-120, hardcoded 'Cancel'
- [src/components/student/EnrollmentsTab.tsx:57](../../src/components/student/EnrollmentsTab.tsx#L57): slate-100 cancel
- [src/pages/TeamDetailPage.tsx:574](../../src/pages/TeamDetailPage.tsx#L574): 4 hand-rolled footers (536, 574, 631, 776)

**Fix:** Use footer={<ModalFooter .../>}.

**Live check:**

- *not visible* (components-tokens): No modal footers to compare, because the dialog captures are defective. The edit-competition page footer (grey Cancel button, teal primary, top divider) differs from the ConfirmDialog footer (text-only Cancel on a grey band). Evidence: [admin/1440/en/competitions_id_edit.png](evidence/admin/1440/en/competitions_id_edit.jpg)

### UX-51

**Mobile nav chrome uses raw slate/teal instead of Sidebar tokens** · #120 · Navigation

**Why it matters:** The desktop sidebar uses navy primary-container (#131b2e) with secondary-container (#86f2e4) for the active item. The mobile bars use slate-950 with teal-400, so nav colours change by breakpoint.

**Canonical:** Sidebar.tsx:82/111: primary-container + secondary-container.

**Verified occurrences:**

- [src/components/layout/BottomNav.tsx:31](../../src/components/layout/BottomNav.tsx#L31): bg-slate-950; teal-400 active state on lines 46–90
- [src/components/layout/MobileNavSheet.tsx:94](../../src/components/layout/MobileNavSheet.tsx#L94): bg-slate-950 panel
- [src/components/layout/MobileNavSheet.tsx:118](../../src/components/layout/MobileNavSheet.tsx#L118): teal-400 active state
- [src/components/layout/MobileTopBar.tsx:7](../../src/components/layout/MobileTopBar.tsx#L7): bg-slate-950, teal-400 title (line 11)

<details><summary>All 7 occurrences (from the scan)</summary>

- [src/components/layout/BottomNav.tsx:31](../../src/components/layout/BottomNav.tsx#L31): bg-slate-950 border-slate-800
- [src/components/layout/BottomNav.tsx:51](../../src/components/layout/BottomNav.tsx#L51): Active text-teal-400 (also :46, :59, :77, :82, :90)
- [src/components/layout/MobileNavSheet.tsx:94](../../src/components/layout/MobileNavSheet.tsx#L94): bg-slate-950
- [src/components/layout/MobileNavSheet.tsx:118](../../src/components/layout/MobileNavSheet.tsx#L118): Active bg-teal-500/15 text-teal-400
- [src/components/layout/MobileTopBar.tsx:7](../../src/components/layout/MobileTopBar.tsx#L7): bg-slate-950 border-slate-800
- [src/components/layout/MobileTopBar.tsx:11](../../src/components/layout/MobileTopBar.tsx#L11): text-teal-400
- [src/components/layout/Sidebar.tsx:109](../../src/components/layout/Sidebar.tsx#L109): Arbitrary rounded-[6px] instead of a radius token (also :129, :141)

</details>

**Fix:** slate-950→primary-container, teal→secondary-container, border-slate-800→border-white/10.

**Live check:**

- *confirmed visually* (nav-roles): The desktop sidebar is navy primary-container; the 390 BottomNav and More sheet are near-black slate-950 with a teal-400 active colour. Evidence: [admin/1440/en/groups_id.png](evidence/admin/1440/en/groups_id.jpg), [admin/390/en/groups_id.png](evidence/admin/390/en/groups_id.jpg)
- *confirmed visually* (mobile-390): BottomNav and More sheet are near-black slate-950 with teal accents. The desktop Sidebar is the navy primary-container colour.

**Verifier notes:** Dropped Sidebar.tsx:109 'rounded-[6px]'. It is the canonical component, and the radius issue belongs to UX-47. Added MobileNavSheet:94. The other lines are correct.

### UX-52

**Hardcoded hex colours in charts and inline styles** · #121 · Tokens

**Why it matters:** Hardcoded hex values won't follow palette changes. The chart's 'Behind' colour (#ef4444) differs from the theme error token (#ba1a1a), although it matches the red-500 used elsewhere.

**Canonical:** Theme tokens from tailwind.config.js.

**Verified occurrences:**

- [src/components/reports/StudentProgressChart.tsx:19](../../src/components/reports/StudentProgressChart.tsx#L19): #f59e0b/#ef4444 (4 hexes)
- [src/components/reports/RevenueChart.tsx:38](../../src/components/reports/RevenueChart.tsx#L38): #e2e8f0 grid (7 hexes in the file)
- [src/components/notifications/tabs/LogsTab.tsx:429](../../src/components/notifications/tabs/LogsTab.tsx#L429): #334155 in an inline CSS string
- [src/components/common/TerminalPattern.tsx:1](../../src/components/common/TerminalPattern.tsx#L1): 9 hexes (adjacent, same pattern)

<details><summary>All 6 occurrences (from the scan)</summary>

- [src/components/reports/StudentProgressChart.tsx:19](../../src/components/reports/StudentProgressChart.tsx#L19): #f59e0b / #ef4444 (20) instead of tokens; tooltip #e2e8f0 at 54
- [src/components/reports/RevenueChart.tsx:38](../../src/components/reports/RevenueChart.tsx#L38): grid #e2e8f0, ticks #64748b (41, 45), #006a61 repeated (34, 69)
- [src/components/common/ErrorMessage.tsx:16](../../src/components/common/ErrorMessage.tsx#L16): #ffdad6 / #93000a in CSS
- [src/components/notifications/tabs/LogsTab.tsx:429](../../src/components/notifications/tabs/LogsTab.tsx#L429): #334155 in inline CSS
- [src/components/certificates/CertificateForm.tsx:389](../../src/components/certificates/CertificateForm.tsx#L389): default color #0f172a
- [src/components/common/TerminalPattern.tsx:19](../../src/components/common/TerminalPattern.tsx#L19): #006a61 ×9 (decorative; low)

</details>

**Fix:** Export a src/theme/colors.ts and use it in the recharts props and inline styles.

**Live check:** not covered by the capture (expected: /reports charts, admin, 1440)

**Verifier notes:** Dropped CertificateForm:389. It is the default value of an <input type=color>, which requires a hex. Softened 'don't match the rest of the app': amber-500/red-500 appear in 55 files, so the mismatch is only with the error token. Added TerminalPattern.

### UX-53

**Material icon sizes written two ways and in many arbitrary steps** · #122 · Tokens

**Why it matters:** Material icon sizes are written as both scale classes (~220 uses) and arbitrary px values (~121 uses). Together they span 20 distinct sizes, so neighbouring icons end up a pixel or two apart.

**Canonical:** Tailwind scale classes text-sm/base/lg (the majority, ~220 vs ~121).

**Verified occurrences:**

- [src/components/groups/LevelsTab.tsx:423](../../src/components/groups/LevelsTab.tsx#L423): text-[18px]
- [src/components/attendance/PaymentSummaryStrip.tsx:25](../../src/components/attendance/PaymentSummaryStrip.tsx#L25): text-[15px] (also lines 30 and 36)
- [src/components/attendance/StudentInfo.tsx:15](../../src/components/attendance/StudentInfo.tsx#L15): text-[12px]

<details><summary>All 5 occurrences (from the scan)</summary>

- [src/components/groups/LevelsTab.tsx:423](../../src/components/groups/LevelsTab.tsx#L423): text-[18px] icon
- [src/components/student/ActivityHistoryTab.tsx:123](../../src/components/student/ActivityHistoryTab.tsx#L123): text-[18px]
- [src/components/attendance/PaymentSummaryStrip.tsx:26](../../src/components/attendance/PaymentSummaryStrip.tsx#L26): text-[15px] (off-scale)
- [src/components/attendance/StudentInfo.tsx:15](../../src/components/attendance/StudentInfo.tsx#L15): text-[12px]
- [src/components/attendance/AttendanceHeader.tsx:54](../../src/components/attendance/AttendanceHeader.tsx#L54): text-[17px] (off-scale text)

</details>

**Fix:** Codemod [14px]→sm, [16px]→base, [18px]→lg, [20px]→xl; round the odd sizes.

**Live check:** not covered by the capture (expected: code-only)

**Verifier notes:** Dropped AttendanceHeader:54. Its text-[17px] is a session-number badge, not an icon. PaymentSummaryStrip line 26→25. There are 20 distinct sizes, not 13.

### UX-54

**rounded-full is 0.75rem, so large circles render as squircles** · #123 · Tokens

**Why it matters:** Elements up to 24px still render round, because a 12px radius covers half their width. Larger ones do not: the 32/48px spinners, 40px avatars, the 56px FAB and the 64px empty-state disc render as rounded squares.

**Canonical:** Needs a design decision. If real circles are wanted, add borderRadius.circle: 9999px.

**Verified occurrences:**

- [src/components/common/LoadingSpinner.tsx:20](../../src/components/common/LoadingSpinner.tsx#L20): Spinner squircle at md/lg; sm (16px) stays round
- [src/components/dashboard/MobileDashboardFAB.tsx:81](../../src/components/dashboard/MobileDashboardFAB.tsx#L81): 56px FAB
- [src/components/crm/StudentMobileCard.tsx:49](../../src/components/crm/StudentMobileCard.tsx#L49): 40px avatar
- [src/components/common/EmptyState.tsx:40](../../src/components/common/EmptyState.tsx#L40): 64px disc

<details><summary>All 5 occurrences (from the scan)</summary>

- [src/components/common/LoadingSpinner.tsx:20](../../src/components/common/LoadingSpinner.tsx#L20): w-8/w-12 rounded-full spinner
- [src/components/dashboard/MobileDashboardFAB.tsx:81](../../src/components/dashboard/MobileDashboardFAB.tsx#L81): w-14 h-14 rounded-full FAB
- [src/components/crm/StudentMobileCard.tsx:49](../../src/components/crm/StudentMobileCard.tsx#L49): w-10 h-10 rounded-full avatar
- [src/components/common/ErrorState.tsx:23](../../src/components/common/ErrorState.tsx#L23): w-16 h-16 rounded-full icon disc
- [src/components/common/EmptyState.tsx:40](../../src/components/common/EmptyState.tsx#L40): large rounded-full disc

</details>

**Fix:** Add circle: '9999px' to the config and use rounded-circle on spinners, avatars and the FAB.

**Live check:**

- *confirmed visually* (mobile-390): The FAB renders as a rounded square (squircle), not a circle.

### UX-55

**Breadcrumb is decorative only** · #124 · Navigation

**Why it matters:** 'Home / Groups' looks like a breadcrumb, but nothing in it is clickable and the nav has no label or current item.

**Canonical:** nav aria-label=Breadcrumb with links and aria-current.

**Verified occurrences:**

- [src/components/dashboard/TopNavbar.tsx:17](../../src/components/dashboard/TopNavbar.tsx#L17): <nav> has no aria-label
- [src/components/dashboard/TopNavbar.tsx:18](../../src/components/dashboard/TopNavbar.tsx#L18): Home is a span, not a link
- [src/components/dashboard/TopNavbar.tsx:20](../../src/components/dashboard/TopNavbar.tsx#L20): Current page span has no aria-current

**Fix:** Make Home a Link, add a parent {label,to} prop, an aria-label and aria-current.

**Live check:**

- *confirmed visually* (nav-roles): The breadcrumb is always two flat levels and shows no detail level: /teams/:id reads 'Home / Competitions' with no competition or team, and /parents/:id reads 'Home / Directory'. 'Home' is styled as plain grey text, not a link. Clickability cannot be checked from a static shot. Evidence: [admin/1440/en/teams_id.png](evidence/admin/1440/en/teams_id.jpg), [admin/1440/en/parents_id.png](evidence/admin/1440/en/parents_id.jpg), [instructor_a/1440/en/groups_id.png](evidence/instructor_a/1440/en/groups_id.jpg)

### UX-56

**font-mono/font-sans bypass the Arabic font stack on user text** · #125 · RTL/Mobile

**Why it matters:** The body font stack is Inter → Noto Sans Arabic. font-sans and font-mono replace it with Tailwind's default system stacks, so notification bodies, change summaries and the custom activity input render Arabic in a system fallback font.

**Canonical:** font-body (Inter → Noto Sans Arabic); mono only for IDs.

**Verified occurrences:**

- [src/components/notifications/tabs/LogsTab.tsx:444](../../src/components/notifications/tabs/LogsTab.tsx#L444): pre with font-sans
- [src/components/student/ActivityHistoryTab.tsx:300](../../src/components/student/ActivityHistoryTab.tsx#L300): font-mono on free text
- [src/components/crm/LogActivityModal.tsx:326](../../src/components/crm/LogActivityModal.tsx#L326): font-mono input
- [src/components/notifications/tabs/LogsTab.tsx:378](../../src/components/notifications/tabs/LogsTab.tsx#L378): font-mono error text

**Fix:** Use font-body on these lines, or add Noto Sans Arabic to fontFamily.mono.

**Live check:**

- *not visible* (rtl-1440): The Logs detail was not captured. Only the font-mono emails in the recipients table appear, and they are Latin-only. Evidence: [admin/1440/ar/notifications.png](evidence/admin/1440/ar/notifications.jpg)

### UX-71

**Student Overview tab leaves a blank two-thirds column** · #148 · Components · *found at runtime*

**Why it matters:** Every block in the left lg:col-span-2 column is conditional (school, waiting list, ...). When none apply, the page is empty on the left with only the Balance and Parent cards in the right rail, which looks like a failed load.

**Source:** src/components/student/OverviewTab.tsx:18-45

**Evidence:** [instructor_a/1440/en/students_id.png](evidence/instructor_a/1440/en/students_id.jpg)

**Fix:** Render an EmptyState or student summary when the left column is empty, or collapse to a single column.

**Verifier notes:** Confirmed on instructor_a/1440/en/students_id.png: the left two-thirds is blank, with only the Balance and Parent cards on the right. 40 is a duplicate.

### UX-72

**4-column card grids at lg are too cramped beside the 256px sidebar** · #149 · Components · *found at runtime*

**Why it matters:** At 1024 content width is ~700px, so lg:grid-cols-4/3 cards break text badly. Dashboard quick actions wrap one word per line ('Register / new / student'). Reports stat cards collide badges with titles ('Total Revenue' + '1 payments', 'Sessions Held' + '0 instructor(s)'). Staff names truncate to 'ibrahim el-...'. Competition cards wrap '0 EGP per student' over 3 lines. 'In Progress' chips and the 'Due Date' header wrap on /tasks, and '1 channels' chips wrap in the Notifications recipients table.

**Source:** src/components/dashboard/QuickActionsGrid.tsx:62; src/components/reports/atoms/ReportSummaryCards.tsx:12,24; src/components/reports/organisms/DailyReportTab.tsx:63 (lg:grid-cols-4)

**Evidence:** [admin/1024/en/dashboard.png](evidence/admin/1024/en/dashboard.jpg), [admin/1024/en/reports.png](evidence/admin/1024/en/reports.jpg), [admin/1024/en/staff.png](evidence/admin/1024/en/staff.jpg), [admin/1024/en/competitions.png](evidence/admin/1024/en/competitions.jpg), [admin/1024/en/tasks.png](evidence/admin/1024/en/tasks.jpg), [admin/1024/en/notifications.png](evidence/admin/1024/en/notifications.jpg)

**Fix:** Switch to xl:grid-cols-4 with lg:grid-cols-2 (or 3), and add whitespace-nowrap to status chips.

**Verifier notes:** Plausible from the 1024 layout. Content width is about 700-770px with four columns. Low, cosmetic.

### UX-73

**Course detail 'Estimated Duration' shows '~4' with no unit** · #150 · Components · *found at runtime*

**Why it matters:** The value is just the sessions count with a tilde. It has no unit and no real calculation, so it means nothing to the reader.

**Source:** src/pages/CourseDetailPage.tsx:300 (~{Math.ceil(course.sessions_per_level)} with no unit)

**Evidence:** [admin/1440/en/courses_id.png](evidence/admin/1440/en/courses_id.jpg)

**Fix:** Append a translated unit (for example '~4 weeks'), or remove the row.

**Verifier notes:** Verified in source: the value is the session count shown with a tilde and no unit.

### UX-74

**Two input styles: underline-only fields in Settings vs boxed fields everywhere else** · #151 · Tokens · *found at runtime*

**Why it matters:** The Change Password fields are borderless with an underline, while every other form (Enroll, Edit Competition, Teams placement) uses bordered boxes. It is a visible cross-page form inconsistency.

**Source:** src/components/settings/ProfileTab.tsx:140,150,224 (border-0 border-b underline inputs)

**Evidence:** [admin/1440/en/settings.png](evidence/admin/1440/en/settings.jpg), [admin/1440/en/competitions_id_edit.png](evidence/admin/1440/en/competitions_id_edit.jpg)

**Fix:** Use the shared boxed input classes or component in ProfileTab.

**Verifier notes:** Real. The auth pages (LoginPage.tsx:147,166) use the same underline style, so Settings matches auth but not the in-app forms.

### UX-75

**Reset-password invalid state: error icon sits inline next to the link instead of above it** · #152 · Components · *found at runtime*

**Why it matters:** The material-symbols error span is inline, so it renders beside 'Request a new link', misaligned with the text baseline, rather than as a centred status icon. In RTL it ends up on the far side of the link.

**Source:** src/pages/ResetPasswordPage.tsx:66 (inline span, no block)

**Evidence:** [public/1440/en/reset-password.png](evidence/public/1440/en/reset-password.jpg), [public/1440/ar/reset-password.png](evidence/public/1440/ar/reset-password.jpg)

**Fix:** Add `block` (or wrap it in a div) to the icon span, matching the success state at line 83.

**Verifier notes:** Confirmed on public/1440/en/reset-password.png: the error icon sits inline to the left of 'Request a new link'.

## Handoff to the i18n tracker: runtime string defects

These were seen in the screenshots but are translation-string issues, which are out of scope for this audit. They are tracked together in #153 for the `i18n-page-audit` workflow.

- **English-only Capabilities page rendered RTL: punctuation jumps to the wrong end**: The whole document is English but inherits dir=rtl, so sentences show '.Platform', 'Core Modules .1', ':Workflow Highlights', '.(WhatsApp was removed)'. It reads as broken text. *Source:* src/pages/CapabilitiesPage.tsx:90 (page root). *Evidence:* [admin/1440/ar/capabilities.png](evidence/admin/1440/ar/capabilities.jpg)
- **Untranslated English blocks inside AR pages (string)**: Whole surfaces stay English under AR, and bidi then scrambles the mixed fragments ('years 14', 'sessions 4', 'EGP per 0 student', 'weeks 3 :المدة', 'receipt 1'). Affected: Finance header, KPI cards and table; student detail tabs and the Parent card; group detail labels (ADD LEVEL, Level 1 CURRENT, Active); Notifications preferences and recipients; Reports cards; course detail KPI labels and Edit/Delete; competition cards; task status chips. The i18n tracker owns the strings. *Source:* src/pages/FinancePage.tsx:49-70,119; src/components/finance/TodayReceiptsList.tsx:253,268; src/pages/CoursesPage.tsx:135; src/components/courses/courseColumns.tsx:7-46; src/components/competitions/CompetitionCard.tsx:21,41,46-51; src/components/groups/detail/LevelSelector.tsx:34,62; src/components/groups/LevelsTab.tsx:199,344. *Evidence:* [admin/1440/ar/finance.png](evidence/admin/1440/ar/finance.jpg), [admin/1440/ar/students_id.png](evidence/admin/1440/ar/students_id.jpg), [admin/1440/ar/notifications.png](evidence/admin/1440/ar/notifications.jpg), [admin/1440/ar/reports.png](evidence/admin/1440/ar/reports.jpg), [admin/1440/ar/courses_id.png](evidence/admin/1440/ar/courses_id.jpg), [admin/1440/ar/competitions.png](evidence/admin/1440/ar/competitions.jpg), [admin/1440/ar/tasks.png](evidence/admin/1440/ar/tasks.jpg)
- **Arabic plural built by appending English 's': 'طالبs 0'**: The Paid/Unpaid students cards render the count plus t('levelsTab.student') plus 's' when count != 1. Under ar this shows a Latin 's' glued to the Arabic word. *Source:* src/components/groups/LevelsTab.tsx:373,387 ({t('levelsTab.student')}{count !== 1 ? 's' : ''}). *Evidence:* 
- **Hardcoded Arabic currency 'ج.م' in the English Enrollments UI**: Net Amount shows '0 ج.م' in EN, while every other surface writes 'EGP'. The Modify/Drop panels hardcode the same suffix. *Source:* src/components/enrollments/EnrollPanel.tsx:258; ModifyEnrollmentPanel.tsx:180,200,206,244,262; DropEnrollmentPanel.tsx:181,201,207. *Evidence:* [admin/1024/en/enrollments.png](evidence/admin/1024/en/enrollments.jpg)
- **Count strings don't pluralize and some are hardcoded English ('50 course available', '1 channels', '1 payments')**: Plain grammar errors on main list pages. 'channels' in the notifications table is not translated at all. *Source:* src/locales/en/courses.json:96; src/components/notifications/tabs/AdminSettingsTab.tsx:182,213,224. *Evidence:* [admin/1440/en/notifications.png](evidence/admin/1440/en/notifications.jpg), [admin/1440/en/reports.png](evidence/admin/1440/en/reports.jpg)
- **Arabic 'Sign in' link on Forgot Password reads 'تسجيل دخولل دخول' (garbled duplicate)**: The forgot-password footer link shows a typo and duplicated word on a public page. The prompt next to it is also misspelled ('فتكرت' should be 'افتكرت'). *Source:* src/locales/ar/common.json:136-137 (signIn 'تسجيل دخولل دخول', rememberPassword 'فتكرت...'). *Evidence:* [public/1440/ar/forgot-password.png](evidence/public/1440/ar/forgot-password.jpg)
- **Hardcoded English in Arabic UI: TopNavbar breadcrumb (activePage) and success toasts**: 22 TopNavbar usages pass literal English page names ('Directory', 'Courses', 'Competitions', 'Finance', 'Certificates'), so the Arabic breadcrumb shows 'الرئيسية / Directory'. showToast is called with English literals in 11 source files ('Course created successfully', etc.), so Arabic users get English confirmations. *Source:* activePage literals e.g. src/pages/ParentDetailPage.tsx:130, src/pages/CoursesPage.tsx:74,96,113; showToast English literals in ~11 files. *Evidence:* [admin/1440/ar/parents_id.png](evidence/admin/1440/ar/parents_id.jpg), [flows/1440/en/course_create_success.png](evidence/flows/1440/en/course_create_success.jpg)
