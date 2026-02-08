"use client"

import { BookOpen, Layers, ChevronLeft, ChevronRight, Flame } from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarProps {
  view: "study" | "manage"
  onViewChange: (view: "study" | "manage") => void
  collapsed: boolean
  onToggle: () => void
  streak: number
  dueCount: number
}

export function Sidebar({
  view,
  onViewChange,
  collapsed,
  onToggle,
  streak,
  dueCount,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        "relative flex flex-col border-r border-border bg-secondary/40 transition-all duration-300 ease-in-out",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-5">
        {!collapsed && (
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Recall
          </h1>
        )}
        <button
          onClick={onToggle}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            collapsed && "mx-auto"
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex flex-1 flex-col gap-1 p-3">
        <button
          onClick={() => onViewChange("study")}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
            view === "study"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          )}
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <span className="flex flex-1 items-center justify-between">
              Study
              {dueCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-background px-1.5 text-xs font-bold text-foreground">
                  {dueCount}
                </span>
              )}
            </span>
          )}
        </button>
        <button
          onClick={() => onViewChange("manage")}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
            view === "manage"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          )}
        >
          <Layers className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Manage</span>}
        </button>
      </nav>

      {/* Streak */}
      <div className="border-t border-border p-4 space-y-2">
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed ? "justify-center" : "justify-start"
          )}
        >
          <Flame className="h-4 w-4 text-foreground" />
          {!collapsed && (
            <span className="text-sm font-semibold text-foreground">
              {streak} day{streak !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        {!collapsed && (
          <p className="text-xs text-muted-foreground">
            Progress saved locally
          </p>
        )}
      </div>
    </aside>
  )
}
