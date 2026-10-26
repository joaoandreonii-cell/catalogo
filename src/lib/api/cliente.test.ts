import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { DURACAO_DA_SESSAO_MS, VALIDADE_DO_CODIGO_MS } from './acesso-no-banco';
import { mudarSituacao } from './clientes-no-banco';
import { criarD1Falso } from './teste-d1';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const HORA = 60 * 60 * 1000;

describe('pedir o código para entrar', () => {
  afterEach(() => vi.restoreAllMocks());

  it('o cliente ativo recebe "Seu código de acesso: 123 456"; a resposta é 204 e sem corpo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.pedirCodigo(' Compras@BoaVista.com.br ');
    expect([r.status, r.corpo, r.cabecalhos.get('cache-control')]).toEqual([204, null, 'no-store']);
    expect(await amb.ultimoCodigo(EMAIL)).toMatch(/^\d{6}$/);
    expect(amb.resend.enviados()[0].subject).toMatch(/^Seu código de acesso: \d{3} \d{3}$/);
    expect(amb.banco.ler<{ hmac: string }>('SELECT hmac FROM codigos')[0].hmac).toMatch(/^[0-9a-f]{64}$/);
  });

  it('pendente, bloqueado ou desconhecido: a mesma resposta e nenhum e-mail (não revela quem é cliente)', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('pendente');
    const bloqueado = await amb.cadastrar('ativo', outroCliente());
    await mudarSituacao(amb.banco, bloqueado.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    for (const email of [EMAIL, 'joao@petexemplo.com.br', 'ninguem@nada.com.br']) {
      const r = await amb.pedirCodigo(email);
      expect([email, r.status, r.corpo]).toEqual([email, 204, null]);
    }
    await amb.terminarAdiadas();
    expect(amb.resend.enviados()).toEqual([]);
  });

  it('digitar um código errado dá a mesma resposta para o cliente ativo e para quem não é cliente (nada de oráculo)', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.cadastrar('pendente', outroCliente());
    const respostas = [];
    for (const email of [EMAIL, 'joao@petexemplo.com.br', 'ninguem@nada.com.br']) {
      await amb.pedirCodigo(email);
      const r = await amb.chamar('entrar', { email, codigo: '000000' });
      respostas.push([r.status, r.corpo]);
    }
    expect(respostas[0][0]).toBe(400);
    expect(respostas[1]).toEqual(respostas[0]);
    expect(respostas[2]).toEqual(respostas[0]);
  });

  it('o pedido faz as mesmas consultas ao banco para o cliente ativo, o pendente e o desconhecido (o tempo não revela)', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.cadastrar('pendente', outroCliente());
    await amb.pedirCodigo('aquecer@nada.com.br');
    const consultas = [];
    for (const email of [EMAIL, 'joao@petexemplo.com.br', 'ninguem@nada.com.br']) {
      const antes = amb.banco.consultas();
      await amb.pedirCodigo(email);
      consultas.push(amb.banco.consultas() - antes);
    }
    expect(consultas[1]).toBe(consultas[0]);
    expect(consultas[2]).toBe(consultas[0]);
  });

  it('sem a verificação contra robôs, 403 e nada é contado nem enviado', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.chamar('codigo', { email: EMAIL, finalidade: 'entrar', turnstile: 'falso' });
    expect([r.status, r.corpo.erro]).toEqual([403, 'verificacao-falhou']);
    expect(r.corpo.mensagem).toBe('Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.');
    expect(amb.banco.ler('SELECT * FROM tentativas')).toEqual([]);
  });

  it('até 5 códigos por e-mail por hora; depois de uma hora, libera de novo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    for (let i = 0; i < 5; i++) expect((await amb.pedirCodigo(EMAIL)).status).toBe(204);
    const sexto = await amb.pedirCodigo(EMAIL);
    expect([sexto.status, sexto.corpo.mensagem]).toEqual([429, 'Muitos códigos pedidos para este e-mail. Espere uma hora e peça de novo.']);
    amb.avancar(HORA);
    expect((await amb.pedirCodigo(EMAIL)).status).toBe(204);
  });

  it('até 20 códigos por conexão por hora, para qualquer e-mail', async () => {
    const amb = await criarAmbienteDoCliente();
    for (let i = 0; i < 20; i++) expect((await amb.pedirCodigo(`pessoa${i}@x.com.br`, 'entrar', { ip: '1.2.3.4' })).status).toBe(204);
    expect((await amb.pedirCodigo('mais@x.com.br', 'entrar', { ip: '1.2.3.4' })).corpo.mensagem).toBe('Muitos códigos pedidos desta conexão. Espere uma hora e peça de novo.');
    expect((await amb.pedirCodigo('mais@x.com.br', 'entrar', { ip: '5.6.7.8' })).status).toBe(204);
  });

  it('e-mail inválido, finalidade desconhecida, sem Origin ou sem JSON: recusado', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.pedirCodigo('maria@')).corpo.mensagem).toBe('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
    expect((await amb.chamar('codigo', { email: EMAIL, finalidade: 'outra', turnstile: 'turnstile-ok' })).status).toBe(400);
    expect((await amb.pedirCodigo(EMAIL, 'entrar', { origem: 'https://outro.site' })).status).toBe(403);
    expect((await amb.pedirCodigo(EMAIL, 'entrar', { tipo: 'text/plain' })).status).toBe(415);
  });

  it('sem o banco, o segredo dos códigos ou o do Turnstile (prévias, ou antes de configurar), diz o que falta', async () => {
    for (const [falta, nome] of [['DB', 'DB'], ['CLIENTE_SEGREDO', 'CLIENTE_SEGREDO'], ['TURNSTILE_SECRET', 'TURNSTILE_SECRET']] as const) {
      const amb = await criarAmbienteDoCliente({ [falta]: undefined });
      const r = await amb.pedirCodigo(EMAIL);
      expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([500, 'configuracao', `Falta configurar na Cloudflare: ${nome}.`]);
    }
  });
});

describe('pedir o código do cadastro', () => {
  afterEach(() => vi.restoreAllMocks());

  it('vai para qualquer e-mail, com o assunto do cadastro, e conta no limite de 5 cadastros por conexão por dia', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.pedirCodigo('novo@cliente.com.br', 'cadastro')).status).toBe(204);
    expect(amb.resend.enviados()[0]).toMatchObject({ to: ['novo@cliente.com.br'], subject: expect.stringMatching(/^Código para confirmar o cadastro: \d{3} \d{3}$/) });
    for (let i = 0; i < 4; i++) await amb.pedirCodigo(`n${i}@cliente.com.br`, 'cadastro');
    const sexto = await amb.pedirCodigo('outro@cliente.com.br', 'cadastro');
    expect([sexto.status, sexto.corpo.mensagem]).toEqual([429, 'Muitos pedidos de cadastro desta conexão hoje. Tente amanhã ou fale com a loja pelo WhatsApp.']);
  });

  it('se o e-mail não sai, a resposta diz (502) para a pessoa tentar de novo', async () => {
    const amb = await criarAmbienteDoCliente();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    amb.resend.recusarAsProximas(1);
    const r = await amb.pedirCodigo('novo@cliente.com.br', 'cadastro');
    expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([
      502,
      'email-falhou',
      'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou fale com a loja pelo WhatsApp.',
    ]);
  });
});

describe('entrar com o código', () => {
  it('o código certo abre a sessão: o cookie pc_cliente vale 6 meses, só em /api, e o banco guarda só o hash', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.entrarComo(EMAIL);
    expect([r.status, r.corpo]).toEqual([200, { nome: 'Boa Vista Agro' }]);
    const cookie = r.cabecalhos.get('set-cookie')!;
    expect(cookie).toMatch(/^pc_cliente=[A-Za-z0-9_-]{43}; Max-Age=15811200; Path=\/api; HttpOnly; Secure; SameSite=Strict$/);
    expect(DURACAO_DA_SESSAO_MS / 1000).toBe(15_811_200);
    const [sessao] = amb.banco.ler<{ hash: string }>('SELECT hash FROM sessoes');
    expect(sessao.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(cookie).not.toContain(sessao.hash);
    expect(amb.banco.ler<{ email_confirmado_em: number | null }>('SELECT email_confirmado_em FROM clientes')[0].email_confirmado_em).not.toBeNull();
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/);
  });

  it('código errado diz para conferir; na quinta tentativa errada, nem o certo vale e é preciso pedir outro', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const certo = (await amb.ultimoCodigo(EMAIL))!;
    const errado = certo === '000000' ? '111111' : '000000';
    const erros = [];
    for (let i = 0; i < 5; i++) erros.push((await amb.chamar('entrar', { email: EMAIL, codigo: errado })).corpo);
    expect(erros.map((e) => e.erro)).toEqual(['codigo-incorreto', 'codigo-incorreto', 'codigo-incorreto', 'codigo-incorreto', 'codigo-invalido']);
    expect(erros[0].mensagem).toBe('Código incorreto. Confira o e-mail e digite de novo.');
    expect(erros[4].mensagem).toBe('Foram 5 tentativas erradas. Peça um código novo.');
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: certo })).corpo.mensagem).toBe('Este código não vale mais. Peça um código novo.');
    expect(amb.cookie()).toBe('');
  });

  it('o código vale 30 minutos e só uma vez; colado com espaço também vale', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const codigo = (await amb.ultimoCodigo(EMAIL))!;
    amb.avancar(VALIDADE_DO_CODIGO_MS);
    expect((await amb.chamar('entrar', { email: EMAIL, codigo })).corpo.erro).toBe('codigo-invalido');
    await amb.pedirCodigo(EMAIL);
    const novo = (await amb.ultimoCodigo(EMAIL))!;
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: `${novo.slice(0, 3)} ${novo.slice(3)}` })).status).toBe(200);
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: novo })).corpo.erro).toBe('codigo-invalido');
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: '12' })).corpo.mensagem).toBe('Digite os 6 números do código.');
  });

  it('bloqueado depois de pedir o código: o código não abre sessão', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const codigo = await amb.ultimoCodigo(EMAIL);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('entrar', { email: EMAIL, codigo });
    expect([r.status, r.corpo.erro]).toEqual([400, 'codigo-invalido']);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toEqual([]);
  });
});

describe('os limites com pedidos ao mesmo tempo (o D1 de verdade leva alguns milissegundos por consulta)', () => {
  it('12 pedidos de código ao mesmo tempo para um e-mail: no máximo 5 passam', async () => {
    const amb = await criarAmbienteDoCliente({ DB: criarD1Falso({ latencia: true }) });
    await amb.cadastrar();
    const respostas = await Promise.all(Array.from({ length: 12 }, () => amb.pedirCodigo(EMAIL)));
    expect(respostas.filter((r) => r.status === 204).length).toBeLessThanOrEqual(5);
    expect(respostas.filter((r) => r.status !== 204).every((r) => r.status === 429)).toBe(true);
  });

  it('25 pedidos ao mesmo tempo de uma conexão, para e-mails diferentes: no máximo 20 passam', async () => {
    const amb = await criarAmbienteDoCliente({ DB: criarD1Falso({ latencia: true }) });
    const respostas = await Promise.all(Array.from({ length: 25 }, (_, i) => amb.pedirCodigo(`pessoa${i}@x.com.br`, 'entrar', { ip: '1.2.3.4' })));
    expect(respostas.filter((r) => r.status === 204).length).toBeLessThanOrEqual(20);
  });
});

describe('a faxina também roda ao digitar o código', () => {
  it('o que venceu é apagado ao entrar e ao pedir o cadastro, sem esperar outro pedido de código', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    for (const [rota, corpo] of [['entrar', { email: EMAIL, codigo: '000000' }], ['cadastro', { dados: CLIENTE_VALIDO, codigo: '000000', aceite: true }]] as const) {
      await amb.pedirCodigo(EMAIL);
      amb.avancar(2 * 24 * HORA);
      expect(amb.banco.ler('SELECT * FROM tentativas').length).toBeGreaterThan(0);
      await amb.chamar(rota, corpo);
      expect([rota, amb.banco.ler('SELECT * FROM tentativas')]).toEqual([rota, []]);
    }
  });
});

describe('entrar de novo no mesmo navegador', () => {
  it('a sessão antiga daquele cookie é apagada: não sobram sessões órfãs', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const primeiro = amb.cookie();
    await amb.entrarComo(EMAIL);
    expect(amb.cookie()).not.toBe(primeiro);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toHaveLength(1);
  });

  it('a sessão de OUTRO navegador não é tocada', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    amb.trocarCookie('');
    await amb.entrarComo(EMAIL);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toHaveLength(2);
  });
});

describe('sair', () => {
  it('apaga a sessão no banco e o cookie; sem sessão, só apaga o cookie', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('sair', {});
    expect([r.status, r.cabecalhos.get('set-cookie')]).toEqual([204, 'pc_cliente=; Max-Age=0; Path=/api; HttpOnly; Secure; SameSite=Strict']);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toEqual([]);
    expect((await amb.chamar('sair', {})).status).toBe(204);
    expect((await (await criarAmbienteDoCliente({ DB: undefined })).chamar('sair', {})).status).toBe(204);
  });
});
