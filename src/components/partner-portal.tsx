import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Money } from "@/lib/format";
import { bonusProjeto } from "@/lib/rules";

type Sh = { id: string; name: string; capital_pct: number; invested: number; founder: boolean; user_id: string | null; created_at: string };

export function PartnerPortal({ shs, userId }: { shs: Sh[]; userId?: string | undefined }) {
  const mine = shs.find((s) => s.user_id === userId);
  const { data } = useQuery({
    queryKey: ["partner-portal", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [p, q] = await Promise.all([
        supabase.from("projects").select("id,name,revenue,expenses,uses_company_resources,submitted_at,submitted_by").eq("submitted_by", userId!),
        supabase.from("quota_operations").select("*").order("created_at", { ascending: false }),
      ]);
      return { projects: p.data ?? [], ops: q.data ?? [] };
    },
  });
  const today = new Date().toISOString().slice(0, 10);
  const bonus = (data?.projects ?? []).reduce((s, p) => s + bonusProjeto(p.revenue - p.expenses, p.uses_company_resources, p.submitted_at, today), 0);
  const name = (id: string | null) => (id ? shs.find((s) => s.id === id)?.name ?? "—" : "Aumento de capital");
  return (
    <section className="mb-6 rounded-lg border bg-card p-4">
      <h2 className="mb-3 text-xl">O meu portal de sócio</h2>
      {mine ? (
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><dt className="text-xs text-muted-foreground">Quota</dt><dd className="text-xl font-semibold">{Number(mine.capital_pct).toFixed(3)}%</dd></div>
          <div><dt className="text-xs text-muted-foreground">Valor investido</dt><dd><Money value={mine.invested} className="text-xl font-semibold" /></dd></div>
          <div><dt className="text-xs text-muted-foreground">Bónus de projectos (ano em curso)</dt><dd><Money value={bonus} className="text-xl font-semibold text-success" /></dd></div>
          <div><dt className="text-xs text-muted-foreground">Estatuto</dt><dd className="text-sm">{mine.founder ? "Sócio fundador · direito de veto" : "Sócio"} · desde {new Date(mine.created_at).toLocaleDateString("pt-MZ")}</dd></div>
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">A sua conta ainda não está associada a um sócio registado.</p>
      )}
      <h3 className="mb-2 mt-5">Histórico de quotas</h3>
      <div className="space-y-1 text-sm">
        {(data?.ops ?? []).map((o) => (
          <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b py-1">
            <span className="min-w-0 break-words">{new Date(o.created_at).toLocaleDateString("pt-MZ")} · {name(o.buyer_id)} ← {name(o.seller_id)} · {Number(o.quota_pct).toFixed(3)}%</span>
            <Money value={o.amount} />
          </div>
        ))}
        {!data?.ops.length && <p className="text-muted-foreground">Sem operações registadas.</p>}
      </div>
    </section>
  );
}
