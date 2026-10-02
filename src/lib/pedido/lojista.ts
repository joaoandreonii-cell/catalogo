import { cnpjValido } from './cnpj';

/** Formulário do lojista (spec §8.7), guardado junto com o pedido para os próximos pedidos. */
export type DadosLojista = {
  loja: string;
  cnpj: string;
  cidade: string;
  uf: string;
  comprador: string;
  observacoes: string;
};
export type CampoLojista = keyof DadosLojista;
export type ErrosLojista = Partial<Record<CampoLojista, string>>;

/** Ordem dos campos na tela: o primeiro com erro recebe o foco. */
export const CAMPOS_LOJISTA: readonly CampoLojista[] = ['loja', 'cnpj', 'cidade', 'uf', 'comprador', 'observacoes'];
export const LIMITE_OBSERVACOES = 500;
export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export function lojistaVazio(): DadosLojista {
  return { loja: '', cnpj: '', cidade: '', uf: '', comprador: '', observacoes: '' };
}

export function validarLojista(dados: DadosLojista): ErrosLojista {
  const erros: ErrosLojista = {};
  if (!dados.loja.trim()) erros.loja = 'Informe o nome da loja ou a razão social.';
  if (dados.cnpj.trim() && !cnpjValido(dados.cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números e as letras.';
  if (!dados.cidade.trim()) erros.cidade = 'Informe a cidade.';
  if (!(UFS as readonly string[]).includes(dados.uf)) erros.uf = 'Escolha a UF.';
  if (!dados.comprador.trim()) erros.comprador = 'Informe o nome de quem está comprando.';
  if (dados.observacoes.length > LIMITE_OBSERVACOES) erros.observacoes = `Use no máximo ${LIMITE_OBSERVACOES} caracteres.`;
  return erros;
}
