import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  return <article className={cn("min-w-0 overflow-hidden rounded-lg border bg-card px-3 py-4 sm:px-5 sm:py-6", prominent && "col-span-2 border-primary/30 bg-primary/5")}>
    <div className="flex items-center gap-2 text-[0.84rem] font-semibold leading-snug text-muted-foreground sm:text-[1.05rem]"><Icon className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"/><span className="min-w-0 break-words">{label}</span></div>
    <Money value={value} className={cn("mt-2 block max-w-full whitespace-normal break-words sm:mt-3 sm:whitespace-nowrap", prominent ? "text-[clamp(1.7rem,12vw_-_8px,2.7rem)] font-bold" : "text-[clamp(0.95rem,7vw_-_7px,1.5rem)] font-bold", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive")}/>
  </article>;
}
