import crypto from "node:crypto";

export const BASE_PRODUCTS = [
  // DOCES
  {
    id: "doce-maca",
    name: "Torta de Maçã",
    category: "doce",
    image: "doce-maca.png",
    description: "Massa amanteigada, creme especial de laranja com baunilha e cobertura delicada com filetes finos de maçã.",
    prices: { Peq: 15.0, Med: 30.0, Gde: 60.0 }
  },
  {
    id: "doce-limao",
    name: "Torta de Limão",
    category: "doce",
    image: "doce-limao.png",
    description: "Massa amanteigada tradicional, creme aveludado de limão e raspas frescas de limão siciliano.",
    prices: { Peq: 14.0, Med: 28.0, Gde: 55.0 }
  },
  {
    id: "doce-maracuja",
    name: "Torta de Maracujá",
    category: "doce",
    image: "doce-maracuja.png",
    description: "Massa amanteigada crocante, creme suave de maracujá e calda artesanal com sementes.",
    prices: { Peq: 14.0, Med: 28.0, Gde: 55.0 }
  },
  {
    id: "doce-frutverm",
    name: "Torta de Frutas Vermelhas",
    category: "doce",
    image: "doce-frutas-vermelhas.png",
    description: "Massa amanteigada, creme leve de iogurte e generosa geléia artesanal de frutas vermelhas frescas.",
    prices: { Peq: 17.0, Med: 35.0, Gde: 65.0 }
  },
  {
    id: "doce-pistache",
    name: "Torta de Pistache",
    category: "doce",
    image: "doce-pistache.png",
    description: "Massa amanteigada, ganache nobre de pistache com chocolate branco, raspas e pistache crocante picado.",
    prices: { Peq: null, Med: 40.0, Gde: 70.0 }
  },

  // SALGADAS
  {
    id: "salgada-costela",
    name: "Torta de Costela",
    category: "salgada",
    image: "salgada-costela.jpg",
    description: "Massa amanteigada dourada com recheio abundante de costela bovina desfiada lentamente, requeijão cremoso e mussarela.",
    prices: { Peq: null, Med: 40.0, Gde: 70.0 }
  },
  {
    id: "salgada-frango",
    name: "Torta de Frango com Requeijão",
    category: "salgada",
    image: "salgada-frango.jpg",
    description: "Massa amanteigada delicada com recheio suculento de peito de frango desfiado, legumes selecionados, azeitonas e requeijão.",
    prices: { Peq: 14.0, Med: 28.0, Gde: 55.0 }
  },
  {
    id: "salgada-alho-poro",
    name: "Torta de Alho Poró",
    category: "salgada",
    image: "salgada-alho-poro.jpg",
    description: "Massa amanteigada recheada com alho-poró fresco refogado, cubinhos de bacon crocante, parmesão, mussarela e requeijão.",
    prices: { Peq: 15.0, Med: 30.0, Gde: 60.0 }
  },
  {
    id: "salgada-brocolis",
    name: "Torta de Brócolis com Bacon",
    category: "salgada",
    image: "salgada-brocolis.jpg",
    description: "Massa amanteigada, brócolis frescos, bacon dourado, combinação de queijos (parmesão e mussarela) e requeijão cremoso.",
    prices: { Peq: 14.0, Med: 28.0, Gde: 55.0 }
  },
  {
    id: "salgada-calabresa",
    name: "Torta de Calabresa Especial",
    category: "salgada",
    image: "salgada-calabresa.jpg",
    description: "Massa amanteigada com recheio especial de calabresa fresca, calabresa cozida, salame italiano defumado e Catupiry original.",
    prices: { Peq: null, Med: 45.0, Gde: 75.0 }
  }
];

export const BASE_PRODUCTS_BY_ID = new Map(BASE_PRODUCTS.map(p => [p.id, p]));

export const VALID_STATUSES = ["Novo", "Confirmado", "Em Produção", "Entregue", "Cancelado"];
export const VALID_DELIVERY_TYPES = ["Retirada", "Entrega"];
export const VALID_PAYMENT_METHODS = ["PIX", "Cartão na Entrega", "Dinheiro"];
export const SIZE_LABELS = { Peq: "Pequena", Med: "Média", Gde: "Grande" };

export const DEFAULT_ORDER_SCHEDULE = {
  enabled: true,
  windows: [
    {
      start: "2026-12-23T12:00:00-03:00",
      end: "2026-12-28T09:00:00-03:00",
      title: "Encomendas de Natal Encerradas",
      shortBanner: "🎄 Encomendas para o Natal encerradas por alta demanda — retornam no período de 28/12 - 09h00 a 30/12 - 10h!",
      message: "Devido à alta demanda, encerramos as encomendas para o Natal hoje (23/12) às 12h00, e retornam no período de 28/12 - 09h00 a 30/12 - 10h."
    },
    {
      start: "2026-12-30T10:00:00-03:00",
      end: null,
      title: "Encomendas de Ano Novo Encerradas",
      shortBanner: "✨ Encomendas para o Ano Novo encerradas por alta demanda. Em breve divulgaremos o retorno!",
      message: "Devido à alta demanda, encerramos as encomendas para o Ano Novo no dia 30/12 às 10h00. Em breve divulgaremos a data de retorno. Em caso de dúvidas sobre pedidos já confirmados, fale conosco no WhatsApp."
    }
  ],
  upcomingNotices: [
    {
      start: null,
      end: "2026-12-23T12:00:00-03:00",
      message: "🎄 Atenção: devido à alta demanda, as encomendas para o Natal encerram hoje (23/12) às 12h00 e retornam no período de 28/12 - 09h00 a 30/12 - 10h."
    },
    {
      start: "2026-12-28T09:00:00-03:00",
      end: "2026-12-30T10:00:00-03:00",
      message: "✨ Atenção: devido à alta demanda, as encomendas para o Ano Novo encerram dia 30/12 às 10h00."
    }
  ],
  weekly: {
    enabled: false,
    days: {
      0: { active: false, start: "09:00", end: "12:00" },
      1: { active: true,  start: "09:00", end: "18:00" },
      2: { active: true,  start: "09:00", end: "18:00" },
      3: { active: true,  start: "09:00", end: "18:00" },
      4: { active: true,  start: "09:00", end: "18:00" },
      5: { active: true,  start: "09:00", end: "18:00" },
      6: { active: true,  start: "09:00", end: "14:00" }
    },
    closedTitle: "Fora do Horário de Encomendas",
    closedMessage: "No momento estamos fora do nosso horário de recebimento de encomendas. Em caso de dúvidas, fale conosco no WhatsApp."
  }
};

export const DEFAULT_RECIPES = [
  {
    id: "r-limao",
    name: "Torta de Limão",
    product_id: "doce-limao",
    yield_count: 1,
    packaging_cost: 5,
    labor_cost: 18,
    fixed_overhead_cost: 8,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 23,
    ingredients: [
      { name: "Leite Condensado", quantity: 380, unit_price: 7 },
      { name: "Creme de Leite", quantity: 200, unit_price: 4 },
      { name: "Limão Tahiti", quantity: 400, unit_price: 9 },
      { name: "Limão Siciliano", quantity: 90, unit_price: 10 },
      { name: "Farinha Branca", quantity: 550, unit_price: 7 },
      { name: "Margarina s/ Sal", quantity: 250, unit_price: 11 },
      { name: "Açúcar Refinado", quantity: 150, unit_price: 4.5 }
    ]
  },
  {
    id: "r-maracuja",
    name: "Torta de Maracujá",
    product_id: "doce-maracuja",
    yield_count: 1,
    packaging_cost: 5,
    labor_cost: 18,
    fixed_overhead_cost: 8,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 23,
    ingredients: [
      { name: "Leite Condensado", quantity: 380, unit_price: 7 },
      { name: "Creme de Leite", quantity: 200, unit_price: 4 },
      { name: "Maracujá", quantity: 450, unit_price: 10 },
      { name: "Farinha Branca", quantity: 550, unit_price: 7 },
      { name: "Margarina s/ Sal", quantity: 250, unit_price: 11 },
      { name: "Açúcar Refinado", quantity: 150, unit_price: 4.5 }
    ]
  },
  {
    id: "r-frango",
    name: "Torta de Frango",
    product_id: "salgada-frango",
    yield_count: 5,
    packaging_cost: 2,
    labor_cost: 11,
    fixed_overhead_cost: 7,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 10,
    ingredients: [
      { name: "Frango Desfiado", quantity: 1000, unit_price: 17 },
      { name: "Creme de Leite", quantity: 200, unit_price: 4.5 },
      { name: "Requeijão", quantity: 200, unit_price: 8.5 },
      { name: "Farinha Branca", quantity: 500, unit_price: 2.9 },
      { name: "Margarina c/ Sal", quantity: 250, unit_price: 4.25 },
      { name: "Legumes/Temperos", quantity: 150, unit_price: 24 }
    ]
  },
  {
    id: "r-alho-poro",
    name: "Torta de Alho-Poró",
    product_id: "salgada-alho-poro",
    yield_count: 2,
    packaging_cost: 2,
    labor_cost: 10,
    fixed_overhead_cost: 6,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 16,
    ingredients: [
      { name: "Alho-Poró", quantity: 500, unit_price: 16 },
      { name: "Bacon", quantity: 150, unit_price: 10 },
      { name: "Farinha de Trigo", quantity: 450, unit_price: 5 },
      { name: "Mussarela", quantity: 150, unit_price: 14 },
      { name: "Parmesão", quantity: 100, unit_price: 11 },
      { name: "Creme de Leite", quantity: 400, unit_price: 4 },
      { name: "Temperos", quantity: 65, unit_price: 13 }
    ]
  },
  {
    id: "r-brocolis",
    name: "Torta de Brócolis com Bacon",
    product_id: "salgada-brocolis",
    yield_count: 2,
    packaging_cost: 2,
    labor_cost: 10,
    fixed_overhead_cost: 6,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 16,
    ingredients: [
      { name: "Brócolis", quantity: 500, unit_price: 16 },
      { name: "Bacon", quantity: 150, unit_price: 10 },
      { name: "Farinha de Trigo", quantity: 450, unit_price: 5 },
      { name: "Mussarela", quantity: 150, unit_price: 14 },
      { name: "Parmesão", quantity: 100, unit_price: 11 },
      { name: "Creme de Leite", quantity: 400, unit_price: 4 },
      { name: "Temperos", quantity: 65, unit_price: 13 }
    ]
  },
  {
    id: "r-maca",
    name: "Torta de Maçã",
    product_id: "doce-maca",
    yield_count: 1,
    packaging_cost: 6,
    labor_cost: 15,
    fixed_overhead_cost: 8,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 23.5,
    ingredients: [
      { name: "Maçã", quantity: 750, unit_price: 7.5 },
      { name: "Laranja", quantity: 350, unit_price: 3.5 },
      { name: "Baunilha", quantity: 5, unit_price: 2 },
      { name: "Leite Condensado", quantity: 400, unit_price: 8 },
      { name: "Leite", quantity: 700, unit_price: 8 },
      { name: "Farinha de Trigo", quantity: 500, unit_price: 2.95 },
      { name: "Ovos", quantity: 3, unit_price: 5 }
    ]
  },
  {
    id: "r-pistache",
    name: "Torta de Pistache",
    product_id: "doce-pistache",
    yield_count: 1,
    packaging_cost: 6,
    labor_cost: 18,
    fixed_overhead_cost: 8,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 23,
    ingredients: [
      { name: "Farinha Branca (massa)", quantity: 500, unit_price: 7 },
      { name: "Margarina s/ Sal (massa)", quantity: 250, unit_price: 11 },
      { name: "Açúcar Refinado (massa)", quantity: 150, unit_price: 4.5 },
      { name: "Chocolate Branco Nobre (recheio + blindagem)", quantity: 375, unit_price: 62 },
      { name: "Creme de Leite 20%", quantity: 150, unit_price: 16 },
      { name: "Pasta de Pistache 100%", quantity: 45, unit_price: 280 },
      { name: "Manteiga s/ Sal", quantity: 15, unit_price: 55 },
      { name: "Pistache Torrado Picado", quantity: 30, unit_price: 190 }
    ]
  },
  {
    id: "r-frutas-vermelhas",
    name: "Torta de Frutas Vermelhas",
    product_id: "doce-frutverm",
    yield_count: 1,
    packaging_cost: 6,
    labor_cost: 18,
    fixed_overhead_cost: 8,
    loss_pct: 0,
    fees_pct: 0,
    target_profit_pct: 23,
    ingredients: [
      { name: "Farinha Branca (massa)", quantity: 500, unit_price: 7 },
      { name: "Margarina s/ Sal (massa)", quantity: 250, unit_price: 11 },
      { name: "Açúcar Refinado (massa + geleia)", quantity: 240, unit_price: 4.5 },
      { name: "Iogurte Grego Natural", quantity: 300, unit_price: 24 },
      { name: "Cream Cheese", quantity: 150, unit_price: 42 },
      { name: "Chocolate Branco Nobre (creme + blindagem)", quantity: 205, unit_price: 62 },
      { name: "Gelatina Incolor", quantity: 5, unit_price: 180 },
      { name: "Frutas Vermelhas (geleia)", quantity: 300, unit_price: 42 }
    ]
  }
];

export function sanitizeText(str, maxLen = 200) {
  if (str == null) return "";
  return String(str).replace(/[<>]/g, "").trim().slice(0, maxLen);
}

export function normalizeSizeCode(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "peq" || s === "pequena") return "Peq";
  if (s === "med" || s === "média" || s === "media") return "Med";
  if (s === "gde" || s === "grande") return "Gde";
  return null;
}

export function generateOrderId(nowDate = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  const sp = getSaoPauloParts(nowDate);
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `SD-${sp.year}${pad(sp.month)}${pad(sp.day)}-${rand}`;
}

export function isValidOrderId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{3,40}$/.test(id);
}

export function getSaoPauloParts(dateObj = new Date()) {
  const wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(dateObj);

  const get = type => parts.find(p => p.type === type)?.value || "";
  let hour = get("hour") || "00";
  if (hour === "24") hour = "00";
  const minute = get("minute") || "00";
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const wd = get("weekday");
  return {
    year,
    month,
    day,
    dayIndex: wdMap[wd] ?? 0,
    dateStr: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    hhmm: `${hour}:${minute}`
  };
}

export function getSaoPauloTodayStr(dateObj = new Date()) {
  return getSaoPauloParts(dateObj).dateStr;
}

export function getOrderScheduleState(schedule, nowDate = new Date()) {
  const cfg = schedule && typeof schedule === "object" ? schedule : DEFAULT_ORDER_SCHEDULE;
  if (!cfg || cfg.enabled === false) return { closed: false, notice: null };

  const now = nowDate.getTime();
  const windows = Array.isArray(cfg.windows) ? cfg.windows : [];
  for (const w of windows) {
    if (!w || !w.start) continue;
    const startMs = Date.parse(w.start);
    const endMs = w.end ? Date.parse(w.end) : null;
    if (Number.isNaN(startMs)) continue;
    if (now >= startMs && (endMs === null || Number.isNaN(endMs) || now < endMs)) {
      return {
        closed: true,
        title: w.title || "Encomendas Pausadas",
        message: w.message || "No momento não estamos recebendo novas encomendas.",
        shortBanner: w.shortBanner || w.message || "Encomendas temporariamente pausadas."
      };
    }
  }

  if (cfg.weekly && cfg.weekly.enabled === true && cfg.weekly.days) {
    const { dayIndex, hhmm } = getSaoPauloParts(nowDate);
    const d = cfg.weekly.days[dayIndex] || cfg.weekly.days[String(dayIndex)];
    const isClosed = !d || !d.active || (d.start && hhmm < d.start) || (d.end && hhmm >= d.end);
    if (isClosed) {
      const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
      const activeList = [];
      for (let i = 0; i < 7; i++) {
        const di = cfg.weekly.days[i] || cfg.weekly.days[String(i)];
        if (di && di.active) activeList.push(`${dayNames[i]} (${di.start || "00:00"}–${di.end || "23:59"})`);
      }
      const resumo = activeList.length ? ` Horários de atendimento: ${activeList.join(", ")}.` : "";
      const baseMsg = cfg.weekly.closedMessage || "No momento estamos fora do nosso horário de recebimento de encomendas.";
      return {
        closed: true,
        title: cfg.weekly.closedTitle || "Fora do Horário de Encomendas",
        message: baseMsg + resumo,
        shortBanner: `⏰ ${cfg.weekly.closedTitle || "Fora do horário de encomendas"}.${resumo}`
      };
    }
  }

  const notices = Array.isArray(cfg.upcomingNotices) ? cfg.upcomingNotices : [];
  for (const n of notices) {
    if (!n || !n.message) continue;
    const startMs = n.start ? Date.parse(n.start) : null;
    const endMs = n.end ? Date.parse(n.end) : null;
    const afterStart = startMs === null || Number.isNaN(startMs) || now >= startMs;
    const beforeEnd = endMs === null || Number.isNaN(endMs) || now < endMs;
    if (afterStart && beforeEnd) {
      return { closed: false, notice: n.message };
    }
  }

  return { closed: false, notice: null };
}

export function getEffectiveProductPrices(productId, overrides = {}) {
  const base = BASE_PRODUCTS_BY_ID.get(productId);
  if (!base) return null;
  const ov = overrides && typeof overrides === "object" ? overrides[productId] : null;
  const active = !(ov && ov.ativo === false);
  const pickPrice = size => {
    if (ov && ov[size] !== undefined) {
      return ov[size] === null ? null : Number(ov[size]);
    }
    return base.prices[size];
  };
  return {
    base,
    active,
    prices: {
      Peq: pickPrice("Peq"),
      Med: pickPrice("Med"),
      Gde: pickPrice("Gde")
    }
  };
}

export function validatePublicOrder(payload, overrides = {}, schedule = DEFAULT_ORDER_SCHEDULE, nowDate = new Date()) {
  const sched = getOrderScheduleState(schedule, nowDate);
  if (sched.closed) {
    return { ok: false, status: 409, closed: true, error: sched.message, schedule: sched };
  }

  const raw = payload && typeof payload === "object" ? payload : null;
  if (!raw) {
    return { ok: false, status: 400, error: "Dados do pedido inválidos." };
  }

  const clientName = sanitizeText(raw.clientName ?? raw.Cliente, 120);
  if (clientName.length < 2) {
    return { ok: false, status: 400, error: "Informe um nome válido (mínimo 2 caracteres)." };
  }

  const clientPhone = sanitizeText(raw.clientPhone ?? raw.Telefone, 40);
  const phoneDigits = clientPhone.replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 20) {
    return { ok: false, status: 400, error: "Informe um telefone/WhatsApp válido." };
  }

  const deliveryType = sanitizeText(raw.deliveryType ?? raw.TipoEntrega, 20);
  if (!VALID_DELIVERY_TYPES.includes(deliveryType)) {
    return { ok: false, status: 400, error: "Tipo de entrega inválido." };
  }

  const clientAddress = deliveryType === "Entrega" ? sanitizeText(raw.clientAddress ?? raw.Endereco, 300) : "";
  if (deliveryType === "Entrega" && clientAddress.length < 4) {
    return { ok: false, status: 400, error: "Informe o endereço completo para entrega." };
  }

  const orderDate = sanitizeText(raw.orderDate ?? raw.DataEncomenda, 10);
  const dateMatch = orderDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) {
    return { ok: false, status: 400, error: "Data da encomenda inválida." };
  }
  const dy = Number(dateMatch[1]), dm = Number(dateMatch[2]), dd = Number(dateMatch[3]);
  const calCheck = new Date(Date.UTC(dy, dm - 1, dd));
  if (calCheck.getUTCFullYear() !== dy || calCheck.getUTCMonth() + 1 !== dm || calCheck.getUTCDate() !== dd) {
    return { ok: false, status: 400, error: "Data da encomenda inexistente no calendário." };
  }
  const todayStr = getSaoPauloTodayStr(nowDate);
  if (orderDate < todayStr) {
    return { ok: false, status: 400, error: "Escolha uma data a partir de hoje." };
  }
  const maxFutureMs = nowDate.getTime() + 365 * 24 * 60 * 60 * 1000;
  if (calCheck.getTime() > maxFutureMs) {
    return { ok: false, status: 400, error: "Escolha uma data dentro dos próximos 12 meses." };
  }

  const orderTime = sanitizeText(raw.orderTime ?? raw.Horario, 5);
  if (orderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(orderTime)) {
    return { ok: false, status: 400, error: "Horário informado é inválido." };
  }

  const paymentMethod = sanitizeText(raw.paymentMethod ?? raw.Pagamento, 40);
  if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    return { ok: false, status: 400, error: "Forma de pagamento inválida." };
  }

  const notes = sanitizeText(raw.notes ?? raw.Observacoes, 1000);
  const origin = sanitizeText(raw.origin ?? raw.Origem, 80) || "Cardápio Web";

  const rawItems = raw.items;
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 50) {
    return { ok: false, status: 400, error: "A sacola deve conter entre 1 e 50 itens." };
  }

  const items = [];
  let sum = 0;
  let hasSweet = false;

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object") {
      return { ok: false, status: 400, error: "Item inválido na sacola." };
    }
    const productId = sanitizeText(rawItem.id, 60);
    const eff = getEffectiveProductPrices(productId, overrides);
    if (!eff) {
      return { ok: false, status: 400, error: `Produto não encontrado: ${productId || "(vazio)"}.` };
    }
    if (!eff.active) {
      return { ok: false, status: 400, error: `O sabor "${eff.base.name}" está temporariamente pausado.` };
    }

    const sizeCode = normalizeSizeCode(rawItem.sizeCode ?? rawItem.size);
    if (!sizeCode) {
      return { ok: false, status: 400, error: `Tamanho inválido para "${eff.base.name}".` };
    }
    const unitPrice = eff.prices[sizeCode];
    if (unitPrice === null || !Number.isFinite(unitPrice) || unitPrice < 0) {
      return { ok: false, status: 400, error: `Tamanho "${SIZE_LABELS[sizeCode]}" indisponível para "${eff.base.name}".` };
    }

    const qty = Number(rawItem.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return { ok: false, status: 400, error: `Quantidade inválida para "${eff.base.name}".` };
    }

    if (eff.base.category === "doce") hasSweet = true;

    sum += unitPrice * qty;
    items.push({
      id: eff.base.id,
      name: eff.base.name,
      category: eff.base.category,
      sizeCode,
      size: SIZE_LABELS[sizeCode],
      qty,
      price: Number(unitPrice.toFixed(2))
    });
  }

  if (hasSweet) {
    if (!orderTime) {
      return {
        ok: false,
        status: 400,
        error: "Para tortas doces (mínimo 18h de refrigeração), informe o horário desejado."
      };
    }
    const selectedMs = Date.parse(`${orderDate}T${orderTime}:00-03:00`);
    const minMs = nowDate.getTime() + 18 * 60 * 60 * 1000 - 5 * 60 * 1000;
    if (Number.isNaN(selectedMs) || selectedMs < minMs) {
      return {
        ok: false,
        status: 400,
        error: "As tortas doces precisam de no mínimo 18 horas de refrigeração. Escolha uma data e horário posteriores."
      };
    }
  }

  const total = Number(sum.toFixed(2));
  const itemsSummary = items.map(i => `${i.qty}x ${i.name} (${i.size})`).join("; ").slice(0, 1500);
  const requestedId = sanitizeText(raw.id ?? raw.ID, 40);
  const id = isValidOrderId(requestedId) ? requestedId : generateOrderId(nowDate);
  const createdAt = nowDate.toISOString();

  return {
    ok: true,
    order: {
      id,
      createdAt,
      status: "Novo",
      clientName,
      clientPhone,
      deliveryType,
      clientAddress,
      orderDate,
      orderTime,
      paymentMethod,
      items,
      itemsSummary,
      total,
      notes,
      origin
    }
  };
}

export function validateAdminManualOrder(payload, nowDate = new Date()) {
  const raw = payload && typeof payload === "object" ? payload : null;
  if (!raw) {
    return { ok: false, status: 400, error: "Dados do pedido inválidos." };
  }

  const clientName = sanitizeText(raw.clientName ?? raw.Cliente, 120);
  const clientPhone = sanitizeText(raw.clientPhone ?? raw.Telefone, 40);
  const orderDate = sanitizeText(raw.orderDate ?? raw.DataEncomenda, 10);
  const total = Number(raw.total ?? raw.Total);
  const itemsText = sanitizeText(
    raw.itemsSummary ?? raw.ItensResumo ?? (Array.isArray(raw.items) ? raw.items.map(i => `${i.qty || 1}x ${i.name || ""}${i.size ? ` (${i.size})` : ""}`).join("; ") : ""),
    1000
  );

  if (clientName.length < 1 || clientPhone.length < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(orderDate) || !itemsText || !Number.isFinite(total) || total < 0 || total > 100000) {
    return { ok: false, status: 400, error: "Preencha Cliente, Telefone, Data válida, Valor Total (>= 0) e Itens." };
  }

  const deliveryTypeRaw = sanitizeText(raw.deliveryType ?? raw.TipoEntrega, 20);
  const deliveryType = VALID_DELIVERY_TYPES.includes(deliveryTypeRaw) ? deliveryTypeRaw : "Retirada";
  const clientAddress = deliveryType === "Entrega" ? sanitizeText(raw.clientAddress ?? raw.Endereco, 300) : "";
  const orderTime = sanitizeText(raw.orderTime ?? raw.Horario, 5);
  const paymentRaw = sanitizeText(raw.paymentMethod ?? raw.Pagamento, 40);
  const paymentMethod = VALID_PAYMENT_METHODS.includes(paymentRaw) ? paymentRaw : "PIX";
  const statusRaw = sanitizeText(raw.status ?? raw.Status, 20);
  const status = VALID_STATUSES.includes(statusRaw) ? statusRaw : "Confirmado";
  const notes = sanitizeText(raw.notes ?? raw.Observacoes, 1000);
  const origin = sanitizeText(raw.origin ?? raw.Origem, 80) || "Admin Manual";
  const requestedId = sanitizeText(raw.id ?? raw.ID, 40);
  const id = isValidOrderId(requestedId) ? requestedId : generateOrderId(nowDate);
  const createdAt = raw.createdAt && !Number.isNaN(Date.parse(raw.createdAt))
    ? new Date(raw.createdAt).toISOString()
    : nowDate.toISOString();

  const items = Array.isArray(raw.items) && raw.items.length
    ? raw.items.slice(0, 50).map(it => ({
        id: sanitizeText(it.id, 60) || "manual",
        name: sanitizeText(it.name, 300) || itemsText,
        size: sanitizeText(it.size, 30) || "Manual",
        qty: Math.max(1, Math.min(100, Number(it.qty) || 1)),
        price: Number.isFinite(Number(it.price)) ? Math.max(0, Math.min(100000, Number(it.price))) : Number(total.toFixed(2))
      }))
    : [{ id: "manual", name: itemsText, size: "Manual", qty: 1, price: Number(total.toFixed(2)) }];

  return {
    ok: true,
    order: {
      id,
      createdAt,
      status,
      clientName,
      clientPhone,
      deliveryType,
      clientAddress,
      orderDate,
      orderTime: /^\d{2}:\d{2}$/.test(orderTime) ? orderTime : "",
      paymentMethod,
      items,
      itemsSummary: itemsText,
      total: Number(total.toFixed(2)),
      notes,
      origin
    }
  };
}

export function normalizeOrderForResponse(doc) {
  const o = doc && typeof doc === "object" ? doc : {};
  const id = String(o.id || o.ID || "");
  const createdAt = String(o.createdAt || o.CriadoEm || "");
  const status = String(o.status || o.Status || "Novo");
  const clientName = String(o.clientName || o.Cliente || "");
  const clientPhone = String(o.clientPhone || o.Telefone || "");
  const deliveryType = String(o.deliveryType || o.TipoEntrega || "Retirada");
  const clientAddress = String(o.clientAddress || o.Endereco || "");
  const orderDate = String(o.orderDate || o.DataEncomenda || "");
  const orderTime = String(o.orderTime || o.Horario || "");
  const paymentMethod = String(o.paymentMethod || o.Pagamento || "PIX");
  const items = Array.isArray(o.items) ? o.items : [];
  const itemsSummary = String(
    o.itemsSummary ||
    o.ItensResumo ||
    (items.length ? items.map(i => `${i.qty || 1}x ${i.name || ""}${i.size ? ` (${i.size})` : ""}`).join("; ") : "")
  );
  const total = Number(o.total != null ? o.total : o.Total) || 0;
  const notes = String(o.notes || o.Observacoes || "");
  const origin = String(o.origin || o.Origem || "Cardápio Web");

  return {
    id,
    createdAt,
    status,
    clientName,
    clientPhone,
    deliveryType,
    clientAddress,
    orderDate,
    orderTime,
    paymentMethod,
    items,
    itemsSummary,
    total,
    notes,
    origin,
    // Legacy keys expected by admin.html & backup JSON v1.0
    ID: id,
    CriadoEm: createdAt,
    Status: status,
    Cliente: clientName,
    Telefone: clientPhone,
    TipoEntrega: deliveryType,
    Endereco: clientAddress,
    DataEncomenda: orderDate,
    Horario: orderTime,
    Pagamento: paymentMethod,
    ItensResumo: itemsSummary,
    Total: total,
    Observacoes: notes,
    Origem: origin
  };
}

export function normalizeOrderForImport(raw, nowDate = new Date()) {
  if (!raw || typeof raw !== "object") return null;
  const idRaw = sanitizeText(raw.id ?? raw.ID, 40);
  const id = isValidOrderId(idRaw) ? idRaw : generateOrderId(nowDate);
  const rawCreated = raw.createdAt ?? raw.CriadoEm;
  const createdAt = rawCreated && !Number.isNaN(Date.parse(rawCreated))
    ? new Date(rawCreated).toISOString()
    : nowDate.toISOString();
  const statusRaw = sanitizeText(raw.status ?? raw.Status, 30);
  const status = VALID_STATUSES.includes(statusRaw) ? statusRaw : "Novo";
  const clientName = sanitizeText(raw.clientName ?? raw.Cliente, 120);
  const clientPhone = sanitizeText(raw.clientPhone ?? raw.Telefone, 40);
  const rawDeliv = sanitizeText(raw.deliveryType ?? raw.TipoEntrega, 20);
  const deliveryType = VALID_DELIVERY_TYPES.includes(rawDeliv) ? rawDeliv : "Retirada";
  const clientAddress = sanitizeText(raw.clientAddress ?? raw.Endereco, 300);
  const orderDate = sanitizeText(raw.orderDate ?? raw.DataEncomenda, 20);
  const orderTime = sanitizeText(raw.orderTime ?? raw.Horario, 10);
  const rawPay = sanitizeText(raw.paymentMethod ?? raw.Pagamento, 40);
  const paymentMethod = VALID_PAYMENT_METHODS.includes(rawPay) ? rawPay : "PIX";
  const items = Array.isArray(raw.items)
    ? raw.items.slice(0, 50).map(it => {
        const q = Number(it?.qty);
        const pr = Number(it?.price);
        return {
          id: sanitizeText(it?.id, 60),
          name: sanitizeText(it?.name, 200),
          size: sanitizeText(it?.size, 30),
          qty: Number.isFinite(q) ? Math.max(1, Math.min(100, Math.round(q))) : 1,
          price: Number.isFinite(pr) ? Math.max(0, Math.min(100000, Number(pr.toFixed(2)))) : 0
        };
      })
    : [];
  const itemsSummary = sanitizeText(
    raw.itemsSummary ?? raw.ItensResumo ?? (items.length ? items.map(i => `${i.qty}x ${i.name} (${i.size})`).join("; ") : ""),
    1500
  );
  const rawTotal = Number(raw.total != null ? raw.total : raw.Total);
  const total = Number.isFinite(rawTotal) ? Math.max(0, Math.min(1000000, rawTotal)) : 0;
  const notes = sanitizeText(raw.notes ?? raw.Observacoes, 1000);
  const origin = sanitizeText(raw.origin ?? raw.Origem, 80) || "Cardápio Web";

  return {
    id,
    createdAt,
    status,
    clientName,
    clientPhone,
    deliveryType,
    clientAddress,
    orderDate,
    orderTime,
    paymentMethod,
    items,
    itemsSummary,
    total: Number(total.toFixed(2)),
    notes,
    origin
  };
}

export function normalizeLogForResponse(doc) {
  const l = doc && typeof doc === "object" ? doc : {};
  const timestamp = String(l.timestamp || l.Timestamp || "");
  const actor = String(l.actor || l.Ator || "");
  const action = String(l.action || l.Acao || "");
  const entity = String(l.entity || l.Entidade || "");
  const entityId = String(l.entityId || l.EntidadeID || "");
  const details = String(l.details || l.Detalhes || "");
  return {
    timestamp,
    actor,
    action,
    entity,
    entityId,
    details,
    // Legacy keys expected by admin.html & backup JSON v1.0
    Timestamp: timestamp,
    Ator: actor,
    Acao: action,
    Entidade: entity,
    EntidadeID: entityId,
    Detalhes: details
  };
}

export function normalizeLogForImport(raw) {
  if (!raw || typeof raw !== "object") return null;
  const rawTs = raw.timestamp ?? raw.Timestamp;
  const timestamp = rawTs && !Number.isNaN(Date.parse(rawTs))
    ? new Date(rawTs).toISOString()
    : new Date().toISOString();
  const actor = sanitizeText(raw.actor ?? raw.Ator, 120) || "Admin";
  const action = sanitizeText(raw.action ?? raw.Acao, 80) || "REGISTRO";
  const entity = sanitizeText(raw.entity ?? raw.Entidade, 80) || "Sistema";
  const entityId = sanitizeText(raw.entityId ?? raw.EntidadeID, 80);
  const details = sanitizeText(raw.details ?? raw.Detalhes, 2000);
  const docId = crypto
    .createHash("sha256")
    .update(`${timestamp}|${actor}|${action}|${entity}|${entityId}|${details}`)
    .digest("hex")
    .slice(0, 32);

  return {
    docId: `imp_${docId}`,
    data: { timestamp, actor, action, entity, entityId, details }
  };
}

export function toAppsScriptOrderPayload(order) {
  const n = normalizeOrderForResponse(order);
  return {
    id: n.id,
    createdAt: n.createdAt,
    status: n.status,
    clientName: n.clientName,
    clientPhone: n.clientPhone,
    deliveryType: n.deliveryType,
    clientAddress: n.clientAddress,
    orderDate: n.orderDate,
    orderTime: n.orderTime,
    paymentMethod: n.paymentMethod,
    items: n.items.map(it => ({
      id: it.id,
      name: it.name,
      size: it.size,
      qty: it.qty,
      price: it.price
    })),
    ItensResumo: n.itemsSummary,
    total: n.total,
    notes: n.notes,
    origin: n.origin
  };
}

export function sanitizeMenuItem(raw) {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Item de cardápio inválido." };
  }
  const id = sanitizeText(raw.id, 60);
  if (!BASE_PRODUCTS_BY_ID.has(id)) {
    return { ok: false, error: `Produto desconhecido: ${id}` };
  }
  const parsePrice = v => {
    if (v === null || v === "" || v === undefined) return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 10000) return NaN;
    return Number(n.toFixed(2));
  };
  const Peq = parsePrice(raw.Peq);
  const Med = parsePrice(raw.Med);
  const Gde = parsePrice(raw.Gde);
  if (Number.isNaN(Peq) || Number.isNaN(Med) || Number.isNaN(Gde)) {
    return { ok: false, error: "Preços inválidos. Use números positivos ou vazio." };
  }
  return {
    ok: true,
    item: {
      id,
      ativo: raw.ativo !== false,
      Peq,
      Med,
      Gde
    }
  };
}

export function sanitizeMenuOverridesMap(raw) {
  const result = {};
  if (!raw || typeof raw !== "object") return result;
  for (const [k, v] of Object.entries(raw)) {
    const res = sanitizeMenuItem({ ...(v && typeof v === "object" ? v : {}), id: k });
    if (res.ok) result[k] = res.item;
  }
  return result;
}

export function sanitizeSchedule(raw) {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Configuração de horários inválida." };
  }

  const rawWindows = Array.isArray(raw.windows) ? raw.windows.slice(0, 50) : [];
  const windows = [];
  for (const w of rawWindows) {
    if (!w || typeof w !== "object") continue;
    const start = sanitizeText(w.start, 40);
    if (!start || Number.isNaN(Date.parse(start))) continue;
    const endRaw = w.end ? sanitizeText(w.end, 40) : null;
    const end = endRaw && !Number.isNaN(Date.parse(endRaw)) ? endRaw : null;
    const title = sanitizeText(w.title, 120) || "Encomendas Pausadas";
    const message = sanitizeText(w.message, 600);
    const shortBanner = sanitizeText(w.shortBanner, 240) || (title + (message ? " — " + message.slice(0, 110) : ""));
    windows.push({ start, end, title, shortBanner, message });
  }

  const rawNotices = Array.isArray(raw.upcomingNotices) ? raw.upcomingNotices.slice(0, 30) : [];
  const upcomingNotices = [];
  for (const n of rawNotices) {
    if (!n || typeof n !== "object") continue;
    const message = sanitizeText(n.message, 500);
    if (!message) continue;
    const startRaw = n.start ? sanitizeText(n.start, 40) : null;
    const endRaw = n.end ? sanitizeText(n.end, 40) : null;
    upcomingNotices.push({
      start: startRaw && !Number.isNaN(Date.parse(startRaw)) ? startRaw : null,
      end: endRaw && !Number.isNaN(Date.parse(endRaw)) ? endRaw : null,
      message
    });
  }

  const rawWeekly = raw.weekly && typeof raw.weekly === "object" ? raw.weekly : {};
  const rawDays = rawWeekly.days && typeof rawWeekly.days === "object" ? rawWeekly.days : {};
  const days = {};
  for (let i = 0; i < 7; i++) {
    const d = rawDays[i] || rawDays[String(i)] || {};
    const start = sanitizeText(d.start, 5);
    const end = sanitizeText(d.end, 5);
    days[String(i)] = {
      active: Boolean(d.active),
      start: /^\d{2}:\d{2}$/.test(start) ? start : "09:00",
      end: /^\d{2}:\d{2}$/.test(end) ? end : (i === 6 ? "14:00" : "18:00")
    };
  }

  return {
    ok: true,
    orderSchedule: {
      enabled: raw.enabled !== false,
      windows,
      upcomingNotices,
      weekly: {
        enabled: Boolean(rawWeekly.enabled),
        days,
        closedTitle: sanitizeText(rawWeekly.closedTitle, 120) || "Fora do Horário de Encomendas",
        closedMessage: sanitizeText(rawWeekly.closedMessage, 500) || "No momento estamos fora do nosso horário de recebimento de encomendas."
      }
    }
  };
}

export function sanitizeRecipes(raw) {
  if (!Array.isArray(raw) || raw.length > 100) {
    return { ok: false, error: "Lista de fichas de precificação inválida." };
  }
  const recipes = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const id = sanitizeText(r.id, 60) || `r-${Date.now()}-${recipes.length}`;
    const name = sanitizeText(r.name, 120) || "Torta sem nome";
    const ingredients = Array.isArray(r.ingredients)
      ? r.ingredients.slice(0, 100).map(i => ({
          name: sanitizeText(i?.name, 120),
          quantity: Number.isFinite(Number(i?.quantity)) ? Math.max(0, Math.min(100000, Number(i.quantity))) : 0,
          unit_price: Number.isFinite(Number(i?.unit_price)) ? Math.max(0, Math.min(100000, Number(i.unit_price))) : 0
        })).filter(i => i.name || i.quantity > 0)
      : [];
    const safeNum = (v, min = 0, max = 100000, def = 0) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return def;
      return Math.max(min, Math.min(max, n));
    };
    const item = {
      id,
      name,
      yield_count: Math.max(1, Math.round(safeNum(r.yield_count, 1, 1000, 1))),
      packaging_cost: safeNum(r.packaging_cost, 0, 10000, 0),
      labor_cost: safeNum(r.labor_cost, 0, 10000, 0),
      fixed_overhead_cost: safeNum(r.fixed_overhead_cost, 0, 10000, 0),
      loss_pct: safeNum(r.loss_pct, 0, 90, 0),
      fees_pct: safeNum(r.fees_pct, 0, 90, 0),
      target_profit_pct: safeNum(r.target_profit_pct, 0, 90, 20),
      ingredients
    };
    if (r.product_id && BASE_PRODUCTS_BY_ID.has(String(r.product_id))) {
      item.product_id = String(r.product_id);
    }
    if (r.ref_size && ["Peq", "Med", "Gde"].includes(String(r.ref_size))) {
      item.ref_size = String(r.ref_size);
    }
    recipes.push(item);
  }
  return { ok: true, recipes };
}

export const RECIPE_DEFAULT_PRODUCT_MAP = {
  "r-limao": "doce-limao",
  "r-maracuja": "doce-maracuja",
  "r-alho-poro": "salgada-alho-poro",
  "r-brocolis": "salgada-brocolis",
  "r-frango": "salgada-frango",
  "r-maca": "doce-maca",
  "r-pistache": "doce-pistache",
  "r-frutas-vermelhas": "doce-frutverm"
};

function normRecipeStr(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function migrateLegacyRecipes(list) {
  const clone = v => JSON.parse(JSON.stringify(v));
  if (!Array.isArray(list) || !list.length) {
    return { recipes: clone(DEFAULT_RECIPES), changed: true };
  }
  const defLimao = DEFAULT_RECIPES.find(x => x.id === "r-limao");
  const defMaracuja = DEFAULT_RECIPES.find(x => x.id === "r-maracuja");
  const defAlhoPoro = DEFAULT_RECIPES.find(x => x.id === "r-alho-poro");
  const defBrocolis = DEFAULT_RECIPES.find(x => x.id === "r-brocolis");

  const hasLimao = list.some(x => x && x.id === "r-limao");
  const hasMaracuja = list.some(x => x && x.id === "r-maracuja");
  const hasAlhoPoro = list.some(x => x && x.id === "r-alho-poro");
  const hasBrocolis = list.some(x => x && x.id === "r-brocolis");

  const out = [];
  let changed = false;

  for (const raw of list) {
    if (!raw || typeof raw !== "object") {
      changed = true;
      continue;
    }
    if (raw.id === "r-limao-maracuja") {
      changed = true;
      const baseFields = {
        yield_count: raw.yield_count ?? defLimao.yield_count,
        packaging_cost: raw.packaging_cost ?? defLimao.packaging_cost,
        labor_cost: raw.labor_cost ?? defLimao.labor_cost,
        fixed_overhead_cost: raw.fixed_overhead_cost ?? defLimao.fixed_overhead_cost,
        loss_pct: raw.loss_pct ?? defLimao.loss_pct,
        fees_pct: raw.fees_pct ?? defLimao.fees_pct,
        target_profit_pct: raw.target_profit_pct ?? defLimao.target_profit_pct
      };
      if (raw.ref_size) baseFields.ref_size = raw.ref_size;

      const rawIngs = Array.isArray(raw.ingredients) && raw.ingredients.length
        ? clone(raw.ingredients)
        : clone(defLimao.ingredients);

      if (!hasLimao && !out.some(x => x.id === "r-limao")) {
        out.push({
          id: "r-limao",
          name: "Torta de Limão",
          product_id: "doce-limao",
          ...baseFields,
          ingredients: clone(rawIngs)
        });
      }
      if (!hasMaracuja && !out.some(x => x.id === "r-maracuja")) {
        const alreadyHasMaracujaIng = rawIngs.some(ing => normRecipeStr(ing?.name).includes("maracuja"));
        const maracujaIngs = [];
        let replaced = false;
        for (const ing of rawIngs) {
          const nm = normRecipeStr(ing?.name);
          if (nm.includes("limao")) {
            if (!alreadyHasMaracujaIng && !replaced) {
              maracujaIngs.push({ name: "Maracujá", quantity: 450, unit_price: 10 });
              replaced = true;
            }
          } else {
            maracujaIngs.push(clone(ing));
          }
        }
        if (!alreadyHasMaracujaIng && !replaced) {
          maracujaIngs.push({ name: "Maracujá", quantity: 450, unit_price: 10 });
        }
        out.push({
          id: "r-maracuja",
          name: "Torta de Maracujá",
          product_id: "doce-maracuja",
          ...baseFields,
          ingredients: maracujaIngs
        });
      }
      continue;
    }
    if (raw.id === "r-alho-brocolis") {
      changed = true;
      if (!hasAlhoPoro && defAlhoPoro && !out.some(x => x.id === "r-alho-poro")) {
        out.push(clone(defAlhoPoro));
      }
      if (!hasBrocolis && defBrocolis && !out.some(x => x.id === "r-brocolis")) {
        out.push(clone(defBrocolis));
      }
      continue;
    }
    const item = clone(raw);
    if (!item.product_id && RECIPE_DEFAULT_PRODUCT_MAP[item.id]) {
      item.product_id = RECIPE_DEFAULT_PRODUCT_MAP[item.id];
      changed = true;
    }
    out.push(item);
  }

  if (!out.length) {
    return { recipes: clone(DEFAULT_RECIPES), changed: true };
  }
  return { recipes: out, changed };
}
