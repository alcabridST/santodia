const ADMIN_PIN_ACTIONS = new Set([
  "updateOrderStatus",
  "deleteOrder",
  "updateMenu",
  "saveOrderSchedule"
]);

export function createSheetsMirror({
  db,
  getAppsScriptUrl,
  getAppsScriptPin,
  envDefaultEnabled = true,
  fetchImpl = globalThis.fetch,
  timeoutMs = 5000
}) {
  const mirrorDocRef = () => db.collection("settings").doc("sheetsMirror");

  async function writeLog({ action, entityId = "", details = "" }) {
    try {
      await db.collection("logs").add({
        timestamp: new Date().toISOString(),
        actor: "Espelho Sheets",
        action,
        entity: "Planilha",
        entityId: String(entityId || "").slice(0, 80),
        details: String(details || "").slice(0, 1000)
      });
    } catch (_) {
      // Logging errors must never break the mirror worker or request flow.
    }
  }

  async function getMirrorState() {
    const url = (getAppsScriptUrl?.() || "").trim();
    const configured = Boolean(url);
    let stored = {};
    try {
      const snap = await mirrorDocRef().get();
      if (snap.exists) stored = snap.data() || {};
    } catch (_) {}

    const enabled = typeof stored.enabled === "boolean" ? stored.enabled : Boolean(envDefaultEnabled);
    return {
      configured,
      envDefaultEnabled: Boolean(envDefaultEnabled),
      enabled,
      lastSyncAt: stored.lastSyncAt || null,
      lastSyncOk: typeof stored.lastSyncOk === "boolean" ? stored.lastSyncOk : null,
      lastSyncAction: stored.lastSyncAction || null,
      lastSyncError: stored.lastSyncError || null,
      lastSyncDurationMs: typeof stored.lastSyncDurationMs === "number" ? stored.lastSyncDurationMs : null
    };
  }

  async function setMirrorEnabled(enabled, actorEmail = "Admin") {
    const value = Boolean(enabled);
    const updatedAt = new Date().toISOString();
    await mirrorDocRef().set({ enabled: value, updatedAt, updatedBy: String(actorEmail || "Admin").slice(0, 120) }, { merge: true });
    await db.collection("logs").add({
      timestamp: updatedAt,
      actor: String(actorEmail || "Admin").slice(0, 120),
      action: "SHEETS_MIRROR_CONFIG",
      entity: "Planilha",
      entityId: "sheetsMirror",
      details: `Espelho paralelo ${value ? "ativado" : "pausado"} pelo administrador.`
    });
    return getMirrorState();
  }

  async function recordSyncResult({ action, entityId, ok, durationMs, error = null }) {
    const lastSyncAt = new Date().toISOString();
    try {
      await mirrorDocRef().set({
        lastSyncAt,
        lastSyncOk: Boolean(ok),
        lastSyncAction: String(action || "").slice(0, 80),
        lastSyncError: ok ? null : String(error || "Falha desconhecida").slice(0, 500),
        lastSyncDurationMs: Math.max(0, Math.round(durationMs || 0))
      }, { merge: true });
    } catch (_) {}

    await writeLog({
      action: ok ? "SHEETS_MIRROR_OK" : "SHEETS_MIRROR_ERRO",
      entityId: entityId || action,
      details: ok
        ? `Ação "${action}" espelhada na planilha em ${Math.round(durationMs || 0)}ms.`
        : `Falha ao espelhar "${action}" (${Math.round(durationMs || 0)}ms): ${String(error || "Erro desconhecido").slice(0, 400)}`
    });
  }

  async function performMirrorSync({ action, entityId, payload }) {
    const url = (getAppsScriptUrl?.() || "").trim();
    if (!url) return;

    const state = await getMirrorState();
    if (!state.enabled) return;

    const startMs = Date.now();
    try {
      const bodyObj = { ...(payload && typeof payload === "object" ? payload : {}), action };
      if (ADMIN_PIN_ACTIONS.has(action)) {
        const pin = (getAppsScriptPin?.() || "").trim();
        if (!pin) {
          await recordSyncResult({
            action,
            entityId,
            ok: false,
            durationMs: Date.now() - startMs,
            error: "APPS_SCRIPT_PIN não configurado no servidor."
          });
          return;
        }
        bodyObj.pin = pin;
      }

      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(bodyObj)
      });

      const durationMs = Date.now() - startMs;
      const text = await res.text();
      if (!res.ok) {
        await recordSyncResult({
          action,
          entityId,
          ok: false,
          durationMs,
          error: `HTTP ${res.status} ao chamar Apps Script.`
        });
        return;
      }

      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (_) {
        await recordSyncResult({
          action,
          entityId,
          ok: false,
          durationMs,
          error: "Resposta não-JSON recebida do Apps Script."
        });
        return;
      }

      if (parsed && parsed.ok === false) {
        await recordSyncResult({
          action,
          entityId,
          ok: false,
          durationMs,
          error: String(parsed.error || "Apps Script retornou ok:false.")
        });
        return;
      }

      await recordSyncResult({ action, entityId, ok: true, durationMs });
    } catch (err) {
      const durationMs = Date.now() - startMs;
      const isTimeout = err && (err.name === "TimeoutError" || err.name === "AbortError");
      const msg = isTimeout
        ? `Timeout após ${timeoutMs}ms aguardando resposta da planilha.`
        : String(err?.message || err || "Erro de rede.");
      await recordSyncResult({ action, entityId, ok: false, durationMs, error: msg });
    }
  }

  function enqueueMirror({ action, entityId, payload }) {
    // Asynchronous, fire-and-forget: never blocks or fails the caller's request.
    void performMirrorSync({ action, entityId, payload }).catch(() => {});
  }

  async function testConnection(actorEmail = "Admin") {
    const url = (getAppsScriptUrl?.() || "").trim();
    if (!url) {
      return { ok: false, status: 0, durationMs: 0, error: "APPS_SCRIPT_URL não configurada no servidor." };
    }
    const startMs = Date.now();
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetchImpl(`${url}${sep}action=getMenuOverrides`, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      const durationMs = Date.now() - startMs;
      const text = await res.text();
      if (!res.ok) {
        const error = `HTTP ${res.status} ao testar planilha.`;
        await recordSyncResult({ action: "testConnection", entityId: actorEmail, ok: false, durationMs, error });
        return { ok: false, status: res.status, durationMs, error };
      }
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (_) {
        const error = "Resposta inválida (não-JSON) do Apps Script.";
        await recordSyncResult({ action: "testConnection", entityId: actorEmail, ok: false, durationMs, error });
        return { ok: false, status: res.status, durationMs, error };
      }
      if (!parsed || parsed.ok !== true) {
        const error = String(parsed?.error || "Apps Script não retornou ok:true.");
        await recordSyncResult({ action: "testConnection", entityId: actorEmail, ok: false, durationMs, error });
        return { ok: false, status: res.status, durationMs, error };
      }
      await recordSyncResult({ action: "testConnection", entityId: actorEmail, ok: true, durationMs });
      return { ok: true, status: res.status, durationMs, error: null };
    } catch (err) {
      const durationMs = Date.now() - startMs;
      const isTimeout = err && (err.name === "TimeoutError" || err.name === "AbortError");
      const error = isTimeout
        ? `Timeout após ${timeoutMs}ms ao testar planilha.`
        : String(err?.message || err || "Erro de rede.");
      await recordSyncResult({ action: "testConnection", entityId: actorEmail, ok: false, durationMs, error });
      return { ok: false, status: 0, durationMs, error };
    }
  }

  return {
    getMirrorState,
    setMirrorEnabled,
    testConnection,
    enqueueMirror,
    // Exposed for deterministic awaiting in unit tests
    performMirrorSync
  };
}
