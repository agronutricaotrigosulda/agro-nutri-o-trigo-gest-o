import { useEffect, useRef, useState } from "react";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { inactivityState } from "@/lib/session-policy";

export function InactivityGuard({ userId, onExpire }: { userId: string; onExpire: () => Promise<void> }) {
  const last = useRef(0);
  const expiring = useRef(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const key = `agro:last-activity:${userId}`;
    const stored = Number(localStorage.getItem(key));
    last.current = stored > 0 ? stored : Date.now();
    expiring.current = false;
    const check = () => {
      const state = inactivityState(last.current, Date.now());
      if (state.expired && !expiring.current) {
        expiring.current = true;
        setSeconds(null);
        void onExpire();
      } else setSeconds(state.warning ? Math.ceil(state.remaining / 1000) : null);
    };
    const active = () => {
      // An expired session cannot be revived by a late click after a sleeping tab resumes.
      if (inactivityState(last.current, Date.now()).expired) return check();
      last.current = Date.now();
      localStorage.setItem(key, String(last.current));
      setSeconds(null);
    };
    const storage = (event: StorageEvent) => {
      if (event.key === key && event.newValue) last.current = Math.max(last.current, Number(event.newValue));
      check();
    };
    const visible = () => { if (document.visibilityState === "visible") check(); };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach(event => window.addEventListener(event, active, { passive: true }));
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", visible);
    localStorage.setItem(key, String(last.current));
    check();
    const timer = window.setInterval(check, 1000);
    return () => {
      window.clearInterval(timer);
      events.forEach(event => window.removeEventListener(event, active));
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [userId, onExpire]);
  return <AlertDialog open={seconds !== null}><AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
    <AlertDialogTitle>A sessão vai terminar</AlertDialogTitle>
    <AlertDialogDescription>Sem atividade, a sessão será encerrada dentro de {seconds} segundos. Guarde as alterações pendentes.</AlertDialogDescription>
    <AlertDialogFooter><Button onClick={() => { last.current = Date.now(); localStorage.setItem(`agro:last-activity:${userId}`, String(last.current)); setSeconds(null); }}>Continuar sessão</Button></AlertDialogFooter>
  </AlertDialogContent></AlertDialog>;
}