"use client"

import { useState } from "react"
import type { Flashcard, Folder } from "@/lib/flashcard-store"
import { getCardCountForFolder, getDueCountForFolder } from "@/lib/flashcard-store"
import { cn } from "@/lib/utils"
import {
  FolderOpen,
  Plus,
  Trash2,
  ArrowLeft,
  X,
  FileUp,
  BookOpen,
} from "lucide-react"

interface ManageViewProps {
  folders: Folder[]
  cards: Flashcard[]
  onAddFolder: (name: string) => void
  onDeleteFolder: (folderId: string) => void
  onAddCard: (folderId: string, front: string, back: string) => void
  onDeleteCard: (cardId: string) => void
  onStudyFolder: (folderId: string) => void
}

export function ManageView({
  folders,
  cards,
  onAddFolder,
  onDeleteFolder,
  onAddCard,
  onDeleteCard,
  onStudyFolder,
}: ManageViewProps) {
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [showNewCard, setShowNewCard] = useState(false)
  const [newFront, setNewFront] = useState("")
  const [newBack, setNewBack] = useState("")
  const [showBulkAdd, setShowBulkAdd] = useState(false)
  const [bulkText, setBulkText] = useState("")
  const [bulkSeparator, setBulkSeparator] = useState<"tab" | "semicolon" | "dash">("tab")

  const folderCards = selectedFolder
    ? cards.filter((c) => c.folderId === selectedFolder)
    : []
  const currentFolder = selectedFolder
    ? folders.find((f) => f.id === selectedFolder)
    : null

  function handleAddFolder() {
    if (newFolderName.trim()) {
      onAddFolder(newFolderName.trim())
      setNewFolderName("")
      setShowNewFolder(false)
    }
  }

  function handleAddCard() {
    if (newFront.trim() && newBack.trim() && selectedFolder) {
      onAddCard(selectedFolder, newFront.trim(), newBack.trim())
      setNewFront("")
      setNewBack("")
      setShowNewCard(false)
    }
  }

  function handleBulkAdd() {
    if (!bulkText.trim() || !selectedFolder) return

    const separatorMap = {
      tab: "\t",
      semicolon: ";",
      dash: " - ",
    }
    const sep = separatorMap[bulkSeparator]
    const lines = bulkText.split("\n").filter((line) => line.trim())
    let addedCount = 0

    for (const line of lines) {
      const parts = line.split(sep)
      if (parts.length >= 2) {
        const front = parts[0].trim()
        const back = parts.slice(1).join(sep).trim()
        if (front && back) {
          onAddCard(selectedFolder, front, back)
          addedCount++
        }
      }
    }

    if (addedCount > 0) {
      setBulkText("")
      setShowBulkAdd(false)
    }
  }

  const bulkPlaceholders = {
    tab: "Front [Tab] Back\nWhat is DNA?\tDeoxyribonucleic acid\nWhat is RNA?\tRibonucleic acid",
    semicolon: "Front ; Back\nWhat is DNA? ; Deoxyribonucleic acid\nWhat is RNA? ; Ribonucleic acid",
    dash: "Front - Back\nWhat is DNA? - Deoxyribonucleic acid\nWhat is RNA? - Ribonucleic acid",
  }

  const bulkLineCount = bulkText.split("\n").filter((l) => l.trim()).length

  // Folder detail view
  if (selectedFolder && currentFolder) {
    return (
      <div className="flex flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-border px-8 py-6">
          <button
            onClick={() => {
              setSelectedFolder(null)
              setShowBulkAdd(false)
              setShowNewCard(false)
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Back to folders"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex-1">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              {currentFolder.name}
            </h2>
            <p className="text-xs text-muted-foreground">
              {folderCards.length} card{folderCards.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onStudyFolder(selectedFolder)}
              className="flex items-center gap-2 rounded-xl border-2 border-foreground bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
            >
              <BookOpen className="h-4 w-4" />
              Study
            </button>
            <button
              onClick={() => {
                setShowBulkAdd(true)
                setShowNewCard(false)
              }}
              className="flex items-center gap-2 rounded-xl border border-border bg-transparent px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <FileUp className="h-4 w-4" />
              Bulk Add
            </button>
            <button
              onClick={() => {
                setShowNewCard(true)
                setShowBulkAdd(false)
              }}
              className="flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
            >
              <Plus className="h-4 w-4" />
              Add Card
            </button>
          </div>
        </div>

        {/* Bulk add form */}
        {showBulkAdd && (
          <div className="border-b border-border px-8 py-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Bulk Add Cards
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    One card per line. Separate front and back with your chosen
                    delimiter.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowBulkAdd(false)
                    setBulkText("")
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-label="Close bulk add"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Separator selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Separator:</span>
                {(
                  [
                    { key: "tab", label: "Tab" },
                    { key: "semicolon", label: "Semicolon (;)" },
                    { key: "dash", label: "Dash (-)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => setBulkSeparator(opt.key)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      bulkSeparator === opt.key
                        ? "bg-foreground text-background"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={bulkPlaceholders[bulkSeparator]}
                rows={8}
                className="w-full resize-y rounded-lg border border-border bg-secondary px-4 py-3 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
              />

              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {bulkLineCount} line{bulkLineCount !== 1 ? "s" : ""} detected
                </p>
                <button
                  onClick={handleBulkAdd}
                  disabled={bulkLineCount === 0}
                  className="rounded-xl bg-foreground px-6 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Add {bulkLineCount} Card{bulkLineCount !== 1 ? "s" : ""}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New card form */}
        {showNewCard && (
          <div className="border-b border-border px-8 py-6">
            <div className="flex items-start gap-4">
              <div className="flex flex-1 flex-col gap-3">
                <input
                  type="text"
                  placeholder="Front (question)"
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  onKeyDown={(e) => e.key === "Enter" && handleAddCard()}
                  autoFocus
                />
                <input
                  type="text"
                  placeholder="Back (answer)"
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  onKeyDown={(e) => e.key === "Enter" && handleAddCard()}
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddCard}
                  className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowNewCard(false)
                    setNewFront("")
                    setNewBack("")
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-label="Cancel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Card list */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {folderCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <p className="text-sm text-muted-foreground">
                No cards yet. Add your first card above.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {folderCards.map((card) => (
                <div
                  key={card.id}
                  className="group flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-foreground/20"
                >
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      {card.front}
                    </p>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {card.back}
                    </p>
                  </div>
                  <button
                    onClick={() => onDeleteCard(card.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-accent hover:text-foreground group-hover:opacity-100"
                    aria-label="Delete card"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // Folder grid view
  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-8 py-6">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            Folders
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {folders.length} folder{folders.length !== 1 ? "s" : ""} ·{" "}
            {cards.length} total card{cards.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowNewFolder(true)}
          className="flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
        >
          <Plus className="h-4 w-4" />
          New Folder
        </button>
      </div>

      {/* New folder form */}
      {showNewFolder && (
        <div className="border-b border-border px-8 py-5">
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="flex-1 rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleAddFolder()}
            />
            <button
              onClick={handleAddFolder}
              className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
            >
              Create
            </button>
            <button
              onClick={() => {
                setShowNewFolder(false)
                setNewFolderName("")
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Folder grid */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {folders.map((folder) => {
            const cardCount = getCardCountForFolder(cards, folder.id)
            const dueCount = getDueCountForFolder(cards, folder.id)
            return (
              <div
                key={folder.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedFolder(folder.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setSelectedFolder(folder.id)
                  }
                }}
                className={cn(
                  "group relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-6 text-center transition-all hover:border-foreground/30 hover:bg-accent"
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
                  <FolderOpen className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {folder.name}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {cardCount} card{cardCount !== 1 ? "s" : ""}
                    {dueCount > 0 && (
                      <span className="text-foreground">
                        {" "}
                        · {dueCount} due
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteFolder(folder.id)
                  }}
                  className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-secondary hover:text-foreground group-hover:opacity-100"
                  aria-label={`Delete ${folder.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
