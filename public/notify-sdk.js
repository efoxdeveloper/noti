/* notify-sdk.js */

(function (window) {
  "use strict";

  const Notify = {};
  const SW_PATH = "/notify-sw.js";

  Notify.init = async function (options) {
    if (!options?.projectId || !options?.publicKey || !options?.apiBase) {
      console.error("[Notify] projectId, publicKey, apiBase required");
      return;
    }

    if (!("serviceWorker" in navigator)) return;
    if (!("PushManager" in window)) return;

    // Register SW
    const registration = await navigator.serviceWorker.register(SW_PATH);

    // Ask permission
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;

    // Subscribe
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToUint8(options.publicKey)
      });
    }

    // Send to backend
    await fetch(options.apiBase + "/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: options.projectId,
        subscription,
        userId: options.userId || null,
        tags: options.tags || []
      })
    });
  };

  function base64ToUint8(base64) {
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(b64);
    return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
  }

  window.Notify = Notify;

})(window);
