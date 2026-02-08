"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import type { Flashcard, Folder } from "@/lib/flashcard-store"
import { getNextIntervals, formatInterval } from "@/lib/flashcard-store"
import { ArrowLeft, MoreHorizontal, Check, HelpCircle } from "lucide-react"

interface StudyViewProps {
  dueCards: Flashcard[]
  folders: Folder[]
  allCards?: Flashcard[]
  onReview: (cardId: string, easy: boolean) => void
  onBack?: () => void
  selectedFolderId?: string | null
  totalDue?: number
}

export function StudyView({
  dueCards,
  folders,
  onReview,
  onBack,
  selectedFolderId,
  totalDue,
}: StudyViewProps) {
  const [showAnswer, setShowAnswer] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [phase, setPhase] = useState<"idle" | "exiting" | "entering">("idle")
  const pendingReview = useRef<{ cardId: string; easy: boolean } | null>(null)

  // Snapshot the current card so it doesn't change mid-animation
  const [displayCard, setDisplayCard] = useState<Flashcard | null>(
    dueCards[0] ?? null
  )

  // When dueCards changes and we're not animating, sync displayCard
  useEffect(() => {
    if (phase === "idle") {
      setDisplayCard(dueCards[0] ?? null)
    }
  }, [dueCards, phase])

  const total = totalDue ?? reviewed + dueCards.length
  const progress = total > 0 ? (reviewed / total) * 100 : 0

  const currentFolder = displayCard
    ? folders.find((f) => f.id === displayCard.folderId)
    : null

  const deckName = selectedFolderId
    ? (folders.find((f) => f.id === selectedFolderId)?.name ?? "Deck")
    : (currentFolder?.name ?? "All Decks")

  const intervals = displayCard ? getNextIntervals(displayCard) : null

  function handleReview(easy: boolean) {
    if (!displayCard || phase !== "idle") return

    // Store review to apply after animation
    pendingReview.current = { cardId: displayCard.id, easy }

    // Phase 1: fade out current card
    setPhase("exiting")

    setTimeout(() => {
      // Reset answer state while invisible
      setShowAnswer(false)
      setReviewed((r) => r + 1)

      // Apply review now - this changes dueCards in parent
      if (pendingReview.current) {
        onReview(pendingReview.current.cardId, pendingReview.current.easy)
        pendingReview.current = null
      }

      // Phase 2: brief pause then fade in the next card
      setTimeout(() => {
        setDisplayCard(dueCards.length > 1 ? dueCards[1] : null)
        setPhase("entering")

        setTimeout(() => {
          setPhase("idle")
        }, 50)
      }, 50)
    }, 200)
  }

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!displayCard || phase !== "idle") return
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault()
        if (!showAnswer) {
          setShowAnswer(true)
        }
      }
      if (showAnswer) {
        if (e.key === "1" || e.key === "h") {
          handleReview(false)
        } else if (e.key === "2" || e.key === "e") {
          handleReview(true)
        }
      }
    },
    [displayCard, showAnswer, phase]
  )

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  const isVisible = phase === "idle"

  // Empty / complete state
  if (!displayCard && phase === "idle") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="flex items-center justify-between px-5 pb-0 pt-4">
          {onBack ? (
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Learn</span>
            </button>
          ) : (
            <div />
          )}
          <h1 className="text-base font-bold text-foreground">{deckName}</h1>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <MoreHorizontal className="h-5 w-5" />
            <span>More</span>
          </div>
        </header>

        <div className="mx-4 mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full w-full rounded-full bg-muted-foreground" />
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary">
            <Check className="h-8 w-8 text-foreground" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            All caught up
          </h2>
          <p className="text-center text-sm text-muted-foreground">
            No cards due for review right now. Check back soon.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-5 pb-0 pt-4">
        {onBack ? (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Learn</span>
          </button>
        ) : (
          <div />
        )}
        <h1 className="text-base font-bold text-foreground">{deckName}</h1>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <MoreHorizontal className="h-5 w-5" />
          <span>More</span>
        </div>
      </header>

      {/* Progress bar */}
      <div className="mx-4 mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-muted-foreground transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Card content area */}
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <div
          className="flex w-full max-w-lg flex-col items-center transition-all duration-200"
          style={{
            opacity: isVisible ? 1 : 0,
            transform: isVisible ? "scale(1)" : "scale(0.97)",
          }}
        >
          {displayCard && showAnswer ? (
            <>
              <p className="mb-6 text-center text-xl leading-relaxed text-muted-foreground md:text-2xl">
                {displayCard.front}
              </p>
              <p className="text-center text-3xl font-semibold leading-relaxed text-foreground md:text-5xl">
                {displayCard.back}
              </p>
            </>
          ) : displayCard ? (
            <p className="text-center text-3xl font-semibold leading-relaxed text-foreground md:text-5xl">
              {displayCard.front}
            </p>
          ) : null}
        </div>
      </div>

      {/* Bottom buttons */}
      <div className="px-5 pb-8 pt-4">
        {showAnswer && displayCard ? (
          <div className="flex gap-4">
            <button
              onClick={() => handleReview(false)}
              className="flex flex-1 flex-col items-center gap-1 rounded-2xl bg-[#E84040] px-6 py-5 transition-all active:scale-[0.97]"
            >
              <span className="text-lg font-bold text-foreground">Hard</span>
              <span className="text-sm text-foreground/80">
                Show in{" "}
                {intervals
                  ? formatInterval(intervals.hardSeconds)
                  : "10 min"}
              </span>
            </button>
            <button
              onClick={() => handleReview(true)}
              className="flex flex-1 flex-col items-center gap-1 rounded-2xl bg-[#4CAF7D] px-6 py-5 transition-all active:scale-[0.97]"
            >
              <span className="text-lg font-bold text-foreground">Easy</span>
              <span className="text-sm text-foreground/80">
                Show in{" "}
                {intervals
                  ? formatInterval(intervals.easySeconds)
                  : "1 d"}
              </span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowAnswer(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#F5DEB3] px-6 py-5 transition-all active:scale-[0.98]"
          >
            <HelpCircle className="h-5 w-5 text-[#1a1a1a]" />
            <span className="text-lg font-medium text-[#1a1a1a]">
              Show{" "}
              <span className="font-semibold italic">answer</span>
            </span>
          </button>
        )}
      </div>
    </div>
  )
}
