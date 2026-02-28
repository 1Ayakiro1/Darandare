"use client"

import { useState } from "react"
import { SendHorizonal } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { Author } from "./types"

interface CommentComposerProps {
  currentUser: Author | null
  onSubmit: (text: string) => void
  placeholder?: string
  maxLength?: number
  autoFocus?: boolean
  compact?: boolean
}

export function CommentComposer({
  currentUser,
  onSubmit,
  placeholder = "Write a comment...",
  maxLength = 2000,
  autoFocus = false,
  compact = false,
}: CommentComposerProps) {
  const [text, setText] = useState("")
  const [isFocused, setIsFocused] = useState(false)

  const handleSubmit = () => {
    const trimmed = text.trim()
    if (!trimmed || !currentUser) return
    onSubmit(trimmed)
    setText("")
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const initials = currentUser?.username
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "?"

  if (!currentUser) {
    return (
      <div className="rounded-lg border border-border bg-secondary/50 px-4 py-3.5 text-center text-sm text-muted-foreground">
        Sign in to join the conversation.
      </div>
    )
  }

  const showMeta = isFocused || text.length > 0

  return (
    <div className="flex gap-2.5 sm:gap-3">
      <Avatar className={compact ? "size-7" : "size-7 sm:size-8"}>
        {currentUser.avatarUrl && (
          <AvatarImage src={currentUser.avatarUrl} alt={currentUser.username} />
        )}
        <AvatarFallback className="text-[10px] sm:text-[11px] font-semibold bg-secondary text-muted-foreground">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div
          className={`
            rounded-md border bg-card transition-colors duration-150
            ${isFocused ? "border-ring/50 ring-2 ring-ring/10" : "border-input"}
          `}
        >
          <textarea
            placeholder={placeholder}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, maxLength))}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            autoFocus={autoFocus}
            className={`
              w-full bg-transparent resize-none outline-none
              text-[13px] sm:text-sm leading-relaxed
              placeholder:text-muted-foreground/50
              px-3 pt-2.5 pb-1.5
              ${compact ? "min-h-9" : "min-h-[64px]"}
            `}
            aria-label="Comment text"
            maxLength={maxLength}
          />
          {showMeta && (
            <div className="flex items-center justify-between px-3 pb-2">
              <span
                className={`text-[10px] tabular-nums ${
                  text.length >= maxLength
                    ? "text-destructive font-medium"
                    : "text-muted-foreground/40"
                }`}
              >
                {text.length}/{maxLength}
              </span>
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!text.trim()}
                aria-label="Submit comment"
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <SendHorizonal className="size-3.5" />
                <span className={compact ? "sr-only" : "hidden sm:inline"}>
                  Comment
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
