import { plural } from '../texto/plural';
import { formatarCnpj } from './cnpj';
import type { DadosLojista } from './lojista';
import { textoLinha, type ResumoItem } from './resumo';

export type DadosMensagem = { nomeLoja: string; lojista: DadosLojista; itens: readonly ResumoItem[]; agora: Date };

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** "01/10/2026 14:32", no fuso do navegador do lojista. */
export function dataHora(d: Date): string {
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** Mensagem do pedido para o WhatsApp, no formato da spec §8.7. */
export function montarMensagem({ nomeLoja, lojista, itens, agora }: DadosMensagem): string {
  const cnpj = lojista.cnpj.trim() ? ` · CNPJ ${formatarCnpj(lojista.cnpj)}` : '';
  const linhas = [
    `*PEDIDO · ${nomeLoja}*`,
    `Gerado em ${dataHora(agora)} pelo catálogo online`,
    `Loja: ${lojista.loja.trim()}${cnpj}`,
    `Cidade: ${lojista.cidade.trim()}/${lojista.uf} · Comprador: ${lojista.comprador.trim()}`,
  ];
  itens.forEach((item, i) => {
    const ref = item.produto.ref ? ` (Ref. ${item.produto.ref})` : '';
    linhas.push('', `*${i + 1}) ${item.produto.nome}*${ref}`, ...item.linhas.map(textoLinha));
    if (!item.semEixos) linhas.push(`Subtotal: ${item.total} un.`);
  });
  const total = itens.reduce((soma, item) => soma + item.total, 0);
  linhas.push('', `*Total: ${total} un. em ${itens.length} ${plural(itens.length, 'produto', 'produtos')}*`);
  const observacoes = lojista.observacoes.trim();
  if (observacoes) linhas.push(`Obs.: ${observacoes}`);
  return linhas.join('\n');
}
