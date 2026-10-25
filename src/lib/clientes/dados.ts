import { cnpjValido, formatarCnpj, normalizarCnpj } from '../pedido/cnpj';
import { UFS } from '../pedido/lojista';

/**
 * Os dados do cadastro definitivo de um cliente (spec da fase 8, §7.2). Nome fantasia e complemento são opcionais; o resto
 * é obrigatório, também quando a loja cadastra pelo painel. Sem zod: a API (Pages Functions) também usa este arquivo.
 */
export type DadosDoCliente = {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  contato: string;
  email: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};
export type CampoDoCliente = keyof DadosDoCliente;
export type ErrosDoCliente = Partial<Record<CampoDoCliente, string>>;

export type DescricaoDoCampo = {
  campo: CampoDoCliente;
  rotulo: string;
  obrigatorio: boolean;
  /** Quantos caracteres a caixa aceita (o CNPJ e o CEP contam a pontuação). */
  maximo: number;
  /** O exemplo em cinza dentro da caixa, como no formulário do pedido. */
  exemplo?: string;
  autoComplete: string;
  inputMode?: 'email' | 'numeric';
};

/** Os campos na ordem da tela: o primeiro com erro recebe o foco. */
export const CAMPOS_DO_CLIENTE: readonly DescricaoDoCampo[] = [
  { campo: 'razaoSocial', rotulo: 'Razão social', obrigatorio: true, maximo: 120, exemplo: 'Ex.: Agropecuária Boa Vista Ltda', autoComplete: 'organization' },
  { campo: 'nomeFantasia', rotulo: 'Nome fantasia', obrigatorio: false, maximo: 120, exemplo: 'Ex.: Boa Vista Agro', autoComplete: 'off' },
  { campo: 'cnpj', rotulo: 'CNPJ', obrigatorio: true, maximo: 18, exemplo: 'Ex.: 12.345.678/0001-90', autoComplete: 'off' },
  { campo: 'contato', rotulo: 'Contato', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Maria Souza', autoComplete: 'name' },
  { campo: 'email', rotulo: 'E-mail', obrigatorio: true, maximo: 254, exemplo: 'Ex.: compras@boavista.com.br', autoComplete: 'email', inputMode: 'email' },
  { campo: 'cep', rotulo: 'CEP', obrigatorio: true, maximo: 9, exemplo: 'Ex.: 89665-000', autoComplete: 'postal-code', inputMode: 'numeric' },
  { campo: 'rua', rotulo: 'Rua', obrigatorio: true, maximo: 120, exemplo: 'Ex.: Rua Fortunato Melotto', autoComplete: 'address-line1' },
  { campo: 'numero', rotulo: 'Número', obrigatorio: true, maximo: 20, exemplo: 'Ex.: 297 ou S/N', autoComplete: 'off' },
  { campo: 'complemento', rotulo: 'Complemento', obrigatorio: false, maximo: 80, exemplo: 'Ex.: Sala 2', autoComplete: 'address-line2' },
  { campo: 'bairro', rotulo: 'Bairro', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Centro', autoComplete: 'address-level3' },
  { campo: 'cidade', rotulo: 'Cidade', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Chapecó', autoComplete: 'address-level2' },
  { campo: 'uf', rotulo: 'UF', obrigatorio: true, maximo: 2, autoComplete: 'address-level1' },
];

const NOMES_DOS_CAMPOS = CAMPOS_DO_CLIENTE.map((c) => c.campo);

const FALTANDO: Record<CampoDoCliente, string> = {
  razaoSocial: 'Informe a razão social.',
  nomeFantasia: '',
  cnpj: 'Informe o CNPJ.',
  contato: 'Informe o nome do contato.',
  email: 'Informe o e-mail.',
  cep: 'Informe o CEP.',
  rua: 'Informe a rua.',
  numero: 'Informe o número (ou S/N).',
  complemento: '',
  bairro: 'Informe o bairro.',
  cidade: 'Informe a cidade.',
  uf: 'Escolha a UF.',
};

export function clienteVazio(): DadosDoCliente {
  return { razaoSocial: '', nomeFantasia: '', cnpj: '', contato: '', email: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };
}

/** Como os dados ficam guardados: sem espaços nas pontas, o e-mail em minúsculas, o CNPJ e o CEP sem pontuação. */
export function normalizarDadosDoCliente(dados: DadosDoCliente): DadosDoCliente {
  const aparados = Object.fromEntries(NOMES_DOS_CAMPOS.map((campo) => [campo, dados[campo].trim()])) as DadosDoCliente;
  return {
    ...aparados,
    email: aparados.email.toLowerCase(),
    cnpj: normalizarCnpj(aparados.cnpj),
    cep: aparados.cep.replace(/\D/g, ''),
    uf: aparados.uf.toUpperCase(),
  };
}

/** Só os caracteres de uso comum antes do @ (os de `<>(),;:"[]\` mudam o sentido do endereço no Resend) e letras, números e hífen no domínio. */
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
/** Controle, separadores de linha (U+0085, U+2028, U+2029) e os que invertem a direção do texto (U+202A-202E, U+2066-2069). */
const CONTROLE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;

/** Os erros de cada campo (vazio quando está tudo certo), com a mensagem que a tela mostra. */
export function validarDadosDoCliente(dados: DadosDoCliente): ErrosDoCliente {
  const erros: ErrosDoCliente = {};
  const normais = normalizarDadosDoCliente(dados);
  for (const { campo, obrigatorio, maximo } of CAMPOS_DO_CLIENTE) {
    const valor = dados[campo].trim();
    if (CONTROLE.test(valor)) erros[campo] = 'Tire as quebras de linha e os caracteres especiais.';
    else if (valor.length > maximo) erros[campo] = `Use no máximo ${maximo} caracteres.`;
    else if (obrigatorio && valor === '') erros[campo] = FALTANDO[campo];
  }
  if (!erros.cnpj && !cnpjValido(normais.cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números e as letras.';
  if (!erros.email && !EMAIL.test(normais.email)) erros.email = 'E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.';
  if (!erros.cep && !/^\d{8}$/.test(normais.cep)) erros.cep = 'CEP inválido: são 8 números.';
  if (!erros.uf && !(UFS as readonly string[]).includes(normais.uf)) erros.uf = 'Escolha a UF.';
  return erros;
}

/** O e-mail das telas de entrar e de pedir o código, conferido como no cadastro: em minúsculas e sem espaços, ou `null`. */
export function lerEmail(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const email = valor.trim().toLowerCase();
  return email.length <= 254 && !CONTROLE.test(email) && EMAIL.test(email) ? email : null;
}

/** Lê os dados que chegaram na API: um objeto só com os 12 campos, todos texto. Qualquer outra coisa dá `null`. */
export function lerDadosDoCliente(valor: unknown): DadosDoCliente | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null;
  const chaves = Object.keys(valor);
  if (chaves.length !== NOMES_DOS_CAMPOS.length || !NOMES_DOS_CAMPOS.every((campo) => typeof (valor as Record<string, unknown>)[campo] === 'string')) return null;
  return Object.fromEntries(NOMES_DOS_CAMPOS.map((campo) => [campo, (valor as Record<string, string>)[campo]])) as DadosDoCliente;
}

/** "89665000" → "89665-000". */
export function formatarCep(cep: string): string {
  const numeros = cep.replace(/\D/g, '');
  return numeros.length === 8 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : cep.trim();
}

/** O nome que o site mostra: o nome fantasia, ou a razão social quando não há. */
export function nomeDeExibicao(dados: DadosDoCliente): string {
  return dados.nomeFantasia.trim() || dados.razaoSocial.trim();
}

/** "Rua Fortunato Melotto, 297 - Sala 2 - Centro - Capinzal/SC - CEP 89665-000" */
export function enderecoEmLinha(dados: DadosDoCliente): string {
  const rua = `${dados.rua.trim()}, ${dados.numero.trim()}`;
  return [rua, dados.complemento.trim(), dados.bairro.trim(), `${dados.cidade.trim()}/${dados.uf}`, `CEP ${formatarCep(dados.cep)}`].filter(Boolean).join(' - ');
}

/** Os dados como a tela mostra: CNPJ e CEP com pontuação. */
export function dadosParaMostrar(dados: DadosDoCliente): DadosDoCliente {
  return { ...dados, cnpj: formatarCnpj(dados.cnpj), cep: formatarCep(dados.cep) };
}
