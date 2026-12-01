type PushResult = { status: "registered"; token: string } | { status: "not-configured" | "unsupported" | "open-in-new-tab" | "denied" };

function config() {
  const appId = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID'];
  return {
    apiKey: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY'],
    projectId: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID'],
    appId, messagingSenderId: appId?.split(':')[1] ?? '',
  };
}

export async function enablePush(): Promise<PushResult> {
  const c = config();
  const vapidKey = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY'];
  if (!c.apiKey || !c.projectId || !c.appId || !c.messagingSenderId || !vapidKey) return { status: "not-configured" };
  if (window.top !== window.self) return { status: "open-in-new-tab" };
  if (!("Notification" in window)) return { status: "unsupported" };
  const { getMessaging, getToken, isSupported } = await import("firebase/messaging");
  if (!(await isSupported())) return { status: "unsupported" };
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { status: "denied" };
  const { initializeApp, getApps } = await import("firebase/app");
  const app = getApps()[0] ?? initializeApp(c);
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${new URLSearchParams(c).toString()}`);
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration });
  return token ? { status: "registered", token } : { status: "denied" };
}

export async function listenPush(onReceive: (title: string, body: string) => void) {
  const c = config();
  if (!c.apiKey || !c.projectId || !c.appId || !c.messagingSenderId) return () => {};
  const { getMessaging, onMessage, isSupported } = await import("firebase/messaging");
  if (!(await isSupported())) return () => {};
  const { initializeApp, getApps } = await import("firebase/app");
  return onMessage(getMessaging(getApps()[0] ?? initializeApp(c)), payload => {
    onReceive(payload.notification?.title ?? "Agro-Nutrição Trigo", payload.notification?.body ?? "Tem novos avisos.");
  });
}

export async function stopPush() {
  if (!localStorage.getItem("agro:push-device")) return;
  try {
    const { getApps } = await import("firebase/app");
    const { getMessaging, deleteToken } = await import("firebase/messaging");
    const app = getApps()[0];
    if (app) await deleteToken(getMessaging(app));
  } finally { localStorage.removeItem("agro:push-device"); }
}