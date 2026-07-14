"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { cn } from "@/lib/utils";

export function DisclosureCard({
  eyebrow,
  title,
  description,
  summary,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  className,
  bodyClassName,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  summary?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (nextOpen: boolean) => void;
  className?: string;
  bodyClassName?: string;
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = typeof open === "boolean";
  const isOpen = isControlled ? Boolean(open) : internalOpen;

  const toggle = () => {
    const nextOpen = !isOpen;
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  return (
    <div
      className={cn(
        "rounded-[16px] border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] shadow-[var(--panel-shadow)]",
        className,
      )}
    >
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left"
      >
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-2">
            {eyebrow ? (
              <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[color:var(--panel-text-soft)]">
                {eyebrow}
              </div>
            ) : null}
            <div className="text-base font-semibold text-[color:var(--panel-text)]">{title}</div>
            {description ? (
              <p className="max-w-3xl text-sm leading-6 text-[color:var(--panel-text-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          {summary ? (
            <div className="flex flex-wrap gap-2 text-sm text-[color:var(--panel-text-muted)]">
              {summary}
            </div>
          ) : null}
        </div>
        <span className="mt-1 inline-flex rounded-lg border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-base)] p-2 text-[color:var(--panel-text-muted)]">
          {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </span>
      </button>

      {isOpen ? (
        <div className={cn("border-t border-[color:var(--panel-border)] px-4 pb-4 pt-4", bodyClassName)}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
