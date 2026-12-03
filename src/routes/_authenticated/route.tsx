import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LayoutDashboard, ShoppingCart, Wallet, Landmark, Users, FolderKanban, UserCog, LogOut, ListChecks, Cloud, ClipboardCheck, Megaphone, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import emblema from "@/assets/emblema-centrado.png.asset.json";
import { useMe } from "@/lib/use-roles";
import { ACCESS_LABEL, type AccessLevel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { stopPush } from "@/lib/push";
import { unregisterPush } from "@/lib/push.functions";
import { Button } from "@/components/ui/button";
import { InstallButton } from "@/components/install-button";
import { NotificationBell } from "@/components/notification-bell";
import { InactivityGuard } from "@/components/inactivity-guard";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Shell,
});

function Shell() {
  const { data: me } = useMe();
  const path = useRouterState({ select: s => s.location.pathname });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const unregister = useServerFn(unregisterPush);
  const signingOut = useRef(false);
  const logout = useCallback(async (expired = false) => {
    if (signingOut.current) return;
    signingOut.current = true;
    await qc.cancelQueries();
    const deviceId = localStorage.getItem("agro:push-device");
    if (deviceId) {
      try { await unregister({ data: { id: deviceId } }); } catch { /* Local token is revoked too. */ }
      try { await stopPush(); } catch { localStorage.removeItem("agro:push-device"); }
    }
    if (me?.user.id) localStorage.removeItem(`agro:last-activity:${me.user.id}`);
    qc.clear();
    await supabase.auth.signOut();
    if (expired) toast("Sessão encerrada após 30 minutos sem atividade.");
    await navigate({ to: "/auth", replace: true });
  }, [qc, navigate, me?.user.id, unregister]);
  const expire = useCallback(() => logout(true), [logout]);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") {
        void qc.cancelQueries(); qc.clear();
        void navigate({ to: "/auth", replace: true });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [qc, navigate]);
  const nav = [
    { to: "/painel", label: "Painel", icon: LayoutDashboard, show: true, paths: ["/painel"] },
    { to: "/governacao", label: "Sócios", icon: Landmark, show: me?.isSocio, paths: ["/governacao"] },
    { to: "/rh", label: "RH", icon: Users, show: me?.canHR, paths: ["/rh"] },
    { to: "/financas", label: "Finanças", icon: Wallet, show: me?.canFinance, paths: ["/financas", "/dividas"] },
    { to: me?.canSell ? "/vendas" : me?.isDirecao ? "/produtos" : "/marketing", label: "Comercial e Marketing", icon: ShoppingCart, show: me?.canSell || me?.isDirecao || me?.canMarketing, paths: ["/vendas", "/produtos", "/marketing"] },
    { to: "/projetos", label: "Projectos", icon: FolderKanban, show: me?.access?.status === "ativo", paths: ["/projetos"] },
    { to: "/tarefas", label: "Tarefas", icon: ListChecks, show: me?.access?.status === "ativo", paths: ["/tarefas"] },
    { to: "/pedidos", label: "Pedidos", icon: ClipboardCheck, show: true, paths: ["/pedidos"] },
    { to: "/colaborador", label: "Colaborador", icon: Users, show: true, paths: ["/colaborador"] },
    { to: "/utilizadores", label: "Utilizadores", icon: UserCog, show: me?.canManageUsers, paths: ["/utilizadores"] },
    { to: "/workspace", label: "Workspace", icon: Cloud, show: me?.isSocio, paths: ["/workspace"] },
  ] as const;
  const groupLinks = [
    { to: "/financas", label: "Visão financeira", show: me?.canFinance, group: "finance", icon: Wallet },
    { to: "/dividas", label: "Dívidas", show: me?.canFinance, group: "finance", icon: Wallet },
    { to: "/vendas", label: "Vendas", show: me?.canSell, group: "commercial", icon: ShoppingCart },
    { to: "/produtos", label: "Preços e Produtos", show: me?.isDirecao, group: "commercial", icon: ShoppingCart },
    { to: "/marketing", label: "Marketing Digital", show: me?.canMarketing, group: "commercial", icon: Megaphone },
  ] as const;
  const currentGroup = ["/financas", "/dividas"].includes(path) ? "finance" : ["/vendas", "/produtos", "/marketing"].includes(path) ? "commercial" : null;
  const name = String(me?.user.user_metadata?.['full_name'] || me?.user.email?.split("@")[0] || "Utilizador");
  const profile = me?.access ? ACCESS_LABEL[me.access.access_level as AccessLevel] : "Sem perfil atribuído";
  const position = me?.access?.position || profile;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => { tabs.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" }); }, [path]);
  return <div className="min-h-screen bg-background">
    <div className="sticky top-0 z-30 bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto grid h-20 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <NotificationBell/>
            <Link to="/painel" className="flex min-w-0 items-center gap-2 sm:gap-3">
              <img src={emblema.url} alt="" className="h-11 w-11 shrink-0 object-contain sm:h-12 sm:w-12"/>
              <div className="min-w-0"><p className="text-xl font-bold leading-tight tracking-tight text-primary sm:text-3xl">Agro-Nutrição Trigo</p><p className="hidden text-xs text-muted-foreground sm:block">Gestão da Empresa</p></div>
            </Link>
          </div>
          <Popover><PopoverTrigger asChild>
            <Button variant="ghost" className="h-auto max-w-64 gap-2 px-1 py-2" aria-label="Conta do utilizador" title={`${name} · ${position}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{initials}</span>
              <span className="hidden min-w-0 text-left md:block"><span className="block truncate text-sm font-semibold">{name}</span><span className="block truncate text-xs text-muted-foreground">{position}</span></span><ChevronDown className="hidden sm:block"/>
            </Button>
          </PopoverTrigger><PopoverContent align="end" className="space-y-3">
            <div className="min-w-0"><p className="break-words text-sm font-semibold">{name}</p><p className="text-xs text-muted-foreground">{position}</p><p className="text-xs text-muted-foreground">{profile}</p><p className="mt-1 break-all text-xs text-muted-foreground">{me?.user.email}</p></div>
            <InstallButton/><Button variant="outline" size="sm" className="w-full" onClick={() => void logout()}><LogOut/>Sair</Button>
          </PopoverContent></Popover>
        </div>
      </header>
      <nav ref={tabs} aria-label="Áreas da aplicação" className="overflow-x-auto border-b bg-card">
        <div className="mx-auto flex w-max min-w-full max-w-7xl items-center px-3 sm:px-6">
          {me && nav.filter(item => item.show).map(item => {
            const active = (item.paths as readonly string[]).includes(path);
            return <Button key={item.to} variant="ghost" asChild className={cn("h-12 shrink-0 rounded-none border-b-2 border-transparent px-4 text-sm text-muted-foreground", active && "border-primary bg-primary/5 text-primary")}><Link to={item.to} aria-current={active ? "page" : undefined}><item.icon/>{item.label}</Link></Button>;
          })}
        </div>
      </nav>
    </div>
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:hidden"><div className="min-w-0"><p className="truncate text-sm font-semibold">{name}</p><p className="break-words text-xs text-muted-foreground">{position}</p></div></div>
      {currentGroup && <nav aria-label="Secções da área" className="mb-6 flex gap-2 overflow-x-auto border-b pb-3">{groupLinks.filter(item => item.group === currentGroup && item.show).map(item => <Button key={item.to} variant={path === item.to ? "secondary" : "ghost"} size="sm" asChild><Link to={item.to} aria-current={path === item.to ? "page" : undefined}><item.icon/>{item.label}</Link></Button>)}</nav>}
      <Outlet/>
    </main>
    {me && <InactivityGuard userId={me.user.id} onExpire={expire}/>}
  </div>;
}
