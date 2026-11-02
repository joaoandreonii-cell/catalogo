import type { DadosDoCliente } from '../clientes/dados';
import { plural } from '../texto/plural';
import { formatarCnpj } from './cnpj';
import type { DadosLojista } from './lojista';
import { cabecaDaLinha, textoLinha, type ResumoItem } from './resumo';
import { textoDaConta, textoDoTotal, type ItemValorizado, type Total } from './valores';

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
    `Cidade: ${lojista.cidade.trim()}/${lojista.uf} · Contato: ${lojista.comprador.trim()}`,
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

export type DadosMensagemDoCliente = {
  nomeLoja: string;
  /** Os dados da conta de quem entrou: razão social, nome fantasia, CNPJ, cidade, UF e contato (o endereço não vai). */
  conta: Pick<DadosDoCliente, 'razaoSocial' | 'nomeFantasia' | 'cnpj' | 'cidade' | 'uf' | 'contato'>;
  observacoes: string;
  itens: readonly ItemValorizado[];
  total: Total;
  agora: Date;
};

/**
 * Mensagem do pedido de quem entrou (spec da fase 8, §7.7): a de `montarMensagem`, com os dados da conta no lugar do formulário
 * e os valores de cada linha, o subtotal de cada produto e o total em reais. Item sem preço diz "preço sob consulta", e o total
 * "+ itens sob consulta". Nunca diz a categoria.
 */
export function montarMensagemDoCliente({ nomeLoja, conta, observacoes, itens, total, agora }: DadosMensagemDoCliente): string {
  const fantasia = conta.nomeFantasia.trim() ? ` (${conta.nomeFantasia.trim()})` : '';
  const cnpj = conta.cnpj.trim() ? ` · CNPJ ${formatarCnpj(conta.cnpj)}` : '';
  const linhas = [
    `*PEDIDO · ${nomeLoja}*`,
    `Gerado em ${dataHora(agora)} pelo catálogo online`,
    `Loja: ${conta.razaoSocial.trim()}${fantasia}${cnpj}`,
    `Cidade: ${conta.cidade.trim()}/${conta.uf} · Contato: ${conta.contato.trim()}`,
  ];
  itens.forEach(({ resumo, linhas: valorizadas, total: subtotal }, i) => {
    const ref = resumo.produto.ref ? ` (Ref. ${resumo.produto.ref})` : '';
    linhas.push('', `*${i + 1}) ${resumo.produto.nome}*${ref}`);
    for (const valorizada of valorizadas) {
      // Com cores, a conta vem numa linha só dela, recuada; sem cores, vem no fim da própria linha ("Couro (Ref. 1690): 6 un. × …").
      if (valorizada.linha.celulas.length > 0) linhas.push(textoLinha(valorizada.linha), `  ${textoDaConta(valorizada, true)}`);
      else linhas.push(`${cabecaDaLinha(valorizada.linha)}: ${textoDaConta(valorizada, true)}`);
    }
    if (!resumo.semEixos) linhas.push(`Subtotal: ${resumo.total} un. · ${textoDoTotal(subtotal)}`);
  });
  const unidades = itens.reduce((soma, item) => soma + item.resumo.total, 0);
  linhas.push('', `*Total: ${unidades} un. em ${itens.length} ${plural(itens.length, 'produto', 'produtos')} · ${textoDoTotal(total)}*`);
  const texto = observacoes.trim();
  if (texto) linhas.push(`Obs.: ${texto}`);
  return linhas.join('\n');
}
