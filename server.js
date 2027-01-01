import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import {
  DEFAULT_ORDER_SCHEDULE,
  DEFAULT_RECIPES,
  VALID_STATUSES,
  isValidOrderId,
  migrateLegacyRecipes,
  normalizeLogForImport,
  normalizeLogForResponse,
  normalizeOrderForImport,
  normalizeOrderForResponse,
  sanitizeMenuItem,
  sanitizeMenuOverridesMap,
  sanitizeRecipes,
  sanitizeSchedule,
  sanitizeText,
  toAppsScriptOrderPayload,
  validateAdminManualOrder,
  validatePublicOrder
} from "./lib/catalog.js";
import { createSheetsMirror } from "./lib/sheetsMirror.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PROJECT_ID = "gen-lang-client-0465419458";
const DEFAULT_DATABASE_ID = "santodia-db";

export function loadFirebaseAppletConfig(rootDir = __dirname) {
  const cfgPath = path.join(rootDir, "firebase-applet-config.json");
  if (fs.existsSync(cfgPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      return {
        projectId: parsed.projectId || process.env.GOOGLE_CLOUD_PROJECT || DEFAULT_PROJECT_ID,
        firestoreDatabaseId: parsed.firestoreDatabaseId || process.env.FIRESTORE_DATABASE_ID || DEFAULT_DATABASE_ID,
        apiKey: parsed.apiKey || "",
        authDomain: parsed.authDomain || "",
        storageBucket: parsed.storageBucket || "",
        messagingSenderId: parsed.messagingSenderId || "",
        appId: parsed.appId || ""
      };
    } catch (_) {
      // Fallback below if config is partially written or unreadable during local tests
    }
  }
  return {
    projectId: process.env.GOOGLE_CLOUD_PROJECT || DEFAULT_PROJECT_ID,
    firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID || DEFAULT_DATABASE_ID,
    apiKey: "",
    authDomain: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  };
}

function getClientFirebaseConfig(firebaseConfig) {
  if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.appId || !firebaseConfig.authDomain) {
    return null;
  }
  return {
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId
  };
}

export function createApp({
  db,
  adminAuth,
  firebaseConfig,
  adminEmails,
  sheetsMirror,
  getAppsScriptUrl = () => "",
  getAppsScriptPin = () => "",
  fetchImpl = globalThis.fetch,
  rootDir = __dirname
}) {
  const app = express();
  app.set("trust proxy", 1);
  const normalizedAdmins = new Set(
    (adminEmails || ["alessandro.alcarde@gmail.com"])
      .map(e => String(e || "").trim().toLowerCase())
      .filter(Boolean)
  );

  app.disable("x-powered-by");

  // Security headers (omit X-Frame-Options: DENY so embedded previews work smoothly)
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  const publicJsonParser = express.json({ limit: "64kb" });
  const adminJsonParser = express.json({ limit: "256kb" });
  const backupJsonParser = express.json({ limit: "5mb" });

  // Per-IP sliding-window rate limiter for public order creation (DoS / mirror flood guard)
  const orderRateMap = new Map();
  const ORDER_RATE_WINDOW_MS = 10 * 60 * 1000;
  const ORDER_RATE_MAX = 15;
  function rateLimitPublicOrders(req, res, next) {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    if (orderRateMap.size > 2000) {
      for (const [k, hits] of orderRateMap) {
        if (!hits.length || now - hits[hits.length - 1] > ORDER_RATE_WINDOW_MS) orderRateMap.delete(k);
      }
    }
    const hits = (orderRateMap.get(ip) || []).filter(ts => now - ts < ORDER_RATE_WINDOW_MS);
    if (hits.length >= ORDER_RATE_MAX) {
      return res.status(429).json({ ok: false, error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente." });
    }
    hits.push(now);
    orderRateMap.set(ip, hits);
    return next();
  }

  // Helper readers/writers for Firestore settings & logs
  async function readSetting(docId, fallback) {
    const snap = await db.collection("settings").doc(docId).get();
    if (!snap.exists) return fallback;
    return snap.data() || fallback;
  }

  async function readOverrides() {
    const data = await readSetting("menuOverrides", { overrides: {} });
    return data && typeof data.overrides === "object" ? data.overrides : {};
  }

  async function readOrderSchedule() {
    const data = await readSetting("orderSchedule", null);
    if (!data || typeof data !== "object") return DEFAULT_ORDER_SCHEDULE;
    return data;
  }

  async function readPrecRecipes() {
    const data = await readSetting("precRecipes", null);
    if (!data || !Array.isArray(data.recipes) || !data.recipes.length) return DEFAULT_RECIPES;
    const migrated = migrateLegacyRecipes(data.recipes);
    if (migrated.changed) {
      db.collection("settings").doc("precRecipes").set({
        recipes: migrated.recipes,
        updatedAt: new Date().toISOString()
      }).catch(err => console.error("Erro ao persistir migração de receitas:", err));
    }
    return migrated.recipes;
  }

  async function readMarketing() {
    const data = await readSetting("marketing", null);
    return {
      adsSpend: data && Number.isFinite(Number(data.adsSpend)) ? Number(data.adsSpend) : 0,
      updatedAt: data?.updatedAt || null
    };
  }

  async function addAuditLog({ actor, action, entity, entityId = "", details = "" }) {
    await db.collection("logs").add({
      timestamp: new Date().toISOString(),
      actor: String(actor || "Sistema").slice(0, 120),
      action: String(action || "ACAO").slice(0, 80),
      entity: String(entity || "Sistema").slice(0, 80),
      entityId: String(entityId || "").slice(0, 80),
      details: String(details || "").slice(0, 2000)
    });
  }

  // Strict admin auth middleware: Firebase ID token + verified email + allowlist
  async function requireAdmin(req, res, next) {
    const header = String(req.headers.authorization || "");
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1]) {
      return res.status(401).json({ ok: false, error: "Token de autenticação ausente." });
    }
    try {
      const decoded = await adminAuth.verifyIdToken(match[1].trim(), true);
      const email = String(decoded?.email || "").trim().toLowerCase();
      if (decoded?.email_verified !== true || !email) {
        return res.status(403).json({ ok: false, error: "E-mail Google não verificado." });
      }
      if (!normalizedAdmins.has(email)) {
        return res.status(403).json({
          ok: false,
          error: `A conta ${email} não tem permissão para acessar o painel administrativo.`
        });
      }
      req.adminUser = {
        uid: decoded.uid,
        email,
        name: decoded.name || email
      };
      return next();
    } catch (_) {
      return res.status(401).json({ ok: false, error: "Sessão inválida ou expirada. Entre novamente com o Google." });
    }
  }

  // ---------- Public API Endpoints ----------
  const HEALTH_ALLOWED_ORIGINS = new Set([
    "https://alcabridst.github.io",
    "https://santodiaartesanal.cloud.run"
  ]);
  function applyHealthCorsHeaders(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const origin = String(req.headers.origin || "").trim().toLowerCase();
    if (HEALTH_ALLOWED_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
      res.setHeader("Vary", "Origin");
    }
  }
  app.options("/api/health", (req, res) => {
    applyHealthCorsHeaders(req, res);
    res.status(204).end();
  });
  app.get("/api/health", (req, res) => {
    applyHealthCorsHeaders(req, res);
    res.json({ ok: true, status: "healthy", timestamp: new Date().toISOString() });
  });

  app.get("/api/firebase-config", (req, res) => {
    const clientCfg = getClientFirebaseConfig(firebaseConfig);
    if (!clientCfg) {
      return res.status(503).json({
        ok: false,
        error: "Configuração do Firebase Web ainda não foi provisionada."
      });
    }
    res.setHeader("Cache-Control", "no-cache");
    res.json({ ok: true, config: clientCfg });
  });

  async function handleGetMenuOverrides(req, res) {
    try {
      const [overrides, orderSchedule] = await Promise.all([
        readOverrides(),
        readOrderSchedule()
      ]);
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, overrides, orderSchedule });
    } catch (err) {
      console.error("Erro em getMenuOverrides:", err);
      res.status(500).json({ ok: false, error: "Erro ao consultar configurações do cardápio." });
    }
  }
  app.get("/api/menu-overrides", handleGetMenuOverrides);
  app.get("/api/getMenuOverrides", handleGetMenuOverrides);

  async function handlePublicCreateOrder(req, res) {
    try {
      const rawOrder = req.body && req.body.order ? req.body.order : req.body;
      const [overrides, schedule] = await Promise.all([
        readOverrides(),
        readOrderSchedule()
      ]);
      const result = validatePublicOrder(rawOrder, overrides, schedule, new Date());
      if (!result.ok) {
        return res.status(result.status || 400).json(result);
      }

      const order = result.order;
      try {
        await db.collection("orders").doc(order.id).create(order);
      } catch (createErr) {
        if (createErr?.code === 6 || /ALREADY_EXISTS/i.test(String(createErr?.message || ""))) {
          return res.status(409).json({ ok: false, error: "Número de pedido já registrado. Tente novamente." });
        }
        throw createErr;
      }
      await addAuditLog({
        actor: "Cliente Web",
        action: "PEDIDO_CRIADO",
        entity: "Pedido",
        entityId: order.id,
        details: `${order.clientName} • ${order.deliveryType} • R$ ${order.total.toFixed(2).replace(".", ",")} • Origem: ${order.origin}`
      });

      sheetsMirror.enqueueMirror({
        action: "createOrder",
        entityId: order.id,
        payload: {
          action: "createOrder",
          order: toAppsScriptOrderPayload(order)
        }
      });

      return res.status(201).json({
        ok: true,
        id: order.id,
        order: normalizeOrderForResponse(order)
      });
    } catch (err) {
      console.error("Erro em createOrder público:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao registrar pedido." });
    }
  }
  app.post("/api/orders", rateLimitPublicOrders, publicJsonParser, handlePublicCreateOrder);
  app.post("/api/createOrder", rateLimitPublicOrders, publicJsonParser, handlePublicCreateOrder);

  // ---------- Admin API Endpoints ----------
  async function loadAllCollections() {
    const [ordersSnap, logsSnap, overrides, orderSchedule, precRecipes, marketing, mirror] = await Promise.all([
      db.collection("orders").orderBy("createdAt", "desc").limit(1000).get(),
      db.collection("logs").orderBy("timestamp", "desc").limit(500).get(),
      readOverrides(),
      readOrderSchedule(),
      readPrecRecipes(),
      readMarketing(),
      sheetsMirror.getMirrorState()
    ]);

    const orders = ordersSnap.docs.map(d => normalizeOrderForResponse({ id: d.id, ...d.data() }));
    const logs = logsSnap.docs.map(d => normalizeLogForResponse(d.data()));

    return { orders, logs, overrides, orderSchedule, precRecipes, marketing, sheetsMirror: mirror };
  }

  async function handleListAll(req, res) {
    try {
      const data = await loadAllCollections();
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, admin: req.adminUser, ...data });
    } catch (err) {
      console.error("Erro em listAll:", err);
      res.status(500).json({ ok: false, error: "Erro ao carregar dados do painel." });
    }
  }
  app.get("/api/admin/listAll", requireAdmin, handleListAll);
  app.post("/api/admin/listAll", requireAdmin, adminJsonParser, handleListAll);

  app.post("/api/admin/createOrder", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const rawOrder = req.body && req.body.order ? req.body.order : req.body;
      const result = validateAdminManualOrder(rawOrder, new Date());
      if (!result.ok) {
        return res.status(result.status || 400).json(result);
      }
      const order = result.order;
      try {
        await db.collection("orders").doc(order.id).create(order);
      } catch (createErr) {
        if (createErr?.code === 6 || /ALREADY_EXISTS/i.test(String(createErr?.message || ""))) {
          return res.status(409).json({ ok: false, error: "ID de pedido já existe. Tente novamente." });
        }
        throw createErr;
      }
      await addAuditLog({
        actor: req.adminUser.email,
        action: "PEDIDO_CRIADO",
        entity: "Pedido",
        entityId: order.id,
        details: `Manual: ${order.clientName} (R$ ${order.total.toFixed(2).replace(".", ",")})`
      });

      sheetsMirror.enqueueMirror({
        action: "createOrder",
        entityId: order.id,
        payload: {
          action: "createOrder",
          order: toAppsScriptOrderPayload(order)
        }
      });

      return res.status(201).json({
        ok: true,
        id: order.id,
        order: normalizeOrderForResponse(order)
      });
    } catch (err) {
      console.error("Erro em admin/createOrder:", err);
      return res.status(500).json({ ok: false, error: "Erro ao registrar pedido manual." });
    }
  });

  app.post("/api/admin/updateOrderStatus", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const id = sanitizeText(req.body?.id, 40);
      const status = sanitizeText(req.body?.status, 30);
      if (!isValidOrderId(id)) {
        return res.status(400).json({ ok: false, error: "ID de pedido inválido." });
      }
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ ok: false, error: "Status inválido." });
      }

      const ref = db.collection("orders").doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return res.status(404).json({ ok: false, error: "Pedido não encontrado." });
      }
      const oldStatus = snap.data()?.status || "Novo";
      await ref.update({ status, updatedAt: new Date().toISOString() });
      await addAuditLog({
        actor: req.adminUser.email,
        action: "STATUS_ALTERADO",
        entity: "Pedido",
        entityId: id,
        details: `Status: ${oldStatus} -> ${status}`
      });

      sheetsMirror.enqueueMirror({
        action: "updateOrderStatus",
        entityId: id,
        payload: { action: "updateOrderStatus", id, status }
      });

      return res.json({ ok: true, id, status });
    } catch (err) {
      console.error("Erro em admin/updateOrderStatus:", err);
      return res.status(500).json({ ok: false, error: "Erro ao atualizar status do pedido." });
    }
  });

  app.post("/api/admin/deleteOrder", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const id = sanitizeText(req.body?.id, 40);
      if (!isValidOrderId(id)) {
        return res.status(400).json({ ok: false, error: "ID de pedido inválido." });
      }
      const ref = db.collection("orders").doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return res.status(404).json({ ok: false, error: "Pedido não encontrado." });
      }
      const clientName = snap.data()?.clientName || "";
      await ref.delete();
      await addAuditLog({
        actor: req.adminUser.email,
        action: "PEDIDO_EXCLUIDO",
        entity: "Pedido",
        entityId: id,
        details: `Pedido excluído (${clientName || id}).`
      });

      sheetsMirror.enqueueMirror({
        action: "deleteOrder",
        entityId: id,
        payload: { action: "deleteOrder", id }
      });

      return res.json({ ok: true, id });
    } catch (err) {
      console.error("Erro em admin/deleteOrder:", err);
      return res.status(500).json({ ok: false, error: "Erro ao excluir pedido." });
    }
  });

  app.post("/api/admin/updateMenu", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const parsed = sanitizeMenuItem(req.body?.item);
      if (!parsed.ok) {
        return res.status(400).json({ ok: false, error: parsed.error });
      }
      const item = parsed.item;
      const current = await readOverrides();
      const updatedOverrides = { ...current, [item.id]: item };

      await db.collection("settings").doc("menuOverrides").set({
        overrides: updatedOverrides,
        updatedAt: new Date().toISOString()
      });

      await addAuditLog({
        actor: req.adminUser.email,
        action: "CARDAPIO_ALTERADO",
        entity: "Produto",
        entityId: item.id,
        details: JSON.stringify(item)
      });

      sheetsMirror.enqueueMirror({
        action: "updateMenu",
        entityId: item.id,
        payload: { action: "updateMenu", item }
      });

      return res.json({ ok: true, item, overrides: updatedOverrides });
    } catch (err) {
      console.error("Erro em admin/updateMenu:", err);
      return res.status(500).json({ ok: false, error: "Erro ao atualizar item do cardápio." });
    }
  });

  app.post("/api/admin/saveOrderSchedule", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const parsed = sanitizeSchedule(req.body?.schedule);
      if (!parsed.ok) {
        return res.status(400).json({ ok: false, error: parsed.error });
      }
      const orderSchedule = parsed.orderSchedule;
      await db.collection("settings").doc("orderSchedule").set({
        ...orderSchedule,
        updatedAt: new Date().toISOString()
      });

      await addAuditLog({
        actor: req.adminUser.email,
        action: "HORARIOS_ALTERADOS",
        entity: "Configuracao",
        entityId: "ORDER_SCHEDULE",
        details: `Ativo=${orderSchedule.enabled} | Periodos=${orderSchedule.windows.length} | Semanal=${orderSchedule.weekly.enabled}`
      });

      sheetsMirror.enqueueMirror({
        action: "saveOrderSchedule",
        entityId: "ORDER_SCHEDULE",
        payload: { action: "saveOrderSchedule", schedule: orderSchedule }
      });

      return res.json({ ok: true, orderSchedule });
    } catch (err) {
      console.error("Erro em admin/saveOrderSchedule:", err);
      return res.status(500).json({ ok: false, error: "Erro ao salvar horários de encomenda." });
    }
  });

  app.post("/api/admin/savePrecRecipes", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const parsed = sanitizeRecipes(req.body?.recipes);
      if (!parsed.ok) {
        return res.status(400).json({ ok: false, error: parsed.error });
      }
      const recipes = parsed.recipes;
      await db.collection("settings").doc("precRecipes").set({
        recipes,
        updatedAt: new Date().toISOString()
      });
      await addAuditLog({
        actor: req.adminUser.email,
        action: "PRECIFICACAO_SALVA",
        entity: "Precificacao",
        entityId: "precRecipes",
        details: `Salvas ${recipes.length} ficha(s) de precificação.`
      });
      return res.json({ ok: true, precRecipes: recipes });
    } catch (err) {
      console.error("Erro em admin/savePrecRecipes:", err);
      return res.status(500).json({ ok: false, error: "Erro ao salvar fichas de precificação." });
    }
  });

  app.post("/api/admin/saveMarketing", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const rawSpend = req.body?.adsSpend;
      const adsSpend = rawSpend === "" || rawSpend == null ? 0 : Number(rawSpend);
      if (!Number.isFinite(adsSpend) || adsSpend < 0 || adsSpend > 10000000) {
        return res.status(400).json({ ok: false, error: "Valor de investimento em anúncios inválido." });
      }
      const marketing = {
        adsSpend: Number(adsSpend.toFixed(2)),
        updatedAt: new Date().toISOString()
      };
      await db.collection("settings").doc("marketing").set(marketing);
      await addAuditLog({
        actor: req.adminUser.email,
        action: "MARKETING_ATUALIZADO",
        entity: "Marketing",
        entityId: "marketing",
        details: `Investimento Ads atualizado: R$ ${marketing.adsSpend.toFixed(2).replace(".", ",")}`
      });
      return res.json({ ok: true, marketing });
    } catch (err) {
      console.error("Erro em admin/saveMarketing:", err);
      return res.status(500).json({ ok: false, error: "Erro ao salvar dados de marketing." });
    }
  });

  async function handleExportBackup(req, res) {
    try {
      const [ordersSnap, logsSnap, menuOverrides, orderSchedule, precRecipes, marketing] = await Promise.all([
        db.collection("orders").orderBy("createdAt", "desc").get(),
        db.collection("logs").orderBy("timestamp", "desc").limit(2000).get(),
        readOverrides(),
        readOrderSchedule(),
        readPrecRecipes(),
        readMarketing()
      ]);

      const orders = ordersSnap.docs.map(d => normalizeOrderForResponse({ id: d.id, ...d.data() }));
      const logs = logsSnap.docs.map(d => normalizeLogForResponse(d.data()));
      const backup = {
        exportedAt: new Date().toISOString(),
        version: "2.0",
        orders,
        logs,
        menuOverrides,
        orderSchedule,
        precRecipes,
        marketing
      };

      await addAuditLog({
        actor: req.adminUser.email,
        action: "BACKUP_EXPORTADO",
        entity: "Sistema",
        entityId: "BACKUP",
        details: `Exportados ${orders.length} pedido(s) e ${logs.length} log(s).`
      });

      res.setHeader("Cache-Control", "no-store");
      return res.json({ ok: true, backup });
    } catch (err) {
      console.error("Erro em exportBackup:", err);
      return res.status(500).json({ ok: false, error: "Erro ao gerar backup." });
    }
  }
  app.get("/api/admin/exportBackup", requireAdmin, handleExportBackup);
  app.post("/api/admin/exportBackup", requireAdmin, adminJsonParser, handleExportBackup);

  app.post("/api/admin/importBackup", requireAdmin, backupJsonParser, async (req, res) => {
    try {
      const data = req.body && req.body.backup && typeof req.body.backup === "object"
        ? req.body.backup
        : req.body;

      const hasValidSection = Boolean(
        data && typeof data === "object" && (
          Array.isArray(data.orders) ||
          Array.isArray(data.logs) ||
          (data.menuOverrides && typeof data.menuOverrides === "object") ||
          (data.orderSchedule && typeof data.orderSchedule === "object") ||
          Array.isArray(data.precRecipes) ||
          (data.marketing && typeof data.marketing === "object")
        )
      );
      if (!hasValidSection) {
        return res.status(400).json({ ok: false, error: "Formato de backup inválido. Inclua ao menos uma seção (orders, logs, menuOverrides, orderSchedule, precRecipes ou marketing)." });
      }
      if (Array.isArray(data.orders) && data.orders.length > 5000) {
        return res.status(400).json({ ok: false, error: "Limite máximo de 5.000 pedidos por importação." });
      }

      const ops = [];
      let ordersCount = 0;
      let logsCount = 0;
      const now = new Date();

      if (Array.isArray(data.orders)) {
        for (const rawOrder of data.orders) {
          const order = normalizeOrderForImport(rawOrder, now);
          if (!order) continue;
          ops.push({ ref: db.collection("orders").doc(order.id), data: order, merge: false });
          ordersCount++;
        }
      }

      if (Array.isArray(data.logs)) {
        for (const rawLog of data.logs.slice(0, 2000)) {
          const parsedLog = normalizeLogForImport(rawLog);
          if (!parsedLog) continue;
          ops.push({ ref: db.collection("logs").doc(parsedLog.docId), data: parsedLog.data, merge: true });
          logsCount++;
        }
      }

      let overridesImported = false;
      if (data.menuOverrides && typeof data.menuOverrides === "object") {
        const cleanOverrides = sanitizeMenuOverridesMap(data.menuOverrides);
        ops.push({
          ref: db.collection("settings").doc("menuOverrides"),
          data: { overrides: cleanOverrides, updatedAt: now.toISOString() },
          merge: false
        });
        overridesImported = true;
      }

      let scheduleImported = false;
      if (data.orderSchedule && typeof data.orderSchedule === "object") {
        const cleanSched = sanitizeSchedule(data.orderSchedule);
        if (cleanSched.ok) {
          ops.push({
            ref: db.collection("settings").doc("orderSchedule"),
            data: { ...cleanSched.orderSchedule, updatedAt: now.toISOString() },
            merge: false
          });
          scheduleImported = true;
        }
      }

      let recipesImported = false;
      if (Array.isArray(data.precRecipes)) {
        const migratedRecipes = migrateLegacyRecipes(data.precRecipes).recipes;
        const cleanRecipes = sanitizeRecipes(migratedRecipes);
        if (cleanRecipes.ok && cleanRecipes.recipes.length) {
          ops.push({
            ref: db.collection("settings").doc("precRecipes"),
            data: { recipes: cleanRecipes.recipes, updatedAt: now.toISOString() },
            merge: false
          });
          recipesImported = true;
        }
      }

      let marketingImported = false;
      if (data.marketing && typeof data.marketing === "object") {
        const spend = Number(data.marketing.adsSpend);
        if (Number.isFinite(spend) && spend >= 0 && spend <= 10000000) {
          ops.push({
            ref: db.collection("settings").doc("marketing"),
            data: { adsSpend: Number(spend.toFixed(2)), updatedAt: now.toISOString() },
            merge: false
          });
          marketingImported = true;
        }
      }

      // Commit in Firestore batches of <= 400 writes
      const CHUNK_SIZE = 400;
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = db.batch();
        const chunk = ops.slice(i, i + CHUNK_SIZE);
        for (const op of chunk) {
          if (op.merge) {
            batch.set(op.ref, op.data, { merge: true });
          } else {
            batch.set(op.ref, op.data);
          }
        }
        await batch.commit();
      }

      const imported = {
        orders: ordersCount,
        logs: logsCount,
        menuOverrides: overridesImported,
        orderSchedule: scheduleImported,
        precRecipes: recipesImported,
        marketing: marketingImported
      };

      await addAuditLog({
        actor: req.adminUser.email,
        action: "BACKUP_IMPORTADO",
        entity: "Sistema",
        entityId: "RESTORE",
        details: `Importados ${ordersCount} pedido(s), ${logsCount} log(s), cardápio=${overridesImported}, horários=${scheduleImported}, receitas=${recipesImported}.`
      });

      return res.json({ ok: true, imported });
    } catch (err) {
      console.error("Erro em importBackup:", err);
      return res.status(500).json({ ok: false, error: "Erro ao importar backup." });
    }
  });


  app.post("/api/admin/syncFromSheets", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      const mode = req.body?.mode === "publicOnly" ? "publicOnly" : "all";
      const url = (getAppsScriptUrl?.() || "").trim();
      if (!url) {
        return res.status(400).json({ ok: false, error: "APPS_SCRIPT_URL não configurada no servidor." });
      }
      const now = new Date();

      if (mode === "publicOnly") {
        const sep = url.includes("?") ? "&" : "?";
        const resp = await fetchImpl(`${url}${sep}action=getMenuOverrides`, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(15000)
        });
        const text = await resp.text();
        let parsed = null;
        try { parsed = JSON.parse(text); } catch (_) {}
        if (!resp.ok || !parsed || parsed.ok !== true) {
          return res.status(400).json({
            ok: false,
            error: parsed?.error || `Falha ao consultar cardápio e horários na planilha (HTTP ${resp.status}).`
          });
        }
        const ops = [];
        let menuImported = false;
        let scheduleImported = false;
        if (parsed.overrides && typeof parsed.overrides === "object") {
          const cleanOverrides = sanitizeMenuOverridesMap(parsed.overrides);
          ops.push({
            ref: db.collection("settings").doc("menuOverrides"),
            data: { overrides: cleanOverrides, updatedAt: now.toISOString() },
            merge: false
          });
          menuImported = true;
        }
        if (parsed.orderSchedule && typeof parsed.orderSchedule === "object") {
          const cleanSched = sanitizeSchedule(parsed.orderSchedule);
          if (cleanSched.ok) {
            ops.push({
              ref: db.collection("settings").doc("orderSchedule"),
              data: { ...cleanSched.orderSchedule, updatedAt: now.toISOString() },
              merge: false
            });
            scheduleImported = true;
          }
        }
        const batch = db.batch();
        for (const op of ops) batch.set(op.ref, op.data);
        if (ops.length) await batch.commit();

        await addAuditLog({
          actor: req.adminUser.email,
          action: "SYNC_SHEETS_IMPORT",
          entity: "Planilha",
          entityId: "publicOnly",
          details: `Importado da planilha (sem PIN): cardápio=${menuImported}, horários=${scheduleImported}.`
        });
        return res.json({
          ok: true,
          mode: "publicOnly",
          imported: { menuOverrides: menuImported, orderSchedule: scheduleImported }
        });
      }

      // mode === "all"
      const pin = (getAppsScriptPin?.() || "").trim();
      if (!pin) {
        return res.status(400).json({
          ok: false,
          error: "APPS_SCRIPT_PIN não configurado no servidor. Atualize o segredo no Secret Manager."
        });
      }
      const resp = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ action: "listAll", pin })
      });
      const text = await resp.text();
      let parsed = null;
      try { parsed = JSON.parse(text); } catch (_) {}
      if (!resp.ok || !parsed || parsed.ok !== true) {
        return res.status(400).json({
          ok: false,
          error: parsed?.error || "Falha ao ler dados da planilha (verifique o PIN no Secret Manager)."
        });
      }

      const ops = [];
      let ordersCount = 0;
      let logsCount = 0;
      let menuImported = false;
      let scheduleImported = false;

      if (Array.isArray(parsed.orders)) {
        for (const rawOrder of parsed.orders.slice(0, 5000)) {
          const order = normalizeOrderForImport(rawOrder, now);
          if (!order) continue;
          ops.push({ ref: db.collection("orders").doc(order.id), data: order, merge: false });
          ordersCount++;
        }
      }
      if (Array.isArray(parsed.logs)) {
        for (const rawLog of parsed.logs.slice(0, 2000)) {
          const parsedLog = normalizeLogForImport(rawLog);
          if (!parsedLog) continue;
          ops.push({ ref: db.collection("logs").doc(parsedLog.docId), data: parsedLog.data, merge: true });
          logsCount++;
        }
      }
      if (parsed.overrides && typeof parsed.overrides === "object") {
        const cleanOverrides = sanitizeMenuOverridesMap(parsed.overrides);
        ops.push({
          ref: db.collection("settings").doc("menuOverrides"),
          data: { overrides: cleanOverrides, updatedAt: now.toISOString() },
          merge: false
        });
        menuImported = true;
      }
      if (parsed.orderSchedule && typeof parsed.orderSchedule === "object") {
        const cleanSched = sanitizeSchedule(parsed.orderSchedule);
        if (cleanSched.ok) {
          ops.push({
            ref: db.collection("settings").doc("orderSchedule"),
            data: { ...cleanSched.orderSchedule, updatedAt: now.toISOString() },
            merge: false
          });
          scheduleImported = true;
        }
      }

      const CHUNK_SIZE = 400;
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = db.batch();
        for (const op of ops.slice(i, i + CHUNK_SIZE)) {
          if (op.merge) batch.set(op.ref, op.data, { merge: true });
          else batch.set(op.ref, op.data);
        }
        await batch.commit();
      }

      await addAuditLog({
        actor: req.adminUser.email,
        action: "SYNC_SHEETS_IMPORT",
        entity: "Planilha",
        entityId: "all",
        details: `Importado da planilha: ${ordersCount} pedido(s), ${logsCount} log(s), cardápio=${menuImported}, horários=${scheduleImported}.`
      });

      return res.json({
        ok: true,
        mode: "all",
        imported: { orders: ordersCount, logs: logsCount, menuOverrides: menuImported, orderSchedule: scheduleImported }
      });
    } catch (err) {
      const isTimeout = err && (err.name === "TimeoutError" || err.name === "AbortError");
      console.error("Erro em syncFromSheets:", err?.message || err);
      return res.status(502).json({
        ok: false,
        error: isTimeout
          ? "Timeout ao consultar a planilha Google Sheets."
          : "Erro de comunicação ao importar dados da planilha."
      });
    }
  });

  app.get("/api/admin/sheets-mirror", requireAdmin, async (req, res) => {
    try {
      const mirror = await sheetsMirror.getMirrorState();
      res.setHeader("Cache-Control", "no-store");
      return res.json({ ok: true, sheetsMirror: mirror });
    } catch (err) {
      console.error("Erro em GET sheets-mirror:", err);
      return res.status(500).json({ ok: false, error: "Erro ao consultar status do espelho." });
    }
  });

  app.post("/api/admin/sheets-mirror", requireAdmin, adminJsonParser, async (req, res) => {
    try {
      let mirror;
      let testResult = null;
      if (typeof req.body?.enabled === "boolean") {
        mirror = await sheetsMirror.setMirrorEnabled(req.body.enabled, req.adminUser.email);
      }
      if (req.body?.test === true) {
        testResult = await sheetsMirror.testConnection(req.adminUser.email);
        mirror = await sheetsMirror.getMirrorState();
      }
      if (!mirror) {
        mirror = await sheetsMirror.getMirrorState();
      }
      return res.json({ ok: true, sheetsMirror: mirror, testResult });
    } catch (err) {
      console.error("Erro em POST sheets-mirror:", err);
      return res.status(500).json({ ok: false, error: "Erro ao atualizar espelho da planilha." });
    }
  });

  // Block unknown /api routes cleanly
  app.use("/api", (req, res) => {
    res.status(404).json({ ok: false, error: "Endpoint não encontrado." });
  });

  // ---------- Safe Explicit Static Asset Routes ----------
  app.get(["/", "/index.html"], (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(rootDir, "index.html"));
  });

  app.get("/go.html", (req, res) => {
    const rawUrl = String(req.originalUrl || "");
    const qIdx = rawUrl.indexOf("?");
    const rawQuery = qIdx >= 0 ? rawUrl.slice(qIdx) : "";
    if (req.query?.to === "admin") {
      const params = new URLSearchParams(rawQuery);
      params.delete("to");
      const clean = params.toString();
      return res.redirect(302, "/admin.html" + (clean ? "?" + clean : ""));
    }
    return res.redirect(302, "/" + rawQuery);
  });

  app.get(["/admin", "/admin.html"], (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.sendFile(path.join(rootDir, "admin.html"));
  });

  app.get("/favicon.ico", (req, res) => {
    res.status(204).end();
  });

  app.get("/config.js", (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(rootDir, "config.js"));
  });

  const SAFE_IMAGE_RE = /^[a-zA-Z0-9._-]+\.(png|jpe?g|webp|svg|ico)$/i;
  app.get("/:asset", (req, res) => {
    const assetName = req.params.asset;
    if (!SAFE_IMAGE_RE.test(assetName)) {
      return res.status(404).send("Not found");
    }
    const resolvedRoot = path.resolve(rootDir);
    const targetPath = path.resolve(rootDir, assetName);
    if (!targetPath.startsWith(resolvedRoot + path.sep)) {
      return res.status(404).send("Not found");
    }
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      return res.status(404).send("Not found");
    }
    res.setHeader("Cache-Control", "public, max-age=604800, immutable");
    return res.sendFile(targetPath);
  });

  app.use((req, res) => {
    res.status(404).send("Not found");
  });

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const PORT = Number(process.env.PORT) || 8080;
  const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
  const APPS_SCRIPT_URL = (process.env.APPS_SCRIPT_URL || "").trim();
  const SHEETS_MIRROR_ENABLED = process.env.SHEETS_MIRROR_ENABLED !== "false";
  const APPS_SCRIPT_PIN = (process.env.APPS_SCRIPT_PIN || "").trim();
  const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "alessandro.alcarde@gmail.com")
    .split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

  const firebaseConfig = loadFirebaseAppletConfig(__dirname);
  const adminApp = getApps().length
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });
  const adminAuth = getAuth(adminApp);
  const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

  const sheetsMirror = createSheetsMirror({
    db,
    getAppsScriptUrl: () => APPS_SCRIPT_URL,
    getAppsScriptPin: () => APPS_SCRIPT_PIN,
    envDefaultEnabled: SHEETS_MIRROR_ENABLED
  });

  const app = createApp({
    db,
    adminAuth,
    firebaseConfig,
    adminEmails: ADMIN_EMAILS,
    sheetsMirror,
    getAppsScriptUrl: () => APPS_SCRIPT_URL,
    getAppsScriptPin: () => APPS_SCRIPT_PIN,
    rootDir: __dirname
  });

  app.listen(PORT, HOST, () => {
    console.log(`Santo Dia rodando em http://localhost:${PORT}`);
  });
}
