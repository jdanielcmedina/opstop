/** Commercial / support contact for OPSTOP */
export const WHATSAPP_E164 = '351929327538';
export const WHATSAPP_DISPLAY = '+351 929 327 538';
export const SUPPORT_EMAIL = 'contacto@opstop.org';

export const WIOT = {
  name: 'wiot — web & iot',
  short: 'developed by wiot — web & iot',
  url: 'https://wiot.pt',
  label: 'wiot.pt',
};

export function whatsappUrl(message) {
  const text = encodeURIComponent(message || '');
  return `https://wa.me/${WHATSAPP_E164}${text ? `?text=${text}` : ''}`;
}

export const WA_MSG = {
  premium:
    'Olá! Pretendo subscrever o opstop.org (plano Premium/Plus). O meu email de conta é: ',
  ads:
    'Olá! Pretendo fazer publicidade / parcerias no opstop.org. Podem enviar-me informações?',
  support:
    'Olá! Preciso de suporte relativamente à conta OPSTOP (opstop.org).',
};

export function premiumWhatsAppUrl(email = '') {
  const base = WA_MSG.premium;
  return whatsappUrl(email ? `${base}${email}` : `${base}(indicar email)`);
}

export function adsWhatsAppUrl() {
  return whatsappUrl(WA_MSG.ads);
}

export function supportWhatsAppUrl(email = '') {
  const base = WA_MSG.support;
  return whatsappUrl(email ? `${base} Email: ${email}` : base);
}
