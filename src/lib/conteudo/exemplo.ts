import type { Conteudo, Grade, Produto } from './esquemas';

/** Grade tamanho × cor usada nos testes (3 tamanhos × 2 cores, Nº 02 sem azul). */
export function gradeTamanhoCor(): Grade {
  return {
    principal: {
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' },
        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594' },
        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595' },
      ],
    },
    secundario: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] },
    indisponiveis: ['n-02|azul'],
  };
}

export function produtoExemplo(sobrescrever: Partial<Produto> = {}): Produto {
  return {
    id: 'coleira-teste',
    nome: 'Coleira Teste',
    linha: 'pet',
    categoria: 'coleiras',
    ordem: 10,
    ativo: true,
    ref: '1000',
    resumo: 'Coleira de teste.',
    descricao: 'Descrição de teste.',
    ficha: [
      { rotulo: 'Material', valor: 'Couro' },
      { rotulo: 'Destorcedor', valor: 'Sim' },
      { rotulo: 'Cor', valor: 'Natural' },
    ],
    fotos: [{ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Coleira de teste', pontos: [] }],
    grade: { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: [],
    ...sobrescrever,
  };
}

export function conteudoExemplo(): Conteudo {
  return {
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
        subtitulo: 'Subtítulo de teste.',
        destaqueInicio: 'cinto-teste',
      },
    },
    linhas: [
      { id: 'profissional', nome: 'Linha Profissional', ordem: 1, abertura: 'Abertura profissional.', fotoAbertura: null, emBreve: false },
      { id: 'pet', nome: 'Linha Pet', ordem: 2, abertura: 'Abertura pet.', fotoAbertura: null, emBreve: false },
      { id: 'pecuaria', nome: 'Linha Pecuária', ordem: 3, abertura: 'Em breve.', fotoAbertura: null, emBreve: true },
    ],
    categorias: [
      { id: 'cintos-carpinteiro', linha: 'profissional', nome: 'Cintos para Carpinteiro', ordem: 1 },
      { id: 'bainhas', linha: 'profissional', nome: 'Bainhas para Facão', ordem: 2 },
      { id: 'coleiras', linha: 'pet', nome: 'Coleiras', ordem: 1 },
    ],
    cores: [
      { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
      { id: 'azul', nome: 'Azul', hex: '#1447C4' },
    ],
    produtos: [
      produtoExemplo({
        id: 'cinto-teste',
        nome: 'Cinto Teste',
        linha: 'profissional',
        categoria: 'cintos-carpinteiro',
        ref: '1727',
        fotos: [
          { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }] },
        ],
      }),
      produtoExemplo({
        id: 'bainha-teste',
        nome: 'Bainha Teste',
        linha: 'profissional',
        categoria: 'bainhas',
        ref: '23',
        fotos: [{ arquivo: 'bainha-teste-22222222.jpg', alt: 'Bainha de teste', pontos: [] }],
      }),
      produtoExemplo({ ref: null, grade: gradeTamanhoCor() }),
    ],
  };
}

export const FOTOS_EXEMPLO: ReadonlySet<string> = new Set([
  'cinto-teste-11111111.jpg',
  'bainha-teste-22222222.jpg',
  'coleira-teste-0a1b2c3d.jpg',
]);
