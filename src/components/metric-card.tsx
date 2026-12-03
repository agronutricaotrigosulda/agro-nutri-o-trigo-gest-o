import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  return <article className={cn("min-w-0 overflow-hidden rounded-lg border bg-card p-2.5 sm:p-5", prominent && "col-span-2 border-primary/30 bg-primary/5")}>
    <div className="flex items-center gap-1.5 text-[0.7rem] leading-tight text-muted-foreground sm:gap-2 sm:text-sm"><Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"/><span className="min-w-0 break-words">{label}</span></div>
    <Money value={value} className={cn("mt-1.5 block max-w-full whitespace-normal break-words sm:mt-3 sm:whitespace-nowrap", prominent ? "text-[clamp(1.4rem,7vw,2.25rem)] font-semibold" : "text-[clamp(0.95rem,4vw,1.25rem)] font-semibold", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive")}/>
  </article>;
}
