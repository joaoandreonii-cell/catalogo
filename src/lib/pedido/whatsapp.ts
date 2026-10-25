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

/** "554935552636" → "(49) 3555-2636"; "5549999998888" → "(49) 99999-8888". Outro formato volta como está. */
export function formatarWhatsapp(numero: string): string {
  const m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(numero);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : numero;
}
