# Recall — Flashcard App — Key Details (for Claude)

This document summarizes the important technical and product details of the **Recall** flashcard app so an AI (e.g. Claude) can work on it effectively.

---

## 1. Product overview

- **Name:** Recall  
- **Tagline / purpose:** “A minimalist flashcard app with spaced repetition for efficient learning.”
- **Platform:** Web (Next.js), client-side state; no backend or auth.

---

## 2. Tech stack

| Layer | Technology |
|-------|------------|
| Framework | **Next.js 16** (App Router) |
| Language | **TypeScript** |
| UI | **React 19**, **Tailwind CSS**, **Radix UI** (via shadcn/ui) |
| Font | **Inter** (next/font) |
| State / persistence | In-memory React state + **localStorage** (key: `recall-flashcard-app-v2`) |
| Package manager | **pnpm** |

- **UI system:** shadcn/ui (default style, neutral base, CSS variables, no prefix). Components live in `components/ui/`. Utils: `@/lib/utils` (`cn()`), aliases: `@/components`, `@/lib`, `@/hooks`. Icons: **lucide-react**.

---

## 3. Project structure (high level)

```
app/
  layout.tsx      # Root layout, Inter font, metadata, viewport
  page.tsx        # Single page: loads state, sidebar + study/manage view
  globals.css     # Tailwind + CSS variables (dark theme)
components/
  sidebar.tsx     # App sidebar (Study / Manage, streak, collapse)
  study-view.tsx  # Study session UI (due cards, Hard/Easy, progress)
  manage-view.tsx # Folders + cards CRUD, bulk add
  theme-provider.tsx
  ui/             # shadcn components (many, mostly unused by main flow)
lib/
  flashcard-store.ts   # Data model, SRS logic, localStorage, all mutations
  utils.ts             # cn() for classNames
hooks/
  use-mobile.tsx, use-toast.ts
```

- **Entry:** `app/page.tsx` is a client component that loads `AppState` from `loadState()`, then renders `Sidebar` + either `StudyView` or `ManageView`. All real logic is in `lib/flashcard-store.ts` and the three main components.

---

## 4. Data model (`lib/flashcard-store.ts`)

### 4.1 Core types

- **`Flashcard`**  
  - `id`, `folderId`, `front`, `back`  
  - `learningStep` (number): 0–5 = learning, 6+ = graduated  
  - `interval` (seconds): used when graduated  
  - `nextDueTime` (ISO string): when the card is next due  

- **`Folder`**  
  - `id`, `name`  

- **`AppState`**  
  - `folders: Folder[]`, `cards: Flashcard[]`, `streak: number`, `lastStudyDate: string | null`  

### 4.2 Spaced repetition (SRS)

- **Learning steps (seconds):**  
  `[10, 25, 120, 600, 3600, 18000]`  
  i.e. 10s → 25s → 2min → 10min → 1h → 5h. After that, card is **graduated**.

- **Graduated:**  
  - Base interval = **1 day** (86400 s).  
  - **Hard:** `interval * 1.2`  
  - **Easy:** `interval * 2.5`  

- **Learning phase:**  
  - **Easy:** advance to next step (or graduate at end of ladder).  
  - **Hard:** reset to step 1 (25s), with a minimum of 10 min for UX when that step &lt; 10 min.

- **Due cards:** `nextDueTime <= now` (optional filter by `folderId`).

### 4.3 Store API (used by the app)

- **Persistence:** `loadState()`, `saveState(state)`  
- **Review:** `reviewCard(card, easy: boolean)` → updated `Flashcard`  
- **Intervals (for UI):** `getNextIntervals(card)` → `{ hardSeconds, easySeconds }`  
- **Formatting:** `formatInterval(seconds)` → e.g. `"10 min"`, `"1 d"`  
- **Queries:** `getDueCards(cards, folderId?)`, `getAllCardsForFolder(cards, folderId)`, `getCardCountForFolder`, `getDueCountForFolder`  
- **Mutations:** `addFolder`, `deleteFolder`, `addCard`, `deleteCard`, `updateStreak`  

All mutations are pure: they take `AppState` and return a new `AppState`. The page then calls `saveState(newState)` and sets React state.

### 4.4 Default data

- **Default folders:** Spanish, Biology, JavaScript, Design (ids `folder-1` … `folder-4`).  
- **Default cards:** 11 sample cards across those folders (e.g. Spanish phrases, biology, JS, design).  
- If no saved state in localStorage, `loadState()` writes this default state to localStorage and returns it.

### 4.5 IDs

- Generated with `Math.random().toString(36).substring(2, 15) + Date.now().toString(36)`.

---

## 5. Main UI flows

### 5.1 `app/page.tsx`

- Uses `useState` for: `state: AppState | null`, `view: "study" | "manage"`, `sidebarCollapsed`.  
- On mount: `setState(loadState())`.  
- Persistence: `persist(newState)` = `setState` + `saveState`.  
- Renders a loading spinner until `state` is non-null.  
- Passes `dueCards = getDueCards(state.cards)` into `StudyView`.  
- **Handlers:**  
  - `handleReview(cardId, remembered)` → `reviewCard` + `updateStreak` + persist  
  - `handleAddFolder`, `handleDeleteFolder`, `handleAddCard`, `handleDeleteCard` → call store then persist  

### 5.2 Sidebar (`components/sidebar.tsx`)

- **Study** / **Manage** tabs; shows due count badge on Study when `dueCount > 0`.  
- Collapsible (chevron); width `w-64` / `w-16`.  
- Footer: streak (e.g. “3 days”) with Flame icon.  
- No folder list in sidebar; folder selection is only in Manage view.

### 5.3 Study view (`components/study-view.tsx`)

- **Inputs:** `dueCards`, `folders`, `onReview(cardId, easy)`, optional `onBack`, `selectedFolderId`, `totalDue`.  
- **Flow:**  
  - Shows one card at a time (front only, then “Show answer” reveals back).  
  - After answer: **Hard** (red `#E84040`) or **Easy** (green `#4CAF7D`). Buttons show next interval (e.g. “Show in 10 min”, “Show in 1 d”).  
- **Animation:** “idle” → “exiting” (200ms) → apply review → “entering” (50ms) → “idle”. `displayCard` is synced from `dueCards[0]` only when phase is “idle” to avoid mid-animation swaps.  
- **Keyboard:**  
  - Space/Enter: show answer (if not shown).  
  - When answer shown: `1` or `h` = Hard, `2` or `e` = Easy.  
- **Empty state:** “All caught up” when no `displayCard` and idle.  
- **Deck name in header:** From `selectedFolderId` or current card’s folder or “All Decks”.  
- Progress bar: `reviewed / total` (total = `totalDue ?? reviewed + dueCards.length`).

### 5.4 Manage view (`components/manage-view.tsx`)

- **Two levels:** Folder grid → folder detail (list of cards in that folder).  
- **Folder grid:**  
  - “New Folder” opens inline input; Create/Cancel.  
  - Each folder shows card count and “X due”. Click folder to open detail.  
  - Delete folder (trash icon on hover) → `onDeleteFolder`; deletes folder and its cards.  
- **Folder detail:**  
  - Header: folder name, card count, “Bulk Add”, “Add Card”.  
  - **Bulk Add:** Textarea; separator options: Tab, Semicolon, Dash. One card per line, “front separator back”. Placeholders and “X line(s) detected” / “Add X Card(s)”.  
  - **Add Card:** Two inputs (front, back), Save/Cancel. Enter to submit.  
  - Card list: front + back per card, delete (trash on hover).  
- **State:** `selectedFolder`, `showNewFolder`, `newFolderName`, `showNewCard`, `newFront`, `newBack`, `showBulkAdd`, `bulkText`, `bulkSeparator`.

---

## 6. Theming and styling

- **Theme:** Dark by default. `app/globals.css` defines `:root` with HSL variables (e.g. `--background: 0 0% 0%`, `--foreground: 0 0% 100%`).  
- **Tailwind:** `tailwind.config.ts` maps these (e.g. `background: 'hsl(var(--background))'`). `darkMode: ['class']`; theme-provider exists but root uses dark variables directly.  
- **Custom utilities:** `.text-balance`, `.perspective-1000`, `.preserve-3d`, `.backface-hidden`, `.rotate-y-180` (likely for future or unused features).  
- **Study view colors:** Hard `#E84040`, Easy `#4CAF7D`, “Show answer” button `#F5DEB3` (wheat).

---

## 7. Configuration and tooling

- **Next.js:** `next.config.mjs` — `typescript.ignoreBuildErrors: true`, `images.unoptimized: true`.  
- **Paths:** `@/*` → repo root (`tsconfig.json`).  
- **Lint:** `pnpm run lint` (ESLint).  
- **Scripts:** `dev`, `build`, `start`, `lint`.

---

## 8. Notable implementation details

- **SSR:** `loadState()` returns default state when `typeof window === "undefined"`; no localStorage on server.  
- **Streak:** `updateStreak` is called on every review; streak increments only once per calendar day; consecutive days required (yesterday → today).  
- **Study view:** Review is applied after exit animation so that `dueCards` updates (and next card appears) without flicker.  
- **Bulk add:** Only lines with at least two parts (after separator) become cards; “back” is everything after first separator (`parts.slice(1).join(sep)`).  
- **Delete folder:** Removes folder and all cards in that folder in one update.

---

## 9. Potential bug (store)

In `getNextIntervals`, inside the learning-phase branch when graduating (`nextStep >= LEARNING_STEPS_SECONDS.length`), there is a stray line:

```ts
easySeconds: GRADUATED_BASE_INTERVAL
```

This is a JavaScript label, not an assignment. The function still returns `{ hardSeconds, easySeconds: GRADUATED_BASE_INTERVAL }` correctly, so behavior is correct; the line is dead code and could be removed for clarity.

---

## 10. What’s not in the app (for context)

- No backend, no auth, no sync.  
- No per-folder study filter in the main Study view (all due cards from all folders are studied together; `selectedFolderId` is passed but not used to filter in `page.tsx`).  
- No editing of existing cards or folder names (only add/delete).  
- No undo, no export/import.  
- Theme provider is present but root layout doesn’t wrap with it; globals are dark-only.

---

This file is the single source of truth for key architectural and product details when modifying or extending Recall.
