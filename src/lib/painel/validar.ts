import { z } from 'zod';
import { LIMITE_ARQUIVOS, LIMITE_TEXTO_JSON, LIMITE_TOTAL_TEXTO } from '../api/limites';
import { esquemaCategoria, esquemaConfig, esquemaCor, esquemaLinha, esquemaProduto, type Conteudo } from '../conteudo/esquemas';
import { serializarJson } from '../conteudo/serializar';
import { validarConteudo, type Problema } from '../conteudo/validar';
import { CAMINHO_DOS_PRECOS, type Precos } from '../precos/esquema';
import { itensDePreco } from '../precos/itens';
import { atacadoMaiorQueLojista, textoDoAtacadoMaior } from '../precos/operacoes';
import type { Base } from './base';
import { avisosDePdf } from './limites-pdf';
import { caminhoDaFoto, conteudoDeTrabalho, itensAlterados, precosDeTrabalho, precosMudam, type ItemAlterado, type Rascunho } from './rascunho';

/** Um problema do que vai ser publicado, escrito para a pessoa e com o link da tela onde se corrige (spec §12). */
export type ProblemaDoPainel = { nivel: 'erro' | 'aviso'; onde: string; mensagem: string; href: string };

const ROTULO_CAMPO: Record<string, string> = {
  id: 'Id',
  nome: 'Nome',
  linha: 'Linha',
  categoria: 'Categoria',
  ordem: 'Ordem',
  ativo: 'Ativo',
  ref: 'REF geral',
  resumo: 'Resumo',
  descricao: 'Descrição',
  ficha: 'Ficha técnica',
  fotos: 'Fotos',
  grade: 'Grade',
  revisar: 'Revisão',
  principal: 'eixo principal',
  secundario: 'eixo secundário',
  indisponiveis: 'combinações indisponíveis',
  tipo: 'tipo',
  rotulo: 'rótulo',
  medida: 'medida',
  alt: 'texto alternativo',
  texto: 'legenda',
  pontos: 'pontos',
  arquivo: 'arquivo',
};

/** "ficha.0.valor" → "Ficha técnica, item 1, valor"; "fotos.0.pontos.1.x" → "Fotos, foto 1, ponto 2, x". */
function descreverCaminho(caminho: readonly PropertyKey[]): string {
  const partes: string[] = [];
  caminho.forEach((parte, i) => {
    if (typeof parte === 'number') {
      const anterior = caminho[i - 1];
      const nome = anterior === 'valores' ? 'valor' : anterior === 'ficha' ? 'item' : anterior === 'fotos' ? 'foto' : anterior === 'pontos' ? 'ponto' : 'item';
      partes.push(`${nome} ${parte + 1}`);
    } else if (parte !== 'valores' && !(parte === 'pontos' && typeof caminho[i + 1] === 'number')) {
      // "pontos" só aparece quando o problema é da lista inteira ("No máximo 6 pontos"); antes de "ponto 2" seria repetido.
      partes.push(ROTULO_CAMPO[String(parte)] ?? String(parte));
    }
  });
  return partes.join(', ');
}

const ROTULO_ARQUIVO = { 'config.json': 'Configurações', 'linhas.json': 'Linhas', 'categorias.json': 'Categorias', 'cores.json': 'Cores' } as const;
const TELA_ARQUIVO = { 'config.json': '/admin/configuracoes', 'linhas.json': '/admin/linhas', 'categorias.json': '/admin/linhas', 'cores.json': '/admin/cores' } as const;

const hrefDoProduto = (id: string, campo?: string) => `/admin/produto?id=${encodeURIComponent(id)}${campo ? `#campo-${campo}` : ''}`;

/** O campo do editor que a mensagem de uma regra do spec §6.4 menciona. */
function campoDaMensagem(mensagem: string): string | undefined {
  if (/^Foto/.test(mensagem)) return 'fotos';
  if (/^(Linha|Categoria|A categoria)/.test(mensagem)) return 'categoria';
  if (/eixo|Valor |Cor inexistente|Combinaç|Medida e referência/.test(mensagem)) return 'grade';
  if (/^Referência/.test(mensagem)) return 'ref';
  return undefined;
}

function deProblemaDoConteudo(p: Problema, c: Conteudo): ProblemaDoPainel {
  const [arquivo, campoZod] = p.caminho.split(' → ');
  const produto = /^produtos\/(.+)\.json$/.exec(arquivo);
  if (produto) {
    const id = produto[1];
    const nome = c.produtos.find((x) => x.id === id)?.nome || id;
    const topo = campoZod?.split('.')[0];
    return { nivel: p.nivel, onde: nome, mensagem: p.mensagem, href: hrefDoProduto(id, topo ?? campoDaMensagem(p.mensagem)) };
  }
  if (arquivo in ROTULO_ARQUIVO) {
    const chave = arquivo as keyof typeof ROTULO_ARQUIVO;
    return { nivel: p.nivel, onde: ROTULO_ARQUIVO[chave], mensagem: p.mensagem, href: TELA_ARQUIVO[chave] };
  }
  return { nivel: p.nivel, onde: 'Catálogo', mensagem: p.mensagem, href: '/admin' };
}

function problemasDeEsquema(c: Conteudo): ProblemaDoPainel[] {
  const achados: ProblemaDoPainel[] = [];
  for (const produto of c.produtos) {
    const resultado = esquemaProduto.safeParse(produto);
    if (resultado.success) continue;
    for (const issue of resultado.error.issues) {
      const campo = String(issue.path[0] ?? '');
      achados.push({
        nivel: 'erro',
        onde: produto.nome || produto.id,
        mensagem: `${descreverCaminho(issue.path)}: ${issue.message}`,
        href: hrefDoProduto(produto.id, campo || undefined),
      });
    }
  }
  const globais: [keyof typeof ROTULO_ARQUIVO, z.ZodType, unknown][] = [
    ['config.json', esquemaConfig, c.config],
    ['linhas.json', z.array(esquemaLinha), c.linhas],
    ['categorias.json', z.array(esquemaCategoria), c.categorias],
    ['cores.json', z.array(esquemaCor), c.cores],
  ];
  for (const [arquivo, esquema, dado] of globais) {
    const resultado = esquema.safeParse(dado);
    if (resultado.success) continue;
    for (const issue of resultado.error.issues) {
      const onde = issue.path.length > 0 ? `, ${descreverCaminho(issue.path)}` : '';
      achados.push({ nivel: 'erro', onde: ROTULO_ARQUIVO[arquivo], mensagem: `${ROTULO_ARQUIVO[arquivo]}${onde}: ${issue.message}`, href: TELA_ARQUIVO[arquivo] });
    }
  }
  return achados;
}

function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo, precos: Precos): ProblemaDoPainel[] {
  const achados: ProblemaDoPainel[] = [];
  const href = '/admin';
  if (itens.length > LIMITE_ARQUIVOS) {
    achados.push({ nivel: 'erro', onde: 'Publicação', mensagem: `São ${itens.length} arquivos de uma vez; o máximo é ${LIMITE_ARQUIVOS}. Publique em partes.`, href });
  }
  let total = 0;
  for (const item of itens) {
    if (item.tipo === 'foto' || item.acao === 'apagar') continue;
    let dado: unknown;
    if (item.tipo === 'produto') dado = r.produtos[item.caminho.slice('content/produtos/'.length, -'.json'.length)];
    else if (item.caminho === CAMINHO_DOS_PRECOS) dado = precos;
    else dado = c[item.caminho.slice('content/'.length, -'.json'.length) as 'cores'];
    const bytes = new TextEncoder().encode(serializarJson(dado)).length;
    total += bytes;
    if (bytes > LIMITE_TEXTO_JSON) achados.push({ nivel: 'erro', onde: item.rotulo, mensagem: `O arquivo tem ${Math.ceil(bytes / 1024)} KB; o máximo é ${LIMITE_TEXTO_JSON / 1024} KB.`, href });
  }
  if (total > LIMITE_TOTAL_TEXTO) {
    achados.push({ nivel: 'erro', onde: 'Publicação', mensagem: `Os textos somam ${Math.ceil(total / 1024)} KB; o máximo é ${LIMITE_TOTAL_TEXTO / 1024} KB. Publique em partes.`, href });
  }
  return achados;
}

/**
 * O aviso de Atacado maior que Lojista (um só, que nomeia os primeiros itens): só quando o rascunho mexe nos preços, como os avisos do PDF.
 * `globais.precos` sozinho não basta: um preço digitado num produto novo e excluído depois fica no rascunho (para desfazer), mas
 * `precos.json` não muda e não vai na publicação.
 */
function avisoDosPrecos(base: Base, r: Rascunho, c: Conteudo): ProblemaDoPainel[] {
  if (r.globais.precos === undefined || !precosMudam(base, r)) return [];
  const itens = atacadoMaiorQueLojista(precosDeTrabalho(base, r), itensDePreco(c));
  return itens.length === 0 ? [] : [{ nivel: 'aviso', onde: 'Preços', mensagem: textoDoAtacadoMaior(itens), href: '/admin/precos' }];
}

/**
 * Tudo o que impede (erro) ou merece atenção (aviso) no que o rascunho vai publicar: os esquemas e as regras do spec §6.4,
 * as mesmas do build, e os limites da API. A API só confere a forma do pedido, então esta é a defesa contra um conteúdo
 * que o build recusaria (e deixaria o site sem atualizar). Os avisos só cobrem o que o rascunho mexeu, para não repetir
 * o que já está publicado: "a revisar", referências repetidas e o que pode fazer o produto ocupar 2 páginas no PDF.
 */
export function validarTrabalho(base: Base, r: Rascunho): ProblemaDoPainel[] {
  const c = conteudoDeTrabalho(base, r);
  const itens = itensAlterados(base, r);
  const fotos = new Set([
    ...Object.keys(base.arquivos).filter((caminho) => caminho.startsWith('content/fotos/')).map((caminho) => caminho.slice('content/fotos/'.length)),
    ...Object.keys(r.fotos).filter((arquivo) => !(caminhoDaFoto(arquivo) in base.arquivos)),
  ]);

  const mexidos = new Set(itens.filter((i) => i.tipo === 'produto' && i.acao === 'gravar').map((i) => i.caminho.slice('content/produtos/'.length, -'.json'.length)));
  const regras = validarConteudo(c, fotos).filter((p) => {
    if (p.nivel === 'erro') return true;
    const arquivo = /^produtos\/(.+)\.json$/.exec(p.caminho)?.[1];
    if (arquivo) return mexidos.has(arquivo);
    return p.caminho === 'produtos' && [...mexidos].some((id) => p.mensagem.includes(id));
  });

  const doPdf: ProblemaDoPainel[] = c.produtos
    .filter((p) => mexidos.has(p.id))
    .flatMap((p) => avisosDePdf(p).map((a) => ({ nivel: 'aviso' as const, onde: p.nome || p.id, mensagem: a.mensagem, href: hrefDoProduto(p.id, a.campo === 'grade' ? 'grade' : a.campo) })));

  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c, precosDeTrabalho(base, r)), ...doPdf, ...avisoDosPrecos(base, r, c)];
  const vistos = new Set<string>();
  return todos.filter((p) => {
    const chave = `${p.nivel}|${p.onde}|${p.mensagem}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

export const temErro = (problemas: ProblemaDoPainel[]): boolean => problemas.some((p) => p.nivel === 'erro');
