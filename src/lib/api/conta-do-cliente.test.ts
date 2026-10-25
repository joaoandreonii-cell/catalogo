import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { guardarCodigo } from './acesso-no-banco';
import { alterarCliente, mudarSituacao, obterCliente } from './clientes-no-banco';
import { tratarApi } from './roteador';
import { pedido } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const NOVO = outroCliente({ email: 'novo@petexemplo.com.br' });

/** Pede o código do cadastro, lê no e-mail e manda o formulário. */
async function pedirCadastro(amb: Awaited<ReturnType<typeof criarAmbienteDoCliente>>, dados = NOVO, extras: Record<string, unknown> = {}) {
  await amb.pedirCodigo(dados.email, 'cadastro');
  const codigo = await amb.ultimoCodigo(dados.email.trim().toLowerCase());
  return amb.chamar('cadastro', { dados, codigo, aceite: true, ...extras });
}

describe('pedir cadastro', () => {
  it('com o código certo, o pedido fica pendente, com o e-mail confirmado, e a loja recebe o aviso', async () => {
    const amb = await criarAmbienteDoCliente();
    const r = await pedirCadastro(amb);
    expect([r.status, r.corpo]).toEqual([201, { situacao: 'pendente' }]);
    const [guardado] = amb.banco.ler<{ situacao: string; categoria: string | null; email_confirmado_em: number | null }>('SELECT situacao, categoria, email_confirmado_em FROM clientes');
    expect([guardado.situacao, guardado.categoria, guardado.email_confirmado_em !== null]).toEqual(['pendente', null, true]);
    await amb.terminarAdiadas();
    expect(amb.resend.enviados().at(-1)).toMatchObject({ to: ['loja@loja.test'], subject: 'Novo pedido de cadastro: Pet Shop Exemplo Ltda' });
  });

  it('sem o aceite da Política, com dados inválidos ou com o código errado, nada é guardado', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await pedirCadastro(amb, NOVO, { aceite: false })).corpo.mensagem).toBe('Marque que leu a Política de Privacidade e concorda com o uso dos dados.');
    expect((await pedirCadastro(amb, { ...NOVO, cep: '1' })).corpo.mensagem).toBe('CEP: CEP inválido: são 8 números.');
    expect((await amb.chamar('cadastro', { dados: NOVO, codigo: '000000', aceite: true })).corpo.erro).toMatch(/^codigo-/);
    expect(amb.banco.ler('SELECT * FROM clientes')).toEqual([]);
  });

  it('o código de entrar não confirma um cadastro', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }));
    await amb.pedirCodigo('outro@x.com.br');
    const codigo = await amb.ultimoCodigo('outro@x.com.br');
    const r = await amb.chamar('cadastro', { dados: outroCliente({ email: 'outro@x.com.br' }), codigo, aceite: true });
    expect([r.status, r.corpo.erro]).toEqual([400, 'codigo-invalido']);
  });

  it('e-mail que já tem cadastro ou pedido em análise: só depois do código certo a tela fica sabendo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('ativo');
    const r = await pedirCadastro(amb, CLIENTE_VALIDO);
    expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([409, 'ja-cadastrado', 'Este e-mail já tem cadastro. Entre com ele.']);
    await pedirCadastro(amb);
    const deNovo = await pedirCadastro(amb);
    expect([deNovo.status, deNovo.corpo.erro]).toEqual([409, 'cadastro-em-analise']);
    expect((await amb.chamar('cadastro', { dados: CLIENTE_VALIDO, codigo: '123456', aceite: true })).corpo.erro).toMatch(/^codigo-/);
  });
});

describe('minha conta', () => {
  it('sem sessão, 401; com a sessão do painel no lugar, também 401', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.chamar('conta')).status).toBe(401);
    const painel = await amb.cookieAberto();
    const r = await tratarApi(pedido('/api/cliente/conta', { metodo: 'GET', cookie: painel }), amb.deps);
    expect([r.status, (await r.json()).mensagem]).toEqual([401, 'Entre com o seu e-mail para continuar.']);
  });

  it('o cookie do cliente não abre o painel', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await tratarApi(pedido('/api/clientes/lista', { metodo: 'GET', cookie: amb.cookie() }), amb.deps)).status).toBe(401);
    expect((await tratarApi(pedido('/api/estado', { metodo: 'GET', cookie: amb.cookie() }), amb.deps)).status).toBe(401);
  });

  it('com a sessão, mostra o nome e os dados, sem a categoria e sem cache', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('conta');
    expect([r.status, r.cabecalhos.get('cache-control')]).toEqual([200, 'no-store']);
    expect(r.corpo).toEqual({ nome: 'Boa Vista Agro', dados: cliente.dados, alteradoEm: cliente.alteradoEm });
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria|situacao/);
  });

  it('salvar muda os dados, menos o e-mail e o CNPJ, que só a loja muda', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('dados', { dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima', email: 'outro@x.com.br', cnpj: '11.444.777/0001-61' }, alteradoEm: cliente.alteradoEm });
    expect(r.status).toBe(200);
    expect(r.corpo.dados).toMatchObject({ contato: 'Ana Lima', email: EMAIL, cnpj: '11222333000181' });
    expect((await obterCliente(amb.banco, cliente.id))?.categoria).toBe('lojista');
  });

  it('se a loja mudou o cadastro depois que a tela abriu, 409 e nada é gravado por cima', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    amb.avancar(1000);
    await alterarCliente(amb.banco, cliente.id, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'atacado', amb.deps.agora(), Date.parse(cliente.alteradoEm));
    const r = await amb.chamar('dados', { dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, alteradoEm: cliente.alteradoEm });
    expect([r.status, r.corpo.mensagem]).toEqual([409, 'Os seus dados mudaram em outra tela. Recarregue a página para ver os dados de agora.']);
    expect((await obterCliente(amb.banco, cliente.id))?.dados).toMatchObject({ cidade: 'Joaçaba', contato: 'Maria Souza' });
    expect((await amb.chamar('dados', { dados: CLIENTE_VALIDO })).status).toBe(400);
  });

  it('bloquear pelo painel derruba a sessão na hora; excluir a própria conta apaga tudo e o cookie', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    expect((await amb.chamar('conta')).status).toBe(401);
    await mudarSituacao(amb.banco, cliente.id, 'bloqueado', 'ativo', null, amb.deps.agora());
    await amb.entrarComo(EMAIL);
    await guardarCodigo(amb.banco, EMAIL, 'entrar', 'x', amb.deps.agora());
    const r = await amb.chamar('excluir', {});
    expect([r.status, r.cabecalhos.get('set-cookie')?.startsWith('pc_cliente=;')]).toEqual([204, true]);
    expect([amb.banco.ler('SELECT * FROM clientes'), amb.banco.ler('SELECT * FROM sessoes'), amb.banco.ler('SELECT * FROM codigos')]).toEqual([[], [], []]);
  });

  it('sem o banco (prévias), a conta diz o que falta configurar', async () => {
    const amb = await criarAmbienteDoCliente({ DB: undefined });
    expect((await amb.chamar('conta')).corpo).toMatchObject({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' });
  });
});
