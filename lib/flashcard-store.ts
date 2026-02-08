export interface Flashcard {
  id: string
  folderId: string
  front: string
  back: string
  /** Learning step: 0-5 = learning phase, 6+ = graduated */
  learningStep: number
  /** Interval in seconds for graduated cards */
  interval: number
  /** Full ISO datetime for next review */
  nextDueTime: string
}

export interface Folder {
  id: string
  name: string
}

export interface AppState {
  folders: Folder[]
  cards: Flashcard[]
  streak: number
  lastStudyDate: string | null
}

const STORAGE_KEY = "recall-flashcard-app-v2"

// Optimem-style learning ladder (in seconds)
const LEARNING_STEPS_SECONDS = [
  10,      // Step 0: 10 seconds
  25,      // Step 1: 25 seconds
  120,     // Step 2: 2 minutes
  600,     // Step 3: 10 minutes
  3600,    // Step 4: 1 hour
  18000,   // Step 5: 5 hours
]

const GRADUATED_BASE_INTERVAL = 86400 // 1 day in seconds

function getToday(): string {
  return new Date().toISOString().split("T")[0]
}

function getNow(): string {
  return new Date().toISOString()
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
}

/**
 * Compute the next interval for "Hard" and "Easy" buttons.
 * Returns { hardSeconds, easySeconds }
 */
export function getNextIntervals(card: Flashcard): {
  hardSeconds: number
  easySeconds: number
} {
  const step = card.learningStep
  const isGraduated = step >= LEARNING_STEPS_SECONDS.length

  if (isGraduated) {
    // Graduated card: Hard = interval * 1.2, Easy = interval * 2.5
    const hardSeconds = Math.round(card.interval * 1.2)
    const easySeconds = Math.round(card.interval * 2.5)
    return { hardSeconds, easySeconds }
  }

  // Learning phase card
  // Hard: reset to step 1 interval (25s), minimum 10 min for UX
  const hardSeconds = LEARNING_STEPS_SECONDS[Math.min(1, step)] < 600
    ? 600
    : LEARNING_STEPS_SECONDS[Math.min(1, step)]

  // Easy: advance to next step, or graduate
  const nextStep = step + 1
  if (nextStep >= LEARNING_STEPS_SECONDS.length) {
    // Graduating
    easySeconds: GRADUATED_BASE_INTERVAL
    return { hardSeconds, easySeconds: GRADUATED_BASE_INTERVAL }
  }
  const easySeconds = LEARNING_STEPS_SECONDS[nextStep]

  return { hardSeconds, easySeconds }
}

/**
 * Format seconds into a human-readable string like "10 min", "1 h", "1 d", "3 d"
 */
export function formatInterval(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h`
  const days = Math.round(seconds / 86400)
  return `${days} d`
}

export function reviewCard(card: Flashcard, easy: boolean): Flashcard {
  const { hardSeconds, easySeconds } = getNextIntervals(card)

  if (easy) {
    // Advance step
    const newStep = card.learningStep + 1
    const isNowGraduated = newStep >= LEARNING_STEPS_SECONDS.length
    const intervalUsed = easySeconds
    const nextDate = new Date(Date.now() + intervalUsed * 1000)
    return {
      ...card,
      learningStep: newStep,
      interval: isNowGraduated ? intervalUsed : card.interval,
      nextDueTime: nextDate.toISOString(),
    }
  }

  // Hard: reset learning step, or reduce graduated interval
  const isGraduated = card.learningStep >= LEARNING_STEPS_SECONDS.length
  const newStep = isGraduated ? card.learningStep : Math.min(1, card.learningStep)
  const intervalUsed = hardSeconds
  const nextDate = new Date(Date.now() + intervalUsed * 1000)
  return {
    ...card,
    learningStep: newStep,
    interval: isGraduated ? intervalUsed : card.interval,
    nextDueTime: nextDate.toISOString(),
  }
}

export function getDueCards(cards: Flashcard[], folderId?: string): Flashcard[] {
  const now = getNow()
  return cards.filter(
    (c) => c.nextDueTime <= now && (folderId ? c.folderId === folderId : true)
  )
}

export function getAllCardsForFolder(cards: Flashcard[], folderId: string): Flashcard[] {
  return cards.filter((c) => c.folderId === folderId)
}

const DEFAULT_FOLDERS: Folder[] = [
  { id: "folder-1", name: "Spanish" },
  { id: "folder-2", name: "Biology" },
  { id: "folder-3", name: "JavaScript" },
  { id: "folder-4", name: "Design" },
]

function makeCard(id: string, folderId: string, front: string, back: string): Flashcard {
  return {
    id,
    folderId,
    front,
    back,
    learningStep: 0,
    interval: GRADUATED_BASE_INTERVAL,
    nextDueTime: getNow(),
  }
}

const DEFAULT_CARDS: Flashcard[] = [
  makeCard("c1", "folder-1", "Could you please repeat that?", "¿Puede repetir eso?"),
  makeCard("c2", "folder-1", "Where is the train station?", "¿Dónde está la estación de tren?"),
  makeCard("c3", "folder-1", "I would like a coffee, please", "Me gustaría un café, por favor"),
  makeCard("c4", "folder-2", "What is the powerhouse of the cell?", "The mitochondria"),
  makeCard("c5", "folder-2", "What is DNA?", "Deoxyribonucleic acid — carries genetic instructions"),
  makeCard("c6", "folder-2", "What is photosynthesis?", "Plants converting light energy into chemical energy"),
  makeCard("c7", "folder-3", "What does 'const' do in JavaScript?", "Declares a block-scoped constant that cannot be reassigned"),
  makeCard("c8", "folder-3", "What is a closure?", "A function retaining access to its lexical scope when called outside it"),
  makeCard("c9", "folder-3", "What is the event loop?", "Handles async callbacks by checking the task queue"),
  makeCard("c10", "folder-4", "What is whitespace in design?", "Empty space between elements improving readability"),
  makeCard("c11", "folder-4", "What is a design system?", "Reusable components and guidelines for consistent UI"),
]

export function loadState(): AppState {
  if (typeof window === "undefined") {
    return { folders: DEFAULT_FOLDERS, cards: DEFAULT_CARDS, streak: 0, lastStudyDate: null }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as AppState
    }
  } catch {
    // ignore
  }
  const initial: AppState = {
    folders: DEFAULT_FOLDERS,
    cards: DEFAULT_CARDS,
    streak: 0,
    lastStudyDate: null,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
  return initial
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function updateStreak(state: AppState): AppState {
  const today = getToday()
  if (state.lastStudyDate === today) return state
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split("T")[0]
  const newStreak = state.lastStudyDate === yesterdayStr ? state.streak + 1 : 1
  return { ...state, streak: newStreak, lastStudyDate: today }
}

export function addFolder(state: AppState, name: string): AppState {
  return { ...state, folders: [...state.folders, { id: generateId(), name }] }
}

export function deleteFolder(state: AppState, folderId: string): AppState {
  return {
    ...state,
    folders: state.folders.filter((f) => f.id !== folderId),
    cards: state.cards.filter((c) => c.folderId !== folderId),
  }
}

export function addCard(state: AppState, folderId: string, front: string, back: string): AppState {
  const newCard: Flashcard = {
    id: generateId(),
    folderId,
    front,
    back,
    learningStep: 0,
    interval: GRADUATED_BASE_INTERVAL,
    nextDueTime: getNow(),
  }
  return { ...state, cards: [...state.cards, newCard] }
}

export function deleteCard(state: AppState, cardId: string): AppState {
  return { ...state, cards: state.cards.filter((c) => c.id !== cardId) }
}

export function getCardCountForFolder(cards: Flashcard[], folderId: string): number {
  return cards.filter((c) => c.folderId === folderId).length
}

export function getDueCountForFolder(cards: Flashcard[], folderId: string): number {
  return getDueCards(cards, folderId).length
}
