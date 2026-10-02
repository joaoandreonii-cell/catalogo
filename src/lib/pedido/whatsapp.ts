/**
 * Maior mensagem que vai inteira no link do WhatsApp (spec §8.7), contando o texto sem codificar. Valor inicial,
 * a validar em aparelhos reais: se o WhatsApp cortar mensagens menores, baixe aqui.
 */
export const LIMITE_MENSAGEM_WHATSAPP = 3000;

export function linkWhatsApp(numero: string, mensagem?: string): string {
  return mensagem ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${numero}`;
}

export function cabeNoLink(mensagem: string, limite = LIMITE_MENSAGEM_WHATSAPP): boolean {
  return mensagem.length <= limite;
}
