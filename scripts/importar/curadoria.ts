import type { Grade, ItemFicha, Ponto, ValorEixo } from '../../src/lib/conteudo/esquemas';
import { slugify } from '../../src/lib/texto/slug';
import type { Curadoria } from './tipos';

export const IDS_ESPERADOS = [
  'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
  'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno',
  'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro',
  'cinto-para-carpinteiro-couro-e-polipropileno',
  'cinto-para-eletricista-rebitado-couro-natural',
  'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
  'cinto-para-eletricista-em-couro-cromo',
  'cinto-para-eletricista-rebitado',
  'bainha-couro-para-facao',
  'bainha-de-facao-esquerda',
  'coleira-de-couro-dupla-com-destorcedor',
  'coleira-de-couro-cromo-com-destorcedor',
  'coleira-de-couro-natural-atanado-com-destorcedor',
  'coleira-de-couro-cromo-sem-destorcedor',
  'coleira-de-couro-natural-sem-destorcedor',
  'coleira-dupla-de-polipropileno',
] as const;

// ---- Grades montadas a partir dos guias de tamanho das descrições ----

function rotuloTamanho(n: number): string {
  return `Nº ${String(n).padStart(2, '0')}`;
}

/** Comprimento de cada tamanho das coleiras de couro (guia das refs. 1656, 12, 1672, 1667 e 1563). */
const COMPRIMENTO_COURO: Record<number, string> = {
  2: '29 cm', 3: '31 cm', 4: '34 cm', 5: '39 cm', 6: '43 cm', 7: '46 cm',
  8: '51 cm', 9: '56 cm', 10: '62 cm', 11: '65 cm', 12: '77 cm', 13: '83 cm',
};

function gradeCouro(de: number, ate: number): Grade {
  const valores: ValorEixo[] = [];
  for (let n = de; n <= ate; n += 1) {
    valores.push({ id: slugify(rotuloTamanho(n)), rotulo: rotuloTamanho(n), medida: COMPRIMENTO_COURO[n] });
  }
  return { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] };
}

/** Facões compatíveis listados nas descrições das bainhas (e estampados na foto). */
const GRADE_BAINHA: Grade = {
  principal: {
    nome: 'Tamanho do facão',
    tipo: 'texto',
    valores: [10, 12, 14, 16, 18, 20].map((pol) => ({ id: String(pol), rotulo: `${pol}"` })),
  },
  secundario: null,
  indisponiveis: [],
};

/** [tamanho, ref do SKU, largura × comprimento do guia de cada SKU]. */
const POLIPROPILENO: [number, string, string][] = [
  [2, '1593', '1,5 × 33 cm'], [3, '1594', '1,5 × 36 cm'], [4, '1595', '2 × 40 cm'], [5, '1596', '2 × 47 cm'],
  [6, '1597', '2,5 × 47 cm'], [7, '1598', '2,5 × 50 cm'], [8, '1599', '3 × 55 cm'], [9, '1600', '3 × 60 cm'],
  [10, '1601', '4 × 65 cm'], [11, '1602', '4 × 68 cm'], [12, '1603', '4 × 73 cm'], [13, '1784', '4 × 77 cm'],
  [14, '1782', '4 × 81 cm'],
];

const GRADE_POLIPROPILENO: Grade = {
  principal: {
    nome: 'Tamanho',
    tipo: 'texto',
    valores: POLIPROPILENO.map(([n, ref, medida]) => ({ id: slugify(rotuloTamanho(n)), rotulo: rotuloTamanho(n), medida, ref })),
  },
  secundario: {
    nome: 'Cor',
    tipo: 'cor',
    valores: ['preto', 'amarelo', 'verde-musgo', 'azul', 'vermelho', 'lilas', 'rosa', 'verde'].map((id) => ({ id })),
  },
  indisponiveis: [],
};

// ---- Fichas (só fatos presentes nas descrições) ----

const COMPARTIMENTOS_CARPINTEIRO: ItemFicha[] = [
  { rotulo: 'Compartimentos', valor: '3, reforçados' },
  { rotulo: 'Porta-pregos', valor: 'Suporta mais de 1 kg' },
];

const CINTA_POLIPROPILENO_FIVELA: ItemFicha[] = [
  { rotulo: 'Cinta', valor: 'Polipropileno com fivela de metal' },
  { rotulo: 'Medidas da cinta', valor: '~2 mm × 40 mm × 1,2 m (espessura × largura × comprimento)' },
];

const DIVISORIAS_ELETRICISTA: ItemFicha[] = [
  { rotulo: 'Divisórias', valor: 'Diversas, externas' },
  { rotulo: 'Compartimento', valor: '1, com profundidade' },
];

const FICHA_BAINHA: ItemFicha[] = [
  { rotulo: 'Couro', valor: 'Atanado natural (curtido em tanino, sem tingimento)' },
  { rotulo: 'Espessura', valor: '~2,5 mm' },
  { rotulo: 'Costura', valor: 'Lateral, com linha sintética resistente à umidade' },
  { rotulo: 'Fixação', valor: 'Suporte móvel, removível sem desafivelar a cinta' },
  { rotulo: 'Compatibilidade', valor: 'Facão para mato Tramontina de 10" a 20"' },
];

/** Pontos de anatomia sobre a foto vestida da ref. 1727 (coordenadas em % da imagem). */
const PONTOS_1727: Ponto[] = [
  { x: 72, y: 54, texto: 'Porta-pregos · suporta mais de 1 kg' },
  { x: 42, y: 51, texto: '3 compartimentos em couro cromo' },
  { x: 55, y: 38, texto: 'Cinta de polipropileno · 40 mm × 1,2 m' },
];

export const curadoria: Curadoria = {
  config: {
    loja: {
      nome: 'Real Acessórios',
      fundacao: 1988,
      whatsapp: '554935552636',
      telefone: '(49) 3555-2636',
      email: 'atendimento@realacessoriosloja.com.br',
      endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
      instagram: 'https://www.instagram.com/realacessorios.sc/',
      facebook: 'https://www.facebook.com/realacessorios.sc',
      slogan: '',
    },
    catalogo: {
      edicao: '2026',
      titulo: 'Feito para o trabalho.',
      subtitulo: 'Equipamentos em couro para quem constrói, cuida e produz. Fabricação própria em Capinzal/SC desde 1988.',
      destaqueInicio: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
    },
  },
  linhas: [
    {
      id: 'profissional',
      nome: 'Linha Profissional',
      ordem: 1,
      abertura: 'Cintos para carpinteiro e eletricista e bainhas para facão em couro atanado e cromo, feitos para o dia a dia do canteiro de obras e do campo.',
      fotoAbertura: null,
      emBreve: false,
    },
    {
      id: 'pet',
      nome: 'Linha Pet',
      ordem: 2,
      abertura: 'Coleiras em couro atanado e cromo, com e sem destorcedor, e coleiras de polipropileno em 13 tamanhos e 8 cores.',
      fotoAbertura: null,
      emBreve: false,
    },
    {
      id: 'pecuaria',
      nome: 'Linha Pecuária',
      ordem: 3,
      abertura: 'Buçais em couro para terneiro, novilho, vaca, touro e cavalo.',
      fotoAbertura: null,
      emBreve: true,
    },
  ],
  categorias: [
    { id: 'cintos-carpinteiro', linha: 'profissional', nome: 'Cintos para Carpinteiro', ordem: 1 },
    { id: 'cintos-eletricista', linha: 'profissional', nome: 'Cintos para Eletricista', ordem: 2 },
    { id: 'bainhas', linha: 'profissional', nome: 'Bainhas para Facão', ordem: 3 },
    { id: 'coleiras', linha: 'pet', nome: 'Coleiras', ordem: 1 },
  ],
  cores: [
    { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
    { id: 'amarelo', nome: 'Amarelo', hex: '#F2B705' },
    { id: 'verde-musgo', nome: 'Verde-musgo', hex: '#2F3A26' },
    { id: 'azul', nome: 'Azul', hex: '#1447C4' },
    { id: 'vermelho', nome: 'Vermelho', hex: '#D62828' },
    { id: 'lilas', nome: 'Lilás', hex: '#9B7BD8' },
    { id: 'rosa', nome: 'Rosa', hex: '#EF6FA8' },
    { id: 'verde', nome: 'Verde', hex: '#15803D' },
  ],
  agrupamentos: [
    {
      id: 'coleira-dupla-de-polipropileno',
      prefixoSlug: 'coleira-dupla-de-polipropileno-no-',
      fotoDe: 'coleira-dupla-de-polipropileno-no-02',
    },
  ],
  produtos: {
    // ---------- Cintos para carpinteiro ----------
    'cinto-para-carpinteiro-couro-cromo-e-polipropileno': {
      nome: 'Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      resumo: 'Cinto profissional com 3 compartimentos reforçados em couro cromo e cinta de polipropileno com fivela de metal.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, ...COMPARTIMENTOS_CARPINTEIRO, ...CINTA_POLIPROPILENO_FIVELA],
      revisar: [],
      pontos: PONTOS_1727,
    },
    'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno': {
      nome: 'Cinto para Carpinteiro Rebitado em Couro Cromo',
      categoria: 'cintos-carpinteiro',
      ordem: 20,
      resumo: 'Cinto profissional rebitado com 3 compartimentos reforçados em couro cromo.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, { rotulo: 'Acabamento', valor: 'Rebitado' }, ...COMPARTIMENTOS_CARPINTEIRO],
      revisar: ['ficha'],
    },
    'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro': {
      nome: 'Cinto para Carpinteiro Rebitado em Couro Vermelho',
      categoria: 'cintos-carpinteiro',
      ordem: 30,
      resumo: 'Cinto profissional rebitado com 3 compartimentos reforçados em couro vermelho.',
      ficha: [{ rotulo: 'Couro', valor: 'Vermelho' }, { rotulo: 'Acabamento', valor: 'Rebitado' }, ...COMPARTIMENTOS_CARPINTEIRO],
      revisar: ['ficha'],
    },
    'cinto-para-carpinteiro-couro-e-polipropileno': {
      nome: 'Cinto para Carpinteiro com Cinta de Polipropileno Reforçado',
      categoria: 'cintos-carpinteiro',
      ordem: 40,
      resumo: 'Cinto profissional com 3 compartimentos reforçados em couro atanado e cinta de polipropileno com fivela de metal.',
      ficha: [{ rotulo: 'Couro', valor: 'Atanado' }, ...COMPARTIMENTOS_CARPINTEIRO, ...CINTA_POLIPROPILENO_FIVELA],
      revisar: [],
    },
    // ---------- Cintos para eletricista ----------
    'cinto-para-eletricista-rebitado-couro-natural': {
      nome: 'Cinto para Eletricista com Cinta de Couro Atanado Natural',
      categoria: 'cintos-eletricista',
      ordem: 10,
      resumo: 'Cinto profissional em couro atanado com 10 divisórias externas e bolso traseiro para alicate amperímetro.',
      ficha: [
        { rotulo: 'Couro', valor: 'Atanado' },
        { rotulo: 'Divisórias externas', valor: '10' },
        { rotulo: 'Bolso traseiro', valor: 'Com profundidade, para alicate amperímetro ou ferramentas maiores' },
        { rotulo: 'Cinta', valor: 'Couro' },
      ],
      revisar: [],
    },
    'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno': {
      nome: 'Cinto para Eletricista em Couro Atanado Cor Pinhão',
      categoria: 'cintos-eletricista',
      ordem: 20,
      resumo: 'Cinto profissional em couro atanado cor pinhão, com divisórias externas e cinta de polipropileno.',
      ficha: [{ rotulo: 'Couro', valor: 'Atanado, cor pinhão' }, ...DIVISORIAS_ELETRICISTA, { rotulo: 'Cinta', valor: 'Polipropileno' }],
      revisar: [],
    },
    'cinto-para-eletricista-em-couro-cromo': {
      nome: 'Cinto para Eletricista em Couro Cromo',
      categoria: 'cintos-eletricista',
      ordem: 30,
      resumo: 'Cinto profissional em couro cromo, com divisórias externas e cinta de polipropileno.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, ...DIVISORIAS_ELETRICISTA, { rotulo: 'Cinta', valor: 'Polipropileno' }],
      revisar: ['referencia', 'grade'],
    },
    'cinto-para-eletricista-rebitado': {
      nome: 'Cinto para Eletricista Rebitado',
      categoria: 'cintos-eletricista',
      ordem: 40,
      resumo: 'Cinto profissional rebitado em couro atanado natural, com divisórias externas e cinta de polipropileno.',
      ficha: [
        { rotulo: 'Couro', valor: 'Atanado natural' },
        { rotulo: 'Acabamento', valor: 'Rebitado' },
        ...DIVISORIAS_ELETRICISTA,
        { rotulo: 'Cinta', valor: 'Polipropileno' },
      ],
      revisar: ['referencia', 'grade'],
    },
    // ---------- Bainhas ----------
    'bainha-couro-para-facao': {
      nome: 'Bainha para Facão em Couro',
      categoria: 'bainhas',
      ordem: 10,
      resumo: 'Bainha em couro atanado natural para facão para mato, com suporte móvel para a cinta.',
      ficha: FICHA_BAINHA,
      grade: GRADE_BAINHA,
      revisar: ['referencia'],
    },
    'bainha-de-facao-esquerda': {
      nome: 'Bainha para Facão em Couro · Esquerda',
      categoria: 'bainhas',
      ordem: 20,
      resumo: 'Bainha do lado esquerdo em couro atanado natural para facão para mato, com suporte móvel para a cinta.',
      ficha: [...FICHA_BAINHA, { rotulo: 'Lado', valor: 'Esquerdo' }],
      grade: GRADE_BAINHA,
      revisar: ['referencia'],
    },
    // ---------- Coleiras ----------
    'coleira-de-couro-dupla-com-destorcedor': {
      nome: 'Coleira de Couro Dupla com Destorcedor',
      categoria: 'coleiras',
      ordem: 10,
      resumo: 'Coleira em duas camadas de couro cromo, colada e costurada, com destorcedor.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo, dupla camada' },
        { rotulo: 'Construção', valor: 'Colada e costurada' },
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-cromo-com-destorcedor': {
      nome: 'Coleira de Couro Cromo com Destorcedor',
      categoria: 'coleiras',
      ordem: 20,
      resumo: 'Coleira em couro com destorcedor, que evita que a coleira enrole ou deslize durante a caminhada.',
      ficha: [
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia', 'ficha'],
    },
    'coleira-de-couro-natural-atanado-com-destorcedor': {
      nome: 'Coleira de Couro Natural Atanado com Destorcedor',
      categoria: 'coleiras',
      ordem: 30,
      resumo: 'Coleira em couro natural atanado com destorcedor, que evita que a coleira enrole ou deslize.',
      ficha: [
        { rotulo: 'Couro', valor: 'Natural atanado' },
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-cromo-sem-destorcedor': {
      nome: 'Coleira de Couro Cromo sem Destorcedor',
      categoria: 'coleiras',
      ordem: 40,
      resumo: 'Coleira clássica em couro cromo, resistente à água, à sujeira e ao desgaste.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo' },
        { rotulo: 'Destorcedor', valor: 'Não' },
        { rotulo: 'Resistência', valor: 'Água, sujeira e desgaste' },
      ],
      grade: gradeCouro(2, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-natural-sem-destorcedor': {
      nome: 'Coleira de Couro Natural Atanado sem Destorcedor',
      categoria: 'coleiras',
      ordem: 50,
      resumo: 'Coleira clássica em couro natural atanado, resistente e flexível.',
      ficha: [
        { rotulo: 'Couro', valor: 'Natural atanado' },
        { rotulo: 'Destorcedor', valor: 'Não' },
      ],
      grade: gradeCouro(2, 13),
      revisar: ['referencia'],
    },
    'coleira-dupla-de-polipropileno': {
      nome: 'Coleira Dupla de Polipropileno',
      categoria: 'coleiras',
      ordem: 60,
      resumo: 'Coleira em polipropileno de camada dupla, leve e fácil de limpar, em 13 tamanhos e 8 cores.',
      ficha: [
        { rotulo: 'Material', valor: 'Polipropileno, camada dupla' },
        { rotulo: 'Limpeza', valor: 'Pano úmido' },
        { rotulo: 'Medidas', valor: 'Largura × comprimento, por tamanho' },
      ],
      grade: GRADE_POLIPROPILENO,
      revisar: ['cores'],
    },
  },
};
