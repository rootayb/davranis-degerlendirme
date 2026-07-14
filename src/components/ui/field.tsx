import { cn } from "@/lib/utils";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
};

export function Field({ label, hint, error, children, className }: FieldProps) {
  return (
    <label className={cn("grid gap-2", className)}>
      <span className="text-sm font-semibold text-[color:var(--panel-text)]">{label}</span>
      {children}
      {hint ? <span className="text-xs text-[color:var(--panel-text-soft)]">{hint}</span> : null}
      {error ? <span className="text-xs text-[color:var(--panel-danger-text)]">{error}</span> : null}
    </label>
  );
}

export function inputClassName() {
  return "min-h-9 w-full rounded-xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] px-3 py-2 text-sm text-[color:var(--panel-text)] outline-none transition placeholder:text-[color:var(--panel-text-soft)] focus:border-[color:var(--panel-border-strong)] focus:bg-[color:var(--panel-bg-hover)] focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10";
}
