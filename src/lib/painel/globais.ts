import { esquemaConfig, type Config, type Conteudo, type Cor, type Produto } from '../conteudo/esquemas';
import { ID_SORTIDAS } from '../grade/sortidas';
import type { Precos } from '../precos/esquema';
import { slugify, slugUnico } from '../texto/slug';
import type { Base } from './base';
import { conteudoDeTrabalho, definirGlobal, type ChaveGlobal, type Rascunho, type ValoresGlobais } from './rascunho';

/**
 * A alteração de um arquivo global (`linhas`, `categorias`, `cores` ou `config`) para `central.editar`: `mudar` recebe o valor
 * como o painel o mostra agora (o do rascunho, se já foi mexido) e o catálogo de trabalho inteiro, e devolve o valor novo.
 */
export function editarGlobal<K extends Exclude<ChaveGlobal, 'precos'>>(chave: K, mudar: (valor: Conteudo[K], conteudo: Conteudo) => Conteudo[K]) {
  return (rascunho: Rascunho, base: Base): Rascunho => {
    const conteudo = conteudoDeTrabalho(base, rascunho);
    return definirGlobal(rascunho, base, chave, mudar(conteudo[chave], conteudo) as ValoresGlobais[K]);
  };
}

/**
 * A alteração dos preços para `central.editar`. `mudar` recebe os preços do rascunho sem a poda (um preço de produto
 * excluído no rascunho continua lá e volta se a exclusão for desfeita) e o catálogo de trabalho.
 */
export function editarPrecos(mudar: (precos: Precos, conteudo: Conteudo) => Precos) {
  return (rascunho: Rascunho, base: Base): Rascunho =>
    definirGlobal(rascunho, base, 'precos', mudar(rascunho.globais.precos ?? base.precos, conteudoDeTrabalho(base, rascunho)));
}

/** `#RRGGBB` em maiúsculas a partir do que a pessoa digitou (com ou sem `#`, 3 ou 6 dígitos), ou `null` se não for uma cor. */
export function normalizarHex(texto: string): string | null {
  const digitos = texto.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(digitos)) return null;
  const inteiro = digitos.length === 3 ? [...digitos].map((d) => d + d).join('') : digitos;
  return `#${inteiro.toUpperCase()}`;
}

/** "Sortidas" não pode ser cor da paleta: o catálogo põe as Sortidas sozinho em todo produto com duas cores ou mais (spec da 7b, §3.2). */
export function nomeDeCorReservado(nome: string): boolean {
  return slugify(nome) === ID_SORTIDAS;
}

/** Uma cor nova. O id nasce do nome, ganha sufixo se já existe e não muda mais (os produtos citam a cor pelo id). */
export function novaCor(cores: readonly Cor[], { nome, hex }: { nome: string; hex: string }): Cor {
  return { id: slugUnico(slugify(nome) || 'cor', cores.map((c) => c.id)), nome: nome.trim(), hex };
}

/** Os produtos (inativos incluídos) que usam a cor em algum eixo de cor da grade: quem a cor não deixa excluir. */
export function usosDaCor(conteudo: Conteudo, cor: string): Produto[] {
  return conteudo.produtos.filter((p) => [p.grade.principal, p.grade.secundario].some((eixo) => eixo?.tipo === 'cor' && eixo.valores.some((v) => v.id === cor)));
}

/** O erro de cada campo da configuração, pelo caminho (`loja.whatsapp`, `catalogo.titulo`); vazio se está tudo certo. */
export function errosDaConfig(config: Config): Record<string, string> {
  const resultado = esquemaConfig.safeParse(config);
  if (resultado.success) return {};
  const erros: Record<string, string> = {};
  for (const problema of resultado.error.issues) erros[problema.path.join('.')] ??= problema.message;
  return erros;
}

/** Os produtos que podem ser o destaque da página inicial: os ativos, por nome. */
export function candidatosAoDestaque(conteudo: Conteudo): Produto[] {
  return conteudo.produtos.filter((p) => p.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
