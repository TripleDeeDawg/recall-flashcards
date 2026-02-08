"use client"

import { useState, useEffect, useCallback } from "react"
import { Layers, ArrowRight } from "lucide-react"
import { Sidebar } from "@/components/sidebar"
import { StudyView } from "@/components/study-view"
import { ManageView } from "@/components/manage-view"
import {
  loadState,
  saveState,
  getDueCards,
  reviewCard,
  updateStreak,
  addFolder,
  deleteFolder,
  addCard,
  deleteCard,
  type AppState,
} from "@/lib/flashcard-store"

function StudySelectFolderView({ onGoToManage }: { onGoToManage: () => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary">
          <Layers className="h-8 w-8 text-foreground" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Select a folder to practice
        </h2>
        <p className="text-center text-sm text-muted-foreground max-w-sm">
          Go to Manage, open a folder, and click Study to practice only that
          folder&apos;s cards. Cards are never mixed between folders.
        </p>
        <button
          onClick={onGoToManage}
          className="flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
        >
          <span>Go to Manage</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export default function Page() {
  const [state, setState] = useState<AppState | null>(null)
  const [view, setView] = useState<"study" | "manage">("study")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  /** Folder to study; only its due cards are shown. Set from Manage via "Study" button. */
  const [studyFolderId, setStudyFolderId] = useState<string | null>(null)

  useEffect(() => {
    setState(loadState())
  }, [])

  // Save state when tab is hidden or page is about to unload (backup for rare edge cases).
  useEffect(() => {
    if (!state) return
    const save = () => saveState(state)
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") save()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    window.addEventListener("beforeunload", save)
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener("beforeunload", save)
    }
  }, [state])

  const persist = useCallback((newState: AppState) => {
    setState(newState)
    saveState(newState)
  }, [])

  if (!state) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    )
  }

  const dueCards = getDueCards(state.cards, studyFolderId ?? undefined)
  const dueCountForSidebar = studyFolderId
    ? getDueCards(state.cards, studyFolderId).length
    : getDueCards(state.cards).length

  function handleReview(cardId: string, remembered: boolean) {
    if (!state) return
    const card = state.cards.find((c) => c.id === cardId)
    if (!card) return
    const updatedCard = reviewCard(card, remembered)
    const updatedCards = state.cards.map((c) =>
      c.id === cardId ? updatedCard : c
    )
    const updatedState = updateStreak({ ...state, cards: updatedCards })
    persist(updatedState)
  }

  function handleAddFolder(name: string) {
    if (!state) return
    persist(addFolder(state, name))
  }

  function handleDeleteFolder(folderId: string) {
    if (!state) return
    persist(deleteFolder(state, folderId))
    if (studyFolderId === folderId) setStudyFolderId(null)
  }

  function handleAddCard(folderId: string, front: string, back: string) {
    if (!state) return
    persist(addCard(state, folderId, front, back))
  }

  function handleDeleteCard(cardId: string) {
    if (!state) return
    persist(deleteCard(state, cardId))
  }

  return (
    <main className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        view={view}
        onViewChange={setView}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        streak={state.streak}
        dueCount={dueCountForSidebar}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        {view === "study" ? (
          studyFolderId ? (
            <StudyView
              dueCards={dueCards}
              folders={state.folders}
              selectedFolderId={studyFolderId}
              totalDue={dueCards.length}
              onReview={handleReview}
              onBack={() => setView("manage")}
            />
          ) : (
            <StudySelectFolderView onGoToManage={() => setView("manage")} />
          )
        ) : (
          <ManageView
            folders={state.folders}
            cards={state.cards}
            onAddFolder={handleAddFolder}
            onDeleteFolder={handleDeleteFolder}
            onAddCard={handleAddCard}
            onDeleteCard={handleDeleteCard}
            onStudyFolder={(folderId) => {
              setStudyFolderId(folderId)
              setView("study")
            }}
          />
        )}
      </div>
    </main>
  )
}
