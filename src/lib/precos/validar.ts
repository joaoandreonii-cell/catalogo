import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import type { Precos } from './esquema';
import { chavesDoProduto } from './itens';

const CAMINHO = 'precos.json';

/**
 * As regras do build para `precos.json` (spec da fase 8, §6.1), além do esquema: todo preço tem de ser de um produto e de um
 * item que existem. Item sem preço não é problema: para o cliente ele aparece como "sob consulta".
 */
export function validarPrecos(precos: Precos, c: Conteudo): Problema[] {
  const problemas: Problema[] = [];
  for (const [produtoId, doProduto] of Object.entries(precos.precos)) {
    const produto = c.produtos.find((p) => p.id === produtoId);
    if (!produto) {
      problemas.push({ nivel: 'erro', caminho: CAMINHO, mensagem: `Preço de um produto que não existe: ${produtoId}` });
      continue;
    }
    const chaves = new Set(chavesDoProduto(produto));
    for (const chave of Object.keys(doProduto)) {
      if (!chaves.has(chave)) problemas.push({ nivel: 'erro', caminho: CAMINHO, mensagem: `Preço de um item que não existe em ${produto.nome}: ${chave}` });
    }
  }
  return problemas;
}
