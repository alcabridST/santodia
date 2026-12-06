// Configuração central do Santo Dia (Cardápio + Área Admin + Google Ads)
// Conectado à planilha "Santo Dia - Pedidos & Admin" via Google Apps Script.
window.SANTO_DIA_CONFIG = {
  WHATSAPP_NUMBER: "5514998026859",
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzkuAIG3X-o4cjEgfm__EbZDzUVrne15NmM6ZVIWGftgqOVhLxQbY_TK0jJ6q-XgrqL/exec",

  // GOOGLE ADS (preencha após criar sua conta e ação de conversão no Google Ads)
  // Exemplo: GOOGLE_ADS_ID: "AW-1234567890"
  GOOGLE_ADS_ID: "",
  // Rótulo da conversão principal (clique em "Finalizar Encomenda no WhatsApp")
  // Exemplo: GOOGLE_ADS_CONVERSION_LABEL: "AbCdEfGhIjKlMnOpQrSt"
  GOOGLE_ADS_CONVERSION_LABEL: "",
  // (Opcional) Rótulo da conversão secundária (clique no botão WhatsApp do cabeçalho)
  GOOGLE_ADS_WHATSAPP_LABEL: ""
};
