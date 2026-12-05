import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, accent: customAccent, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; accent?: "primary" | "secondary" | "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  const accent = tone ?? customAccent ?? "primary";
  const frame = accent === "success"
    ? "border-l-success"
    : accent === "warning"
      ? "border-l-warning"
      : accent === "destructive"
        ? "border-l-destructive"
        : accent === "secondary"
          ? "border-l-secondary"
        : "border-l-primary";
  const iconTone = accent === "success"
    ? "bg-success/15 text-success"
    : accent === "warning"
      ? "bg-warning/20 text-accent-foreground"
      : accent === "destructive"
        ? "bg-destructive/10 text-destructive"
        : accent === "secondary"
          ? "bg-secondary/30 text-secondary-foreground"
        : "bg-primary/10 text-primary";
  const valueTone = accent === "success"
    ? "text-success"
    : accent === "warning"
      ? "text-foreground"
      : accent === "destructive"
        ? "text-destructive"
        : accent === "secondary"
          ? "text-secondary-foreground"
        : "text-primary";

  return <article className={cn(
    "@container/metric group relative isolate flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-shadow duration-200 hover:shadow-md",
    prominent
      ? "col-span-2 min-h-40 border-primary bg-primary px-4 py-4 text-primary-foreground shadow-md after:absolute after:right-0 after:top-0 after:h-1 after:w-24 after:bg-secondary sm:min-h-44 sm:px-6 sm:py-5"
      : cn("min-h-32 border-l-4 px-3 py-3 sm:min-h-40 sm:px-5 sm:py-5", frame),
    prominent && accent === "destructive" && "border-destructive bg-destructive text-destructive-foreground after:bg-destructive-foreground",
  )}>
    <div className={cn("flex min-h-9 min-w-0 items-center gap-2", prominent ? "text-primary-foreground" : "text-muted-foreground")}>
      <span className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-md sm:h-10 sm:w-10",
        prominent ? "bg-secondary text-secondary-foreground" : iconTone,
      )}>
        <Icon className="h-[1.125rem] w-[1.125rem] sm:h-5 sm:w-5"/>
      </span>
      <span className={cn("min-w-0 break-words font-semibold leading-tight", prominent ? "text-sm sm:text-base" : "text-sm sm:text-base")}>
        {label}
      </span>
    </div>
    <Money value={value} wrap className={cn(
      "mt-auto block max-w-full whitespace-normal break-words pt-3 font-extrabold leading-none tabular-nums [&>span:last-child]:inline-block",
      prominent
        ? "text-[clamp(2.6rem,18cqw,3.15rem)] text-primary-foreground"
        : cn("text-[clamp(1.75rem,20cqw,2.25rem)]", valueTone),
    )}/>
  </article>;
}
