import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  const accent = tone === "success"
    ? "border-t-success text-success"
    : tone === "warning"
      ? "border-t-warning text-warning"
      : tone === "destructive"
        ? "border-t-destructive text-destructive"
        : "border-t-primary text-primary";

  return <article className={cn(
    "relative flex min-h-36 min-w-0 flex-col overflow-hidden rounded-md border border-border border-t-2 bg-card px-3 py-4 shadow-sm sm:min-h-40 sm:px-5 sm:py-5",
    prominent && "col-span-2 min-h-40 border-primary/30 border-t-primary bg-primary/5 px-4 py-4 sm:min-h-44 sm:px-6 sm:py-5",
    accent,
  )}>
    <div className="flex min-h-9 items-center gap-2 text-[0.84rem] font-semibold leading-tight text-muted-foreground sm:text-[1.05rem]">
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 sm:h-9 sm:w-9", accent.split(" ").at(-1))}>
        <Icon className="h-4 w-4 sm:h-[1.125rem] sm:w-[1.125rem]"/>
      </span>
      <span className="min-w-0 break-words">{label}</span>
    </div>
    <Money value={value} wrap className={cn(
      "mt-auto block max-w-full whitespace-normal break-words pt-3 font-extrabold leading-tight [&>span:last-child]:inline-block",
      prominent ? "text-[3.15rem]" : "text-[2.25rem]",
      tone === "success" && "text-success",
      tone === "warning" && "text-warning",
      tone === "destructive" && "text-destructive",
    )}/>
  </article>;
}
