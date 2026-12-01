import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const registerPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().min(20).max(4096) }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The target is always the verified caller, never a supplied user ID.
    const { data: row, error } = await supabaseAdmin.from("push_devices").upsert({ user_id: context.userId, token: data.token }, { onConflict: "token" }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const unregisterPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("push_devices").delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
  });

export const sendPushTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: device, error } = await supabaseAdmin.from("push_devices").select("token").eq("id", data.id).eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!device) throw new Error("Ative as notificações neste navegador primeiro.");
    const apiKey = process.env['LOVABLE_API_KEY'];
    const connectionKey = process.env['FIREBASE_MESSAGING_API_KEY'];
    if (!apiKey || !connectionKey) throw new Error("A ligação de notificações não está configurada.");
    const response = await fetch("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { token: device.token, notification: { title: "Agro-Nutrição Trigo", body: "Notificações ativas. Consulte as suas pendências no sininho." }, webpush: { fcm_options: { link: "https://gestoragronutricaotrigo.lovable.app/painel" }, notification: { icon: "/icon-v2-192.png" } } } }),
    });
    if (!response.ok) {
      const body = await response.text();
      if ((response.status === 404 && body.includes("UNREGISTERED")) || (response.status === 400 && body.includes("INVALID_ARGUMENT"))) await supabaseAdmin.from("push_devices").delete().eq("id", data.id).eq("user_id", context.userId);
      console.error(`FCM send failed [${response.status}]: ${body}`);
      throw new Error(`Envio falhou [${response.status}]: ${body}`);
    }
    return { sent: true };
  });