import type { BancoD1 } from './ambiente';
import { clienteDaLinha, COLUNAS_DO_CLIENTE, type LinhaDoCliente } from './clientes-no-banco';
import type { ClienteDoPainel } from './tipos';

/** A sessão dura 6 meses a partir da entrada, sem renovar sozinha (spec da fase 8, §7.4). O Chrome aceita cookies de até 400 dias. */
export const DURACAO_DA_SESSAO_MS = 183 * 24 * 60 * 60 * 1000;
/** O código vale 30 minutos e aceita 5 tentativas (spec §7.3). */
export const VALIDADE_DO_CODIGO_MS = 30 * 60 * 1000;
export const MAXIMO_DE_TENTATIVAS_DO_CODIGO = 5;
/** As tentativas contadas pelos limites contra abuso ficam um dia no banco (o maior limite é por dia). */
const GUARDA_DAS_TENTATIVAS_MS = 24 * 60 * 60 * 1000;

export type FinalidadeDoCodigo = 'entrar' | 'cadastro';
export type ConferenciaDoCodigo = 'certo' | 'errado' | 'esgotado' | 'inexistente';

/** Compara dois textos sem parar no primeiro caractere diferente: o tempo da resposta não diz quanto do código acertou. */
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  let diferenca = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diferenca |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diferenca === 0;
}

/**
 * Guarda a sessão nova pelo hash do token: o token em si só existe no cookie do cliente. Só nasce para um cliente ativo, na mesma
 * gravação: se a loja bloqueou nesse meio-tempo, nada é gravado (e a sessão não voltaria a valer no desbloqueio). Diz se gravou.
 */
export async function guardarSessao(db: BancoD1, hash: string, clienteId: number, agora: number): Promise<boolean> {
  const r = await db
    .prepare("INSERT INTO sessoes (hash, cliente_id, criada_em, expira_em) SELECT ?, id, ?, ? FROM clientes WHERE id = ? AND situacao = 'ativo'")
    .bind(hash, agora, agora + DURACAO_DA_SESSAO_MS, clienteId)
    .run();
  return r.meta.changes > 0;
}

/**
 * O cliente da sessão, consultado a cada chamada (spec §7.4): sessão vencida, cliente bloqueado, pendente ou excluído dão
 * `null` na hora.
 */
export async function clienteDaSessao(db: BancoD1, hash: string, agora: number): Promise<ClienteDoPainel | null> {
  const colunas = COLUNAS_DO_CLIENTE.split(', ').map((c) => `clientes.${c}`).join(', ');
  const linha = await db
    .prepare(`SELECT ${colunas} FROM sessoes JOIN clientes ON clientes.id = sessoes.cliente_id WHERE sessoes.hash = ? AND sessoes.expira_em > ? AND clientes.situacao = 'ativo'`)
    .bind(hash, agora)
    .first<LinhaDoCliente>();
  return linha ? clienteDaLinha(linha) : null;
}

export async function apagarSessao(db: BancoD1, hash: string): Promise<void> {
  await db.prepare('DELETE FROM sessoes WHERE hash = ?').bind(hash).run();
}

/** Um código novo para o e-mail e a finalidade: o anterior deixa de valer (spec §7.3), e as tentativas recomeçam. */
export async function guardarCodigo(db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, hmac: string, agora: number): Promise<void> {
  await db
    .prepare('INSERT OR REPLACE INTO codigos (email, finalidade, hmac, tentativas, expira_em) VALUES (?, ?, ?, 0, ?)')
    .bind(email, finalidade, hmac, agora + VALIDADE_DO_CODIGO_MS)
    .run();
}

/**
 * Confere o HMAC do código digitado. Cada palpite gasta uma tentativa ANTES de ser comparado, numa gravação só: pedidos ao mesmo
 * tempo não passam de 5 palpites, e um código certo enviado várias vezes ao mesmo tempo vale uma vez só. Certo apaga o código; a
 * quinta tentativa errada também apaga, e é preciso pedir outro. Vencido ou nunca pedido é "inexistente".
 */
export async function conferirCodigo(db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, hmac: string, agora: number): Promise<ConferenciaDoCodigo> {
  const apagar = () => db.prepare('DELETE FROM codigos WHERE email = ? AND finalidade = ?').bind(email, finalidade).run();
  const gasta = await db
    .prepare('UPDATE codigos SET tentativas = tentativas + 1 WHERE email = ? AND finalidade = ? AND tentativas < ? AND expira_em > ? RETURNING hmac, tentativas')
    .bind(email, finalidade, MAXIMO_DE_TENTATIVAS_DO_CODIGO, agora)
    .all<{ hmac: string; tentativas: number }>();
  const linha = gasta.results[0];
  if (!linha) {
    // Sem tentativa para gastar: não há código, ele venceu ou as 5 tentativas já foram.
    const atual = await db.prepare('SELECT tentativas, expira_em FROM codigos WHERE email = ? AND finalidade = ?').bind(email, finalidade).first<{ tentativas: number; expira_em: number }>();
    if (!atual) return 'inexistente';
    await apagar();
    return atual.expira_em <= agora ? 'inexistente' : 'esgotado';
  }
  if (iguaisEmTempoConstante(linha.hmac, hmac)) {
    // Quem apagou foi quem leva o "certo": um pedido que chegou junto, com o mesmo código, já não encontra a linha.
    const apagado = await db.prepare('DELETE FROM codigos WHERE email = ? AND finalidade = ? AND hmac = ?').bind(email, finalidade, linha.hmac).run();
    return apagado.meta.changes > 0 ? 'certo' : 'inexistente';
  }
  if (linha.tentativas >= MAXIMO_DE_TENTATIVAS_DO_CODIGO) {
    await apagar();
    return 'esgotado';
  }
  return 'errado';
}

/** Quantas vezes a chave (por exemplo `codigo-ip:<ip>`) apareceu desde o instante dado. */
export async function contarTentativas(db: BancoD1, chave: string, desde: number): Promise<number> {
  return (await db.prepare('SELECT count(*) AS n FROM tentativas WHERE chave = ? AND instante > ?').bind(chave, desde).first<{ n: number }>())?.n ?? 0;
}

export async function registrarTentativas(db: BancoD1, chaves: string[], agora: number): Promise<void> {
  if (chaves.length === 0) return;
  await db.batch(chaves.map((chave) => db.prepare('INSERT INTO tentativas (chave, instante) VALUES (?, ?)').bind(chave, agora)));
}

/** Apaga, aos poucos, o que venceu: códigos, sessões e tentativas antigas (spec §7.9). Roda junto dos pedidos de código. */
export async function faxinar(db: BancoD1, agora: number): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM codigos WHERE expira_em <= ?').bind(agora),
    db.prepare('DELETE FROM sessoes WHERE expira_em <= ?').bind(agora),
    db.prepare('DELETE FROM tentativas WHERE instante <= ?').bind(agora - GUARDA_DAS_TENTATIVAS_MS),
  ]);
}
