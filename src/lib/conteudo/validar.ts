import { ID_SORTIDAS } from '../grade/sortidas';
import { slugify } from '../texto/slug';
import type { Categoria, Conteudo, Eixo, Linha, Produto } from './esquemas';

export type Problema = { nivel: 'erro' | 'aviso'; caminho: string; mensagem: string };

const erro = (caminho: string, mensagem: string): Problema => ({ nivel: 'erro', caminho, mensagem });
const aviso = (caminho: string, mensagem: string): Problema => ({ nivel: 'aviso', caminho, mensagem });

function duplicados(ids: string[]): string[] {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const id of ids) (vistos.has(id) ? repetidos : vistos).add(id);
  return [...repetidos];
}

type Contexto = {
  linhas: Map<string, Linha>;
  categorias: Map<string, Categoria>;
  cores: Set<string>;
  fotosExistentes: ReadonlySet<string>;
};

function validarEixo(eixo: Eixo, papel: 'principal' | 'secundario', cores: Set<string>, caminho: string): Problema[] {
  const problemas: Problema[] = [];
  for (const id of duplicados(eixo.valores.map((v) => v.id))) {
    problemas.push(erro(caminho, `Valor repetido no eixo ${eixo.nome}: ${id}`));
  }
  for (const valor of eixo.valores) {
    if (eixo.tipo === 'texto' && !valor.rotulo) problemas.push(erro(caminho, `Valor ${valor.id} do eixo ${eixo.nome} sem rótulo`));
    if (eixo.tipo === 'cor' && !cores.has(valor.id)) problemas.push(erro(caminho, `Cor inexistente na paleta: ${valor.id}`));
    if (papel === 'secundario' && (valor.medida || valor.ref)) {
      problemas.push(erro(caminho, `Medida e referência só podem ficar no eixo principal (valor ${valor.id})`));
    }
  }
  return problemas;
}

function validarGrade(produto: Produto, cores: Set<string>, caminho: string): Problema[] {
  const { principal, secundario, indisponiveis } = produto.grade;
  if (secundario && !principal) return [erro(caminho, 'A grade tem eixo secundário sem eixo principal')];
  const problemas: Problema[] = [];
  if (principal) problemas.push(...validarEixo(principal, 'principal', cores, caminho));
  if (secundario) problemas.push(...validarEixo(secundario, 'secundario', cores, caminho));
  if (indisponiveis.length > 0 && !secundario) {
    problemas.push(erro(caminho, 'Combinações indisponíveis só existem com dois eixos'));
  }
  if (principal && secundario) {
    const idsPrincipal = new Set(principal.valores.map((v) => v.id));
    const idsSecundario = new Set(secundario.valores.map((v) => v.id));
    for (const chave of indisponiveis) {
      const partes = chave.split('|');
      const valida = partes.length === 2 && idsPrincipal.has(partes[0]) && idsSecundario.has(partes[1]);
      if (!valida) problemas.push(erro(caminho, `Combinação indisponível inválida: ${chave}`));
    }
  }
  return problemas;
}

function validarProduto(produto: Produto, ctx: Contexto): Problema[] {
  const caminho = `produtos/${produto.id}.json`;
  const problemas: Problema[] = [];
  if (!ctx.linhas.has(produto.linha)) problemas.push(erro(caminho, `Linha inexistente: ${produto.linha}`));
  const categoria = ctx.categorias.get(produto.categoria);
  if (!categoria) {
    problemas.push(erro(caminho, `Categoria inexistente: ${produto.categoria}`));
  } else if (categoria.linha !== produto.linha) {
    problemas.push(erro(caminho, `A categoria ${categoria.nome} não pertence à linha ${produto.linha}`));
  }
  const variantes = new Set(produto.grade.principal?.valores.map((v) => v.id) ?? []);
  produto.fotos.forEach((foto, i) => {
    if (!ctx.fotosExistentes.has(foto.arquivo)) problemas.push(erro(caminho, `Foto não encontrada: ${foto.arquivo}`));
    if (foto.variante !== undefined && !variantes.has(foto.variante)) {
      problemas.push(erro(caminho, `Foto ${i + 1} ligada a uma variante que não existe: ${foto.variante}`));
    }
  });
  problemas.push(...validarGrade(produto, ctx.cores, caminho));
  return problemas;
}

/** Referências distintas de um produto: a geral e as das variações do eixo principal. */
export function referenciasDoProduto(produto: Produto): string[] {
  const refs = new Set<string>();
  if (produto.ref) refs.add(produto.ref);
  for (const valor of produto.grade.principal?.valores ?? []) if (valor.ref) refs.add(valor.ref);
  return [...refs];
}

export function validarConteudo(conteudo: Conteudo, fotosExistentes: ReadonlySet<string>): Problema[] {
  const problemas: Problema[] = [];
  const ctx: Contexto = {
    linhas: new Map(conteudo.linhas.map((l) => [l.id, l])),
    categorias: new Map(conteudo.categorias.map((c) => [c.id, c])),
    cores: new Set(conteudo.cores.map((c) => c.id)),
    fotosExistentes,
  };

  for (const id of duplicados(conteudo.linhas.map((l) => l.id))) problemas.push(erro('linhas.json', `Linha repetida: ${id}`));
  for (const id of duplicados(conteudo.categorias.map((c) => c.id))) problemas.push(erro('categorias.json', `Categoria repetida: ${id}`));
  for (const id of duplicados(conteudo.cores.map((c) => c.id))) problemas.push(erro('cores.json', `Cor repetida: ${id}`));
  if (conteudo.cores.some((c) => c.id === ID_SORTIDAS)) {
    problemas.push(erro('cores.json', `O id "${ID_SORTIDAS}" é reservado: o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais`));
  }
  for (const cor of conteudo.cores) {
    // Renomear uma cor para "Sortidas" deixaria o catálogo com duas (a dela e a que o código cria no fim do eixo).
    if (cor.id !== ID_SORTIDAS && slugify(cor.nome) === ID_SORTIDAS) {
      problemas.push(erro('cores.json', `A cor ${cor.id} não pode se chamar "Sortidas": o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais`));
    }
  }
  for (const id of duplicados(conteudo.produtos.map((p) => p.id))) {
    problemas.push(erro(`produtos/${id}.json`, `Id de produto repetido: ${id}`));
  }

  for (const linha of conteudo.linhas) {
    if (linha.fotoAbertura && !fotosExistentes.has(linha.fotoAbertura)) {
      problemas.push(erro('linhas.json', `Foto de abertura não encontrada: ${linha.fotoAbertura}`));
    }
  }
  for (const categoria of conteudo.categorias) {
    if (!ctx.linhas.has(categoria.linha)) {
      problemas.push(erro('categorias.json', `Categoria "${categoria.nome}" aponta para linha inexistente: ${categoria.linha}`));
    }
  }

  for (const produto of conteudo.produtos) problemas.push(...validarProduto(produto, ctx));

  const destaque = conteudo.produtos.find((p) => p.id === conteudo.config.catalogo.destaqueInicio);
  if (!destaque || !destaque.ativo) {
    problemas.push(erro('config.json', `Produto em destaque inexistente ou inativo: ${conteudo.config.catalogo.destaqueInicio}`));
  }

  const usos = new Map<string, string[]>();
  for (const produto of conteudo.produtos) {
    for (const ref of referenciasDoProduto(produto)) usos.set(ref, [...(usos.get(ref) ?? []), produto.id]);
  }
  for (const [ref, ids] of usos) {
    if (ids.length > 1) problemas.push(aviso('produtos', `Referência ${ref} usada mais de uma vez: ${[...ids].sort().join(', ')}`));
  }
  for (const produto of conteudo.produtos) {
    if (produto.revisar.length > 0) problemas.push(aviso(`produtos/${produto.id}.json`, `A revisar: ${produto.revisar.join(', ')}`));
  }
  return problemas;
}
