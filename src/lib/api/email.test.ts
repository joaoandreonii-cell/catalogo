import { afterEach, describe, expect, it, vi } from 'vitest';
import { emailLigado, enviarEmail, URL_DO_RESEND, type Email } from './email';
import { criarAmbienteDeTeste } from './teste-api';
import { criarResendFalso } from './teste-email';

const EMAIL: Email = { para: 'maria@boavista.com.br', assunto: 'Assunto', texto: 'Texto', html: '<p>Texto</p>' };

/** `null` deixa o ambiente sem a chave do Resend. */
async function ambiente(chave: string | null = 'chave-de-teste') {
  const resend = criarResendFalso('chave-de-teste');
  const amb = await criarAmbienteDeTeste(chave === null ? {} : { RESEND_API_KEY: chave }, resend.fetch);
  return { ...amb, resend };
}

describe('enviarEmail', () => {
  afterEach(() => vi.restoreAllMocks());

  it('manda pelo Resend: do endereço da loja, para o cliente, com resposta para o e-mail da loja', async () => {
    const { deps, resend } = await ambiente();
    expect(await enviarEmail(deps, EMAIL)).toBe('enviado');
    expect(resend.enviados()).toEqual([
      { from: 'Loja de Teste <catalogo@pacce.com.br>', to: ['maria@boavista.com.br'], reply_to: 'loja@loja.test', subject: 'Assunto', text: 'Texto', html: '<p>Texto</p>' },
    ]);
  });

  it('sem a chave, não chama a rede e devolve "falhou"', async () => {
    const { deps } = await ambiente(null);
    const rede = vi.spyOn(deps, 'fetch');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await enviarEmail(deps, EMAIL)).toBe('falhou');
    expect(rede).not.toHaveBeenCalled();
    expect(emailLigado(deps.env)).toBe(false);
  });

  it('recusa do Resend, chave errada ou rede fora: "falhou", e o registro de erro não tem dado do cliente', async () => {
    const erros = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, resend } = await ambiente();
    resend.recusarAsProximas(1);
    expect(await enviarEmail(deps, EMAIL)).toBe('falhou');
    const errada = await ambiente('outra-chave');
    expect(await enviarEmail(errada.deps, EMAIL)).toBe('falhou');
    const semRede = await criarAmbienteDeTeste({ RESEND_API_KEY: 'x' }, () => Promise.reject(new TypeError('fetch failed')));
    expect(await enviarEmail(semRede.deps, EMAIL)).toBe('falhou');
    expect(erros.mock.calls.map((c) => String(c[0]))).toEqual([
      'E-mail não enviado: o Resend respondeu 429.',
      'E-mail não enviado: o Resend respondeu 401.',
      'E-mail não enviado: TypeError.',
    ]);
    expect(resend.enviados()).toEqual([]);
  });

  it('o nome da loja no remetente perde o que quebraria o endereço', async () => {
    const { deps, resend } = await ambiente();
    deps.loja = { ...deps.loja, nome: 'Loja "Boa" <Vista>' };
    await enviarEmail(deps, EMAIL);
    expect(resend.enviados()[0].from).toBe('Loja Boa Vista <catalogo@pacce.com.br>');
    expect(URL_DO_RESEND).toBe('https://api.resend.com/emails');
  });

  it('um nome da loja com vírgula, ponto e vírgula, parênteses ou ponto vai entre aspas, para o remetente continuar valendo', async () => {
    const { deps, resend } = await ambiente();
    for (const nome of ['Pacce, Coleiras', 'Pacce; Coleiras', 'Pacce (Capinzal)', 'Pacce Ltda.']) {
      deps.loja = { ...deps.loja, nome };
      await enviarEmail(deps, EMAIL);
    }
    expect(resend.enviados().map((e) => e.from)).toEqual([
      '"Pacce, Coleiras" <catalogo@pacce.com.br>',
      '"Pacce; Coleiras" <catalogo@pacce.com.br>',
      '"Pacce (Capinzal)" <catalogo@pacce.com.br>',
      '"Pacce Ltda." <catalogo@pacce.com.br>',
    ]);
  });
});
