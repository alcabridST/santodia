// Configuração central pública do Santo Dia (Cardápio + Área Admin + Marketing)
// A comunicação com o backend e o espelhamento com o Google Sheets ficam no servidor (Cloud Run).
window.SANTO_DIA_CONFIG = {
  WHATSAPP_NUMBER: "5514998026859",

  // URL pública do Apps Script usada apenas como fallback (GitHub Pages ou indisponibilidade do Cloud Run).
  // Ações administrativas continuam protegidas por PIN no servidor Cloud Run.
  FALLBACK_APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzkuAIG3X-o4cjEgfm__EbZDzUVrne15NmM6ZVIWGftgqOVhLxQbY_TK0jJ6q-XgrqL/exec",

  // GOOGLE ADS (opcional — preencha quando ativar campanhas pagas)
  GOOGLE_ADS_ID: "",
  GOOGLE_ADS_CONVERSION_LABEL: "",
  GOOGLE_ADS_WHATSAPP_LABEL: "",

  // META PIXEL / META ADS (ativo gratuitamente no Gerenciador de Eventos da Meta)
  META_PIXEL_ID: "1558458399455672",

  // RESTRIÇÃO DE HORÁRIOS PARA ENCOMENDAS (Natal / Ano Novo — fallback inicial antes de carregar do servidor)
  ORDER_SCHEDULE_RESTRICTIONS: {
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
  }
};
