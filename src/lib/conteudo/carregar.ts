import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  esquemaCategoria,
  esquemaConfig,
  esquemaCor,
  esquemaLinha,
  esquemaProduto,
  type Conteudo,
  type Produto,
} from './esquemas';
import { validarConteudo, type Problema } from './validar';

export function formatarProblemas(problemas: Problema[]): string {
  return problemas.map((p) => `${p.nivel === 'erro' ? 'ERRO ' : 'AVISO'} ${p.caminho}: ${p.mensagem}`).join('\n');
}

export class ErroConteudo extends Error {
  constructor(readonly problemas: Problema[]) {
    super(`Conteúdo inválido:\n${formatarProblemas(problemas)}`);
    this.name = 'ErroConteudo';
  }
}

function lerArquivo<T>(arquivo: string, caminho: string, esquema: z.ZodType<T>, problemas: Problema[]): T | null {
  if (!fs.existsSync(arquivo)) {
    problemas.push({ nivel: 'erro', caminho, mensagem: 'Arquivo não encontrado' });
    return null;
  }
  let dado: unknown;
  try {
    dado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch (e) {
    problemas.push({ nivel: 'erro', caminho, mensagem: `JSON malformado: ${(e as Error).message}` });
    return null;
  }
  const resultado = esquema.safeParse(dado);
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = issue.path.join('.');
      problemas.push({ nivel: 'erro', caminho: campo ? `${caminho} → ${campo}` : caminho, mensagem: issue.message });
    }
    return null;
  }
  return resultado.data;
}

export function lerConteudo(dir: string): { conteudo: Conteudo | null; problemas: Problema[] } {
  const problemas: Problema[] = [];
  const config = lerArquivo(path.join(dir, 'config.json'), 'config.json', esquemaConfig, problemas);
  const linhas = lerArquivo(path.join(dir, 'linhas.json'), 'linhas.json', z.array(esquemaLinha), problemas);
  const categorias = lerArquivo(path.join(dir, 'categorias.json'), 'categorias.json', z.array(esquemaCategoria), problemas);
  const cores = lerArquivo(path.join(dir, 'cores.json'), 'cores.json', z.array(esquemaCor), problemas);

  const produtos: Produto[] = [];
  const dirProdutos = path.join(dir, 'produtos');
  const arquivos = fs.existsSync(dirProdutos) ? fs.readdirSync(dirProdutos).filter((f) => f.endsWith('.json')).sort() : [];
  for (const nome of arquivos) {
    const caminho = `produtos/${nome}`;
    const produto = lerArquivo(path.join(dirProdutos, nome), caminho, esquemaProduto, problemas);
    if (!produto) continue;
    if (`${produto.id}.json` !== nome) {
      problemas.push({ nivel: 'erro', caminho, mensagem: `O id do produto (${produto.id}) deve ser igual ao nome do arquivo` });
      continue;
    }
    produtos.push(produto);
  }

  if (!config || !linhas || !categorias || !cores) return { conteudo: null, problemas };

  const dirFotos = path.join(dir, 'fotos');
  const fotos = new Set(fs.existsSync(dirFotos) ? fs.readdirSync(dirFotos).filter((f) => f.endsWith('.jpg')) : []);
  const conteudo: Conteudo = { config, linhas, categorias, cores, produtos };
  problemas.push(...validarConteudo(conteudo, fotos));
  return { conteudo, problemas };
}

/**
 * A pasta que o build lê: `content/` ou, para o build de teste, a de `PASTA_DO_CONTEUDO` (a cópia fixa do conteúdo inicial).
 * No build da Cloudflare a variável é recusada: o site publicado sai sempre do `content/` do repositório.
 */
export function diretorioConteudo(env: Record<string, string | undefined> = process.env): string {
  const pasta = env.PASTA_DO_CONTEUDO?.trim();
  if (pasta && env.CF_PAGES === '1') {
    throw new Error('PASTA_DO_CONTEUDO não vale no build da Cloudflare: o site publicado sai sempre de content/. Apague a variável do projeto.');
  }
  return path.resolve(process.cwd(), pasta || 'content');
}

const cache = new Map<string, Conteudo>();

/** Conteúdo validado. Lança `ErroConteudo` se houver qualquer erro. Em produção, lê uma vez só. */
export function obterConteudo(dir: string = diretorioConteudo()): Conteudo {
  const emCache = cache.get(dir);
  if (emCache) return emCache;
  const { conteudo, problemas } = lerConteudo(dir);
  const erros = problemas.filter((p) => p.nivel === 'erro');
  if (!conteudo || erros.length > 0) throw new ErroConteudo(erros);
  if (process.env.NODE_ENV === 'production') cache.set(dir, conteudo);
  return conteudo;
}
