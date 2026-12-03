import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  return <article className={cn("min-h-44 min-w-0 rounded-lg border bg-card px-3 py-6 sm:px-6 sm:py-8", prominent && "col-span-2 min-h-52 border-primary/30 bg-primary/5")}>
    <div className="flex min-h-11 items-start gap-2 text-[0.84rem] font-semibold leading-snug text-muted-foreground sm:text-[1.05rem]"><Icon className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"/><span className="min-w-0 break-words">{label}</span></div>
    <Money value={value} wrap className={cn("mt-4 block max-w-full whitespace-normal break-words font-bold leading-tight [&>span:last-child]:inline-block", prominent ? "text-[3.5rem]" : "text-[2.5rem]", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive")}/>
  </article>;
}
