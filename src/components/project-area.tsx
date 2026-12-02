import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Trash2, Pencil, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Money } from "@/lib/format";
import { PageTitle } from "@/components/page";
import { useMe } from "@/lib/use-roles";
import { tarefaUrgente, bonusProjeto } from "@/lib/rules";
import { cn } from "@/lib/utils";

export function ProjectArea({ view }: { view: "projects" | "tasks" }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["proj"],
    queryFn: async () => {
      const [p, t] = await Promise.all([supabase.from("projects").select("*").order("name"), supabase.from("tasks").select("*").order("due_date")]);
      return { p: p.data ?? [], t: t.data ?? [] };
    },
  });
  const emptyP={ name: "", revenue: "", expenses: "",investment:"",objective:"",description:"",budget:"",start_date:"",end_date:"",uses:false };
  const [np, setNp] = useState(emptyP);
  const [nt, setNt] = useState({ title: "", due_date: "", project_id: "", assignee: "",scope:"geral",area:"",assigned_user_id:"",priority:"media" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["proj"] });
  const gestao = me?.isGestao||me?.canMarketing;

  return (
    <>
      <PageTitle title={view === "projects" ? "Projectos" : "Tarefas"} />
      {view === "projects" && gestao && (
        <section className="mb-5">
          <h2 className="mb-4 text-lg">Balanço financeiro dos projectos</h2>
          <div className="space-y-4">
            {(data?.p ?? []).map((p) => {
              const bal = Number(p.revenue) - Number(p.expenses);
              const net = bal - Number(p.investment);
              const bonus = p.submitted_by ? bonusProjeto(net, p.uses_company_resources, p.submitted_at, new Date().toISOString().slice(0,10)) : 0;
              return (
                <article key={p.id} className={cn("rounded-lg border bg-card p-4", !p.active && "opacity-60")}>
                  <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><h3 className="min-w-0 break-words">{p.name} {!p.active&&<span className="text-xs text-muted-foreground">(inativo)</span>}</h3><Button size="sm" variant="outline" onClick={async()=>{const {error}=await supabase.from("projects").update({active:!p.active}).eq("id",p.id);if(error)return toast.error(error.message);refresh();}}>{p.active?"Desativar":"Ativar"}</Button></div>
                  <p className="mb-3 text-xs text-muted-foreground">{p.objective&&<>{p.objective} · </>}{p.start_date??"—"} → {p.end_date??"—"} · orçamento <Money value={p.budget}/>{p.description&&<span className="block">{p.description}</span>}</p>
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {[["Investimento", p.investment], ["Receitas", p.revenue], ["Despesas", p.expenses], ["Lucro bruto", bal], ["Lucro líquido", net], ["Bónus do submissor", bonus]].map(([label, value]) => <div key={String(label)} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd><Money value={Number(value)} className={cn("block whitespace-normal break-all text-xl font-semibold", String(label).startsWith("Lucro") && (Number(value) < 0 ? "text-destructive" : "text-success"))}/></dd></div>)}
                  </dl>
                </article>
              );
            })}
            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Input placeholder="Projeto" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} className="max-w-[200px]" />
              <Input placeholder="Receitas" type="number" value={np.revenue} onChange={(e) => setNp({ ...np, revenue: e.target.value })} className="max-w-[140px]" />
              <Input placeholder="Despesas" type="number" value={np.expenses} onChange={(e) => setNp({ ...np, expenses: e.target.value })} className="max-w-[140px]" />
              <Input placeholder="Investimento" type="number" value={np.investment} onChange={e=>setNp({...np,investment:e.target.value})} className="max-w-[140px]"/>
              <Input placeholder="Objeto" value={np.objective} onChange={e=>setNp({...np,objective:e.target.value})} className="max-w-[200px]"/>
              <Input placeholder="Descrição" value={np.description} onChange={e=>setNp({...np,description:e.target.value})} className="max-w-xs"/>
              <Input placeholder="Orçamento alocado" type="number" value={np.budget} onChange={e=>setNp({...np,budget:e.target.value})} className="max-w-[160px]"/>
              <Input aria-label="Início" type="date" value={np.start_date} onChange={e=>setNp({...np,start_date:e.target.value})} className="max-w-[160px]"/>
              <Input aria-label="Fim" type="date" value={np.end_date} onChange={e=>setNp({...np,end_date:e.target.value})} className="max-w-[160px]"/>
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={np.uses} onCheckedChange={v=>setNp({...np,uses:v===true})}/>Usa recursos da empresa (bónus 8% em vez de 10%)</label>
              <Button onClick={async () => { if (!np.name) return; const { error } = await supabase.from("projects").insert({ name: np.name, revenue: Number(np.revenue), expenses: Number(np.expenses),investment:Number(np.investment),area:me?.access?.area??null,objective:np.objective||null,description:np.description||null,budget:Number(np.budget),start_date:np.start_date||null,end_date:np.end_date||null,uses_company_resources:np.uses,submitted_by:me?.isGestao?me.user.id:null }); if (error) return toast.error(error.message); setNp(emptyP); refresh(); }}>Adicionar</Button>
            </div>
          </div>
        </section>
      )}
      {view === "projects" && !gestao && <p className="text-sm text-muted-foreground">Consulte as tarefas atribuídas na área Tarefas.</p>}
      {view === "tasks" && <section>
        <div className="space-y-2">
          {gestao && (
            <div className="flex flex-wrap gap-2 pb-2">
              <Input placeholder="Tarefa" value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} className="max-w-xs" />
              <Input type="date" value={nt.due_date} onChange={(e) => setNt({ ...nt, due_date: e.target.value })} className="max-w-[160px]" />
              <Input placeholder="Responsável" value={nt.assignee} onChange={(e) => setNt({ ...nt, assignee: e.target.value })} className="max-w-[160px]" />
              <select aria-label="Âmbito da tarefa" className="rounded-md border bg-background px-2 text-sm" value={nt.scope} onChange={e=>setNt({...nt,scope:e.target.value})}><option value="geral">Geral</option><option value="area">Por área</option><option value="funcionario">Por funcionário</option></select>
              {nt.scope==="area"&&<Input placeholder="Área da tarefa" value={nt.area} onChange={e=>setNt({...nt,area:e.target.value})} className="max-w-40"/>}
              {nt.scope==="funcionario"&&<Assignee value={nt.assigned_user_id} onChange={v=>setNt({...nt,assigned_user_id:v})}/>}
              <select aria-label="Prioridade" className="rounded-md border bg-background px-2 text-sm" value={nt.priority} onChange={e=>setNt({...nt,priority:e.target.value})}><option value="alta">Prioridade alta</option><option value="media">Prioridade média</option><option value="baixa">Prioridade baixa</option></select>
              <select className="rounded-md border bg-background px-2 text-sm" value={nt.project_id} onChange={(e) => setNt({ ...nt, project_id: e.target.value })}>
                <option value="">Sem projeto</option>{(data?.p ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Button onClick={async () => { if (!nt.title) return; const {error}=await supabase.from("tasks").insert({ ...nt, project_id: nt.project_id || null, due_date: nt.due_date || null,assigned_user_id:nt.assigned_user_id||null,area:nt.area||me?.access?.area||null });if(error)return toast.error(error.message);setNt({ title: "", due_date: "", project_id: "", assignee: "",scope:"geral",area:"",assigned_user_id:"",priority:"media" }); refresh(); }}>Adicionar</Button>
            </div>
          )}
          {(data?.t ?? []).map((t) => {
            const urg = tarefaUrgente(t.due_date, t.done);
            return (
              <div key={t.id} className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md border px-3 py-3 text-sm sm:flex", urg && "border-destructive bg-destructive/10", t.done && "opacity-60")}>
                <Checkbox checked={t.done} disabled={!gestao&&t.assigned_user_id!==me?.user.id} onCheckedChange={async (v) => {const {error}=await supabase.rpc("complete_task",{_id:t.id,_done:v===true});if(error)return toast.error(error.message);refresh(); }} />
                <span className={cn("min-w-0 flex-1", t.done && "line-through")}>{t.title}{t.assignee && <span className="text-muted-foreground"> · {t.assignee}</span>}<span className={cn("ml-2 rounded px-1.5 text-xs", t.priority==="alta"?"bg-destructive/15 text-destructive":t.priority==="baixa"?"bg-muted text-muted-foreground":"bg-warning/20")}>{t.priority==="alta"?"Alta":t.priority==="baixa"?"Baixa":"Média"}</span><span className="block text-[0.5em] text-muted-foreground">Criada {new Date(t.created_at).toLocaleDateString("pt-MZ")}</span></span>
                {urg && <AlertTriangle className="h-4 w-4 text-destructive" />}
                <span className={cn(urg && "font-semibold text-destructive")}>{t.due_date ?? "—"}</span>
                {gestao&&<TaskActions task={t} refresh={refresh}/>}
              </div>
            );
          })}
          {!data?.t.length && <p className="py-6 text-sm text-muted-foreground">Sem tarefas registadas.</p>}
        </div>
      </section>}
    </>
  );
}

function Assignee({value,onChange}:{value:string;onChange:(v:string)=>void}){const {data=[]}=useQuery({queryKey:["assignees"],queryFn:async()=>(await supabase.from("profiles").select("id,full_name")).data??[]});return <select aria-label="Funcionário responsável" className="rounded-md border bg-background p-2 text-sm" value={value} onChange={e=>onChange(e.target.value)}><option value="">Escolher funcionário</option>{data.map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select>}
function TaskActions({task,refresh}:{task:{id:string;title:string;due_date:string|null;priority:string};refresh:()=>void}){const [mode,setMode]=useState<"edit"|"postpone"|"delete"|null>(null);const [title,setTitle]=useState(task.title);const [date,setDate]=useState(task.due_date??"");const [priority,setPriority]=useState(task.priority);const [reason,setReason]=useState("");return <div className="flex flex-wrap gap-1"><Button size="icon" variant="ghost" title="Editar tarefa" aria-label="Editar tarefa" onClick={()=>setMode(mode==='edit'?null:'edit')}><Pencil className="h-4 w-4"/></Button><Button size="icon" variant="ghost" title="Adiar tarefa" aria-label="Adiar tarefa" onClick={()=>setMode(mode==='postpone'?null:'postpone')}><CalendarClock className="h-4 w-4"/></Button><Button size="icon" variant="ghost" title="Apagar tarefa" aria-label="Apagar tarefa" onClick={()=>setMode(mode==='delete'?null:'delete')}><Trash2 className="h-4 w-4"/></Button>{mode&&<form className="flex flex-wrap gap-1" onSubmit={async e=>{e.preventDefault();const {error}=mode==='delete'?await supabase.rpc("delete_task",{_id:task.id,_reason:reason}):mode==='edit'?await supabase.rpc("edit_task",{_id:task.id,_title:title,_due:date||null as unknown as string,_priority:priority,_reason:reason}):await supabase.from("tasks").update({due_date:date||null,postponed_reason:reason}).eq("id",task.id);if(error)return toast.error(error.message);setMode(null);setReason("");refresh();}}>{mode==='edit'&&<><Input aria-label="Título da tarefa" value={title} onChange={e=>setTitle(e.target.value)} required/><select aria-label="Prioridade da tarefa" className="rounded-md border bg-background px-2 text-sm" value={priority} onChange={e=>setPriority(e.target.value)}><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select></>}{mode!=='delete'&&<Input aria-label="Novo prazo" type="date" value={date} onChange={e=>setDate(e.target.value)} required={mode==='postpone'}/>}<Input placeholder={mode==='postpone'?"Motivo do adiamento":mode==='delete'?"Motivo da remoção":"Motivo da alteração"} value={reason} onChange={e=>setReason(e.target.value)} required/><Button size="sm" variant={mode==='delete'?'destructive':'default'}>{mode==='delete'?'Apagar':'Guardar'}</Button></form>}</div>}
