"use client";

import { BookOpenCheck } from "lucide-react";
import { cn } from "@/core/lib/utils";
import type { LearningKnowledgeContext } from "../types";

/** Quiet indicator that the AI used the complete Knowledge Note, not fragments. */
export function KnowledgeContextBadge({
  context,
  className,
}: {
  context?: LearningKnowledgeContext | null;
  className?: string;
}) {
  if (!context?.topics?.length) return null;
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-1 text-[11px] text-zinc-400",
        className
      )}
    >
      <BookOpenCheck className="h-3 w-3 shrink-0" aria-hidden />
      <span>
        Full Knowledge Note: {context.topics.join(" + ")}
        {context.noteCount
          ? ` · ${context.noteCount} ${context.noteCount === 1 ? "entry" : "entries"}`
          : ""}
      </span>
    </p>
  );
}
