import { z } from 'zod';
import { cnpjValido } from '../pedido/cnpj';

z.config(z.locales.pt());

export const esquemaId = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use só letras minúsculas sem acento, números e hífens');

const textoObrigatorio = z.string().trim().min(1, 'Campo obrigatório');

export const esquemaCor = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use o formato #RRGGBB'),
});

export const esquemaLinha = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  ordem: z.number().int(),
  abertura: z.string(),
  fotoAbertura: z.string().nullable(),
  emBreve: z.boolean(),
});

export const esquemaCategoria = z.object({
  id: esquemaId,
  linha: esquemaId,
  nome: textoObrigatorio,
  ordem: z.number().int(),
});

export const esquemaValorEixo = z.object({
  id: esquemaId,
  rotulo: textoObrigatorio.optional(),
  medida: textoObrigatorio.optional(),
  ref: textoObrigatorio.optional(),
});

export const esquemaEixo = z.object({
  nome: textoObrigatorio,
  tipo: z.enum(['texto', 'cor']),
  valores: z.array(esquemaValorEixo).min(1, 'O eixo precisa de pelo menos um valor'),
});

export const esquemaGrade = z.object({
  principal: esquemaEixo.nullable(),
  secundario: esquemaEixo.nullable(),
  indisponiveis: z.array(z.string()),
});

export const esquemaPonto = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  texto: textoObrigatorio,
});

export const esquemaFoto = z.object({
  arquivo: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/, 'Nome de foto inválido'),
  alt: textoObrigatorio,
  pontos: z.array(esquemaPonto).max(6, 'No máximo 6 pontos por foto'),
  /** O id do valor do eixo principal que a foto mostra ("Esta foto mostra: Couro"). Sem o campo, a foto é do produto todo. */
  variante: esquemaId.optional(),
});

export const esquemaItemFicha = z.object({
  rotulo: textoObrigatorio,
  valor: textoObrigatorio,
});

export const MARCADORES_REVISAR = ['cores', 'medidas', 'referencia', 'grade', 'ficha', 'fotos'] as const;

/**
 * Os arquivos gravados antes da fase 7c ainda têm `pdfPaginaInteira` (a opção "Página inteira no PDF" saiu: todo produto
 * tem a sua página). O esquema descarta o campo ao ler, e o painel grava o produto sem ele na próxima publicação.
 */
export const esquemaProduto = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  linha: esquemaId,
  categoria: esquemaId,
  ordem: z.number().int(),
  ativo: z.boolean(),
  ref: textoObrigatorio.nullable(),
  resumo: z.string().max(180, 'O resumo pode ter no máximo 180 caracteres'),
  descricao: textoObrigatorio,
  ficha: z.array(esquemaItemFicha),
  fotos: z.array(esquemaFoto).min(1, 'Cadastre pelo menos uma foto'),
  grade: esquemaGrade,
  revisar: z.array(z.enum(MARCADORES_REVISAR)),
});

/** Link de rede social: o endereço completo ou vazio, quando a loja não tem a rede (site e PDF escondem o vazio). */
const linkOpcional = z.union([z.literal(''), z.url()]);

export const esquemaConfig = z.object({
  loja: z.object({
    nome: textoObrigatorio,
    fundacao: z.number().int().min(1900).max(2100),
    whatsapp: z.string().regex(/^55\d{10,11}$/, 'WhatsApp só com dígitos: 55 + DDD + número'),
    telefone: textoObrigatorio,
    email: z.email(),
    endereco: textoObrigatorio,
    instagram: linkOpcional,
    facebook: linkOpcional,
    /** Frase da marca no rodapé do site e na contracapa do PDF; vazia, não aparece. Arquivos antigos não têm o campo. */
    slogan: z.string().default(''),
    /** Quem cuida dos dados dos clientes, na Política de Privacidade (fase 8b2). Arquivos antigos não têm os dois campos. */
    razaoSocial: z.string().trim().default(''),
    cnpj: z
      .string()
      .trim()
      .default('')
      .refine((cnpj) => cnpj === '' || cnpjValido(cnpj), 'CNPJ inválido. Confira os números e as letras.'),
  }),
  catalogo: z.object({
    edicao: textoObrigatorio,
    titulo: textoObrigatorio,
    subtitulo: textoObrigatorio,
    destaqueInicio: esquemaId,
  }),
});

export type Cor = z.infer<typeof esquemaCor>;
export type Linha = z.infer<typeof esquemaLinha>;
export type Categoria = z.infer<typeof esquemaCategoria>;
export type ValorEixo = z.infer<typeof esquemaValorEixo>;
export type Eixo = z.infer<typeof esquemaEixo>;
export type Grade = z.infer<typeof esquemaGrade>;
export type Ponto = z.infer<typeof esquemaPonto>;
export type Foto = z.infer<typeof esquemaFoto>;
export type ItemFicha = z.infer<typeof esquemaItemFicha>;
export type MarcadorRevisar = (typeof MARCADORES_REVISAR)[number];
export type Produto = z.infer<typeof esquemaProduto>;
export type Config = z.infer<typeof esquemaConfig>;

export type Conteudo = {
  config: Config;
  linhas: Linha[];
  categorias: Categoria[];
  cores: Cor[];
  produtos: Produto[];
};
