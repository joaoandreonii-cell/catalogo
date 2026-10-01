import type { Produto } from '../../src/lib/conteudo/esquemas';
import type { Curadoria, DadosRaspados, FotoAImportar, PlanoImportacao, ProdutoRaspado } from './tipos';

export function refDoSku(sku: string): string {
  return sku.replace(/PAI$/i, '');
}

export function limparDescricao(texto: string): string {
  let t = texto.replace(/\r\n?/g, '\n');
  const inicioGuia = t.search(/^[ \t]*(?:Guia de tamanhos|Tam\.\s*\d+\s*:)/im);
  if (inicioGuia >= 0) t = t.slice(0, inicioGuia);
  return t
    .replace(/conforoto/g, 'conforto')
    .replace(/([;:])(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g, '$1\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function montarProduto(
  id: string,
  bruto: ProdutoRaspado,
  ref: string | null,
  curadoria: Curadoria,
  gerarSufixo: () => string,
  fotos: FotoAImportar[],
): Produto {
  const cur = curadoria.produtos[id];
  if (!cur) throw new Error(`Produto sem curadoria: ${id}`);
  const categoria = curadoria.categorias.find((c) => c.id === cur.categoria);
  if (!categoria) throw new Error(`Categoria desconhecida na curadoria de ${id}: ${cur.categoria}`);
  const origem = bruto.imagens[0];
  if (!origem) throw new Error(`Produto sem foto no protótipo: ${id}`);
  const arquivo = `${id}-${gerarSufixo()}.jpg`;
  fotos.push({ origem, destino: arquivo });
  return {
    id,
    nome: cur.nome,
    linha: categoria.linha,
    categoria: categoria.id,
    ordem: cur.ordem,
    ativo: true,
    ref,
    resumo: cur.resumo,
    descricao: limparDescricao(bruto.descricao),
    ficha: cur.ficha,
    fotos: [{ arquivo, alt: cur.nome, pontos: cur.pontos ?? [] }],
    grade: cur.grade ?? { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: cur.revisar,
  };
}

export function planejarImportacao(
  dados: DadosRaspados,
  curadoria: Curadoria,
  gerarSufixo: () => string,
): PlanoImportacao {
  const fotos: FotoAImportar[] = [];
  const produtos: Produto[] = [];
  const grupos = new Map<string, ProdutoRaspado[]>();

  for (const bruto of dados.produtos) {
    const grupo = curadoria.agrupamentos.find((g) => bruto.slug.startsWith(g.prefixoSlug));
    if (grupo) {
      grupos.set(grupo.id, [...(grupos.get(grupo.id) ?? []), bruto]);
      continue;
    }
    produtos.push(montarProduto(bruto.slug, bruto, refDoSku(bruto.sku), curadoria, gerarSufixo, fotos));
  }

  for (const grupo of curadoria.agrupamentos) {
    const membros = grupos.get(grupo.id);
    if (!membros?.length) continue;
    const base = membros.find((m) => m.slug === grupo.fotoDe) ?? membros[0];
    produtos.push(montarProduto(grupo.id, base, null, curadoria, gerarSufixo, fotos));
  }

  produtos.sort((a, b) => a.id.localeCompare(b.id));
  const { config, linhas, categorias, cores } = curadoria;
  return { conteudo: { config, linhas, categorias, cores, produtos }, fotos };
}
