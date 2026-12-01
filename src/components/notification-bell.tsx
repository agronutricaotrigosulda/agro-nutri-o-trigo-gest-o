import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell, BellRing, Send, AlertCircle, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-roles";
import { tarefaUrgente } from "@/lib/rules";
import { enablePush, listenPush } from "@/lib/push";
import { registerPush, sendPushTest } from "@/lib/push.functions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

type Notice = { id: string; title: string; detail: string; to: "/tarefas" | "/pedidos" | "/rh" | "/colaborador" | "/financas" };
export function NotificationBell() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const register = useServerFn(registerPush);
  const send = useServerFn(sendPushTest);
  const [open, setOpen] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const [incoming, setIncoming] = useState<Notice[]>([]);
  const { data: notices = [], isError } = useQuery({
    queryKey: ["header-notices", me?.user.id], enabled: !!me, refetchInterval: 60000,
    queryFn: async () => {
      if (!me) return [];
      const items: Notice[] = [];
      const [tasks, approvals] = await Promise.all([
        supabase.from("tasks").select("id,title,due_date,done").eq("done", false),
        supabase.from("approvals").select("id,title,status").eq("status", "pendente"),
      ]);
      if (tasks.error) throw tasks.error;
      if (approvals.error) throw approvals.error;
      tasks.data.filter(t => tarefaUrgente(t.due_date, t.done)).forEach(t => items.push({ id: t.id, title: t.title, detail: `Prazo · ${t.due_date}`, to: "/tarefas" }));
      approvals.data.forEach(a => items.push({ id: a.id, title: a.title, detail: "Aprovação pendente", to: "/pedidos" }));
      if (me.canHR) {
        const docs = await supabase.from("employees").select("id,full_name,doc_expires").not("doc_expires", "is", null);
        if (docs.error) throw docs.error;
        (docs.data ?? []).filter(e => e.doc_expires && new Date(e.doc_expires).getTime() - Date.now() <= 10 * 86400000).forEach(e => items.push({ id: `doc-${e.id}`, title: e.full_name, detail: `Validade do documento · ${e.doc_expires}`, to: "/rh" }));
      }
      const requests = await supabase.from("employee_requests").select("id,kind").eq("status", "pendente");
      if (requests.error) throw requests.error;
      (requests.data ?? []).forEach(r => items.push({ id: r.id, title: `Pedido de ${r.kind}`, detail: "Aguarda decisão", to: "/pedidos" }));
      return items;
    },
  });
  useEffect(() => {
    setDeviceId(localStorage.getItem("agro:push-device"));
    let cleanup: (() => void) | undefined;
    let disposed = false;
    void listenPush((title, body) => {
      const notice: Notice = { id: crypto.randomUUID(), title, detail: body, to: "/pedidos" };
      setIncoming(current => [notice, ...current].slice(0, 10));
      toast(title, { description: body });
      void qc.invalidateQueries({ queryKey: ["header-notices"] });
    }).then(fn => { if (disposed) fn(); else cleanup = fn; }).catch(() => {});
    return () => { disposed = true; cleanup?.(); };
  }, [qc]);
  async function activate() {
    setBusy(true);
    try {
      const result = await enablePush();
      if (result.status === "registered") {
        const device = await register({ data: { token: result.token } });
        localStorage.setItem("agro:push-device", device.id); setDeviceId(device.id);
        setHint("Notificações ativas neste navegador.");
      } else setHint({
        "open-in-new-tab": "Abra a aplicação numa nova aba ou utilize a aplicação publicada para permitir notificações.",
        "denied": "Permita notificações nas definições deste site no navegador.",
        "not-configured": "Atualize a ligação Firebase e selecione Include web push.",
        "unsupported": "Este navegador não suporta notificações push.",
      }[result.status]);
    } catch (error) { setHint(error instanceof Error ? error.message : "Não foi possível ativar notificações."); }
    finally { setBusy(false); }
  }
  const all = [...incoming, ...notices];
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>
    <Button variant="ghost" size="icon" className="relative shrink-0" aria-label={`Notificações: ${all.length} pendências`} title="Notificações">
      <Bell className="h-5 w-5"/>{all.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">{all.length > 99 ? "99+" : all.length}</span>}
    </Button>
  </PopoverTrigger><PopoverContent align="start" className="w-96 max-w-[calc(100vw-2rem)] p-0">
    <div className="flex items-center justify-between border-b p-4"><h2 className="text-base font-semibold">Notificações</h2><span className="text-xs text-muted-foreground">{all.length} pendências</span></div>
    <div className="max-h-80 overflow-y-auto p-2">
      {isError && <p className="p-3 text-sm text-destructive">Não foi possível carregar os avisos.</p>}
      {!all.length && !isError && <p className="p-4 text-sm text-muted-foreground">Sem pendências neste momento.</p>}
      {all.map(item => <Link key={item.id} to={item.to} onClick={() => setOpen(false)} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-md p-3 hover:bg-accent">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning"/><div className="min-w-0"><p className="break-words text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.detail}</p></div><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground"/>
      </Link>)}
    </div>
    <div className="space-y-2 border-t p-3">
      <Button variant="outline" size="sm" className="w-full" onClick={activate} disabled={busy}><BellRing/>{deviceId ? "Verificar notificações push" : "Ativar notificações push"}</Button>
      {deviceId && <Button variant="ghost" size="sm" className="w-full" disabled={busy} onClick={async () => { setBusy(true); try { await send({ data: { id: deviceId } }); toast.success("Notificação enviada a este navegador."); } catch (e) { toast.error(e instanceof Error ? e.message : "Envio falhou."); } finally { setBusy(false); } }}><Send/>Enviar teste para mim</Button>}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {hint.startsWith("Abra") && <Button variant="link" size="sm" asChild><a href="/painel" target="_blank" rel="noopener noreferrer">Abrir numa nova aba <ArrowUpRight/></a></Button>}
    </div>
  </PopoverContent></Popover>;
}