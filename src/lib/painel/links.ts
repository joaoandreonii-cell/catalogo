/**
 * Onde ver as implantações do site na Cloudflare (spec §9.5, passo 6: "a publicação não entrou no ar"). A fase 6, que
 * conhece a conta e o projeto, define `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` no build; até lá vale o painel geral da Cloudflare.
 */
export const URL_DAS_IMPLANTACOES = process.env.NEXT_PUBLIC_URL_DAS_IMPLANTACOES || 'https://dash.cloudflare.com/';
