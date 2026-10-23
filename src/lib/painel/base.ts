import { z } from 'zod';
import type { EstadoApi } from '../api/tipos';
import {
  esquemaCategoria,
  esquemaConfig,
  esquemaCor,
  esquemaLinha,
  esquemaProduto,
  type Conteudo,
} from '../conteudo/esquemas';
import { validarConteudo, type Problema } from '../conteudo/validar';
import { esquemaPrecos, PRECOS_VAZIOS, type Precos } from '../precos/esquema';
import { validarPrecos } from '../precos/validar';

/**
 * O catálogo publicado como o painel o enxerga: o commit, o SHA de cada arquivo, o conteúdo já validado e os preços
 * (fora do `Conteudo` de propósito: o site é feito do `Conteudo` e nunca vê preço).
 */
export type Base = { sha: string; arquivos: Record<string, string>; conteudo: Conteudo; precos: Precos };

const PASTA_PRODUTOS = 'content/produtos/';
const PASTA_FOTOS = 'content/fotos/';

function ler<T>(dado: unknown, caminho: string, esquema: z.ZodType<T>, problemas: Problema[]): T | null {
  const resultado = esquema.safeParse(dado);
  if (resultado.success) return resultado.data;
  for (const issue of resultado.error.issues) {
    const campo = issue.path.join('.');
    problemas.push({ nivel: 'erro', caminho: campo ? `${caminho} → ${campo}` : caminho, mensagem: issue.message });
  }
  return null;
}

/**
 * Passa o conteúdo bruto de `/api/estado` pelos esquemas e pelas regras do spec §6.4 (as mesmas do build).
 * `base` é `null` quando há qualquer erro: o painel não edita um catálogo que o build recusaria. Os avisos
 * (referência repetida, "a revisar") vêm em `problemas` e não impedem nada.
 */
export function lerBase(estado: EstadoApi): { base: Base | null; problemas: Problema[] } {
  const problemas: Problema[] = [];
  const bruto = estado.conteudo;
  const config = ler(bruto.config, 'config.json', esquemaConfig, problemas);
  const linhas = ler(bruto.linhas, 'linhas.json', z.array(esquemaLinha), problemas);
  const categorias = ler(bruto.categorias, 'categorias.json', z.array(esquemaCategoria), problemas);
  const cores = ler(bruto.cores, 'cores.json', z.array(esquemaCor), problemas);

  const nomesDosArquivos = Object.keys(estado.arquivos)
    .filter((caminho) => caminho.startsWith(PASTA_PRODUTOS) && caminho.endsWith('.json'))
    .sort();
  const produtos = bruto.produtos.flatMap((dado, i) => {
    const nome = nomesDosArquivos[i]?.slice(PASTA_PRODUTOS.length) ?? `produto-${i + 1}.json`;
    const produto = ler(dado, `produtos/${nome}`, esquemaProduto, problemas);
    if (!produto) return [];
    if (`${produto.id}.json` !== nome) {
      problemas.push({ nivel: 'erro', caminho: `produtos/${nome}`, mensagem: `O id do produto (${produto.id}) deve ser igual ao nome do arquivo` });
      return [];
    }
    return [produto];
  });

  // Sem o arquivo de preços (antes da primeira publicação de um preço), nenhum item tem preço.
  const precos = bruto.precos === undefined ? PRECOS_VAZIOS : ler(bruto.precos, 'precos.json', esquemaPrecos, problemas);

  if (!config || !linhas || !categorias || !cores || !precos) return { base: null, problemas };
  const conteudo: Conteudo = { config, linhas, categorias, cores, produtos };
  const fotos = new Set(Object.keys(estado.arquivos).filter((c) => c.startsWith(PASTA_FOTOS)).map((c) => c.slice(PASTA_FOTOS.length)));
  problemas.push(...validarConteudo(conteudo, fotos), ...validarPrecos(precos, conteudo));
  if (problemas.some((p) => p.nivel === 'erro')) return { base: null, problemas };
  return { base: { sha: estado.sha, arquivos: estado.arquivos, conteudo, precos }, problemas };
}
