import { describe, expect, it } from 'vitest';
import type { PedidoParaGravar } from '../api/tipos';
import { assinaturaDosItens, CHAVE_DOS_ENVIOS, criarArmazemDeEnvios, MAXIMO_DE_ENVIOS, VALIDADE_DO_ENVIO_PENDENTE_MS } from './envios';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

/** Um localStorage de mentira, com o texto guardado à mostra. */
function armazenamentoFalso() {
  const guardado = new Map<string, string>();
  const storage = {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
    removeItem: (chave: string) => void guardado.delete(chave),
  } as Storage;
  return { guardado, storage };
}

function criar() {
  const { guardado, storage } = armazenamentoFalso();
  let n = 0;
  const envios = criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
  return { envios, guardado, texto: () => guardado.get(CHAVE_DOS_ENVIOS) ?? '' };
}

describe('o que o site lembra dos envios para o histórico', () => {
  it('registra o envio como pendente, com um identificador novo, e guarda só os itens e as quantidades: nunca preço, valor nem categoria', () => {
    const { envios, texto } = criar();
    const envio = envios.registrar(EMAIL, [COLEIRA, CINTO], 'entregar na terça', AGORA);
    expect(envio).toEqual({ identificador: 'identificador-0001-0000', email: EMAIL, itens: [COLEIRA, CINTO], observacoes: 'entregar na terça', enviadoEm: AGORA, estado: 'pendente' });
    expect(Object.keys(JSON.parse(texto())[0]).sort()).toEqual(['email', 'enviadoEm', 'estado', 'identificador', 'itens', 'observacoes']);
    expect(texto()).not.toMatch(/R\$|preco|valor|total|centavos|categoria|lojista|atacado/i);
  });

  it('o mesmo pedido enviado de novo (mesmos itens e quantidades, em qualquer ordem) mantém o identificador, mesmo já gravado', () => {
    const { envios } = criar();
    const primeiro = envios.registrar(EMAIL, [COLEIRA, CINTO], 'a', AGORA);
    envios.marcarGravado(primeiro.identificador);
    const outraOrdem: PedidoParaGravar['itens'] = [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }, { produtoId: 'coleira-teste', quantidades: { 'n-03|azul': 5, 'n-02|preto': 10 } }];
    const segundo = envios.registrar(EMAIL, outraOrdem, 'b', AGORA + 60_000);
    expect([segundo.identificador, segundo.observacoes, segundo.enviadoEm, segundo.estado]).toEqual([primeiro.identificador, 'b', AGORA + 60_000, 'pendente']);
  });

  it('quando o pedido muda, o identificador é outro; o que já foi gravado do pedido antigo some, e o que ficou pendente continua', () => {
    const { envios } = criar();
    const gravado = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    envios.marcarGravado(gravado.identificador);
    const pendente = envios.registrar(EMAIL, [CINTO], '', AGORA);
    const maisQuantidade = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 7 } }], '', AGORA);
    expect(new Set([gravado.identificador, pendente.identificador, maisQuantidade.identificador]).size).toBe(3);
    // O gravado (coleira) saiu quando o cinto foi enviado; o cinto de 6, que não foi gravado, ainda espera uma nova tentativa.
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([pendente.identificador, maisQuantidade.identificador]);
    expect(envios.registrar(EMAIL, [COLEIRA], '', AGORA).identificador).not.toBe(gravado.identificador);
  });

  it('outra conta nunca reaproveita o identificador nem recebe os pendentes de quem enviou', () => {
    const { envios } = criar();
    const daBoaVista = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const daOutra = envios.registrar('outro@loja.com.br', [COLEIRA], '', AGORA);
    expect(daOutra.identificador).not.toBe(daBoaVista.identificador);
    expect(envios.pendentes('outro@loja.com.br', AGORA).map((e) => e.identificador)).toEqual([daOutra.identificador]);
    expect(envios.pendentes('ninguem@loja.com.br', AGORA)).toEqual([]);
  });

  it('só são pendentes os envios que ainda não foram gravados e têm menos de 24 horas; os vencidos são esquecidos', () => {
    const { envios, texto } = criar();
    const velho = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const novo = envios.registrar(EMAIL, [CINTO], '', AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1000);
    const gravado = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 9 } }], '', AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1000);
    envios.marcarGravado(gravado.identificador);
    expect(envios.pendentes(EMAIL, AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1).map((e) => e.identificador)).toEqual([velho.identificador, novo.identificador]);
    expect(envios.pendentes(EMAIL, AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS).map((e) => e.identificador)).toEqual([novo.identificador]);
    expect(texto()).not.toContain(velho.identificador);
  });

  it('marcar como gravado tira o envio dos pendentes e esquece as observações, mas guarda os itens para o reenvio não duplicar', () => {
    const { envios, texto } = criar();
    const envio = envios.registrar(EMAIL, [COLEIRA], 'dado pessoal na observação', AGORA);
    envios.marcarGravado(envio.identificador);
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
    expect(texto()).not.toContain('dado pessoal');
    expect(envios.registrar(EMAIL, [COLEIRA], '', AGORA).identificador).toBe(envio.identificador);
  });

  it('descartar tira um envio que nunca vai dar certo; "limpar pedido" tira os gravados e mantém os pendentes; sair apaga tudo', () => {
    const { envios, guardado } = criar();
    const a = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const b = envios.registrar(EMAIL, [CINTO], '', AGORA);
    envios.descartar(a.identificador);
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([b.identificador]);
    const c = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 8 } }], '', AGORA);
    envios.marcarGravado(c.identificador);
    envios.esquecerGravados();
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([b.identificador]);
    expect(envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 8 } }], '', AGORA).identificador).not.toBe(c.identificador);
    envios.apagarTudo();
    expect(guardado.has(CHAVE_DOS_ENVIOS)).toBe(false);
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
  });

  it('o envio já gravado também vence em 24 horas: o mesmo pedido refeito dias depois é outro pedido (e não grava por cima do antigo)', () => {
    const { envios, texto } = criar();
    const antigo = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    envios.marcarGravado(antigo.identificador);
    expect(envios.registrar(EMAIL, [COLEIRA], '', AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1000).identificador).toBe(antigo.identificador);
    envios.marcarGravado(antigo.identificador);
    const semana = envios.registrar(EMAIL, [COLEIRA], '', AGORA + 7 * VALIDADE_DO_ENVIO_PENDENTE_MS);
    expect(semana.identificador).not.toBe(antigo.identificador);
    expect(texto()).not.toContain(antigo.identificador);
  });

  it(`guarda no máximo ${MAXIMO_DE_ENVIOS} envios pendentes, os mais novos`, () => {
    const { envios } = criar();
    const feitos = Array.from({ length: MAXIMO_DE_ENVIOS + 2 }, (_, i) => envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: i + 1 } }], '', AGORA + i));
    const ficaram = envios.pendentes(EMAIL, AGORA + 10).map((e) => e.identificador);
    expect(ficaram).toEqual(feitos.slice(2).map((e) => e.identificador));
  });

  it('texto estragado ou com campos inválidos vira lista vazia, e um localStorage que falha não impede de lembrar na própria página', () => {
    const { envios, guardado } = criar();
    guardado.set(CHAVE_DOS_ENVIOS, '{não é json');
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
    guardado.set(CHAVE_DOS_ENVIOS, JSON.stringify([{ identificador: 'x', email: 7 }, null, 'texto', { identificador: 'identificador-0009-0000', email: EMAIL, itens: [COLEIRA], observacoes: '', enviadoEm: AGORA, estado: 'pendente' }]));
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual(['identificador-0009-0000']);

    const quebrado = criarArmazemDeEnvios(
      () => {
        throw new Error('modo privado');
      },
      () => 'identificador-memoria-00',
    );
    const envio = quebrado.registrar(EMAIL, [COLEIRA], '', AGORA);
    expect(quebrado.pendentes(EMAIL, AGORA)).toEqual([envio]);
  });

  it('a assinatura do pedido não depende da ordem dos produtos nem das células', () => {
    expect(assinaturaDosItens([COLEIRA, CINTO])).toBe(assinaturaDosItens([CINTO, { produtoId: 'coleira-teste', quantidades: { 'n-03|azul': 5, 'n-02|preto': 10 } }]));
    expect(assinaturaDosItens([COLEIRA])).not.toBe(assinaturaDosItens([{ ...COLEIRA, quantidades: { 'n-02|preto': 10, 'n-03|azul': 6 } }]));
  });
});
