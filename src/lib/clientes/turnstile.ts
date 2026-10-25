/**
 * A chave pública do Turnstile que liga o "Entrar" do site (spec da fase 8, §7.12). Esta chave de mentira só existe no build
 * dos testes e no painel local: com ela, a página não carrega o script da Cloudflare e entrega o token de mentira, que só o
 * Turnstile de mentira da API aceita. No ar, a chave é a de verdade, cadastrada pelo João na Cloudflare.
 */
export const CHAVE_DO_TURNSTILE_DE_TESTE = 'teste-local';
export const TOKEN_DO_TURNSTILE_DE_TESTE = 'turnstile-ok';
