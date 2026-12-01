import type { LucideIcon } from "lucide-react";
import { Money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, icon: Icon, tone, prominent = false }: {
  label: string; value: number; icon: LucideIcon; tone?: "success" | "warning" | "destructive"; prominent?: boolean;
}) {
  return <article className={cn("min-w-0 rounded-lg border bg-card p-4 sm:p-5", prominent && "border-primary/30 bg-primary/5 sm:col-span-2") }>
    <div className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="h-5 w-5 shrink-0"/><span>{label}</span></div>
    <Money value={value} className={cn("mt-3 block max-w-full", prominent ? "text-3xl font-semibold sm:text-4xl" : "text-xl font-semibold", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive")}/>
  </article>;
}