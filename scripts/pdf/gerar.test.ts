import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import type { Conteudo, Grade, Produto } from '../../src/lib/conteudo/esquemas';
import { conteudoExemplo, produtoExemplo } from '../../src/lib/conteudo/exemplo';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { LIMITES_PDF } from '../../src/lib/painel/limites-pdf';
import { mm } from './estilos';
import { prepararRecursosPdf, type RecursosPdf } from './fotos-pdf';
import { avisoDePaginas, avisoDeTamanho, gerarPdfs, linhaDoPdf } from './gerar';
import { lerPdf, type TextoPdf } from './ler-pdf';

/** Os 16 produtos do protótipo, como foram importados: uma cópia fixa. O `content/` de hoje muda pelo painel e não serve de gabarito. */
const CONTEUDO_INICIAL = path.resolve('scripts/fixtures/conteudo-inicial');
const GERADO_EM = new Date('2026-10-01T15:00:00-03:00');
const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
const RODAPE = 'PACCE COLEIRAS · EDIÇÃO 2026 · ATUALIZADO EM 01/10/2026';

/** Fotos de mentira (uma cor só) para cada foto do conteúdo, e um logo simples. Foto com "em-pe" no nome sai em pé. */
async function recursosDeTeste(c: Conteudo, dir: string): Promise<RecursosPdf> {
  const fotos = path.join(dir, 'fotos');
  fs.mkdirSync(fotos, { recursive: true });
  for (const arquivo of new Set(c.produtos.flatMap((p) => p.fotos.map((f) => f.arquivo)))) {
    const [width, height] = arquivo.includes('em-pe') ? [400, 800] : [600, 600];
    await sharp({ create: { width, height, channels: 3, background: { r: 200, g: 120, b: 60 } } })
      .jpeg()
      .toFile(path.join(fotos, arquivo));
  }
  const logo = path.join(dir, 'logo.svg');
  fs.writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" width="130" height="120"><rect width="130" height="120" fill="#F4F1EA"/></svg>');
  return prepararRecursosPdf(fotos, logo, path.join(dir, 'cache'));
}

/** O exemplo com um cinto de 40 tamanhos logo depois do cinto de teste: a tabela não cabe na página dele. */
function conteudoComCintoLongo(): Conteudo {
  const c = conteudoExemplo();
  const valores = Array.from({ length: 40 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida: `${30 + i} cm`, ref: String(2000 + i) }));
  c.produtos.push(
    produtoExemplo({
      id: 'cinto-longo',
      nome: 'Cinto Longo',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 20,
      ref: null,
      grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] },
    }),
  );
  return c;
}

async function gerarDeTeste(c: Conteudo) {
  const dir = criarDiretorioTemporario('pdfs-');
  const recursos = await recursosDeTeste(c, dir);
  const destinoDir = path.join(dir, 'pdf');
  const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
  const ler = (arquivo: string) => lerPdf(fs.readFileSync(path.join(destinoDir, arquivo)));
  return { destinoDir, gerados, ler };
}

const tamanhoDe = (textos: TextoPdf[], trecho: string) => textos.find((t) => t.texto.includes(trecho))?.tamanho;
const menorLetra = (textos: TextoPdf[]) => Math.min(...textos.map((t) => t.tamanho));

describe('gerarPdfs com o conteúdo de exemplo', () => {
  it('gera o completo e um por linha, com as páginas, os textos e os metadados esperados', async () => {
    const { destinoDir, gerados, ler } = await gerarDeTeste(conteudoExemplo());
    expect(gerados.map(({ arquivo, titulo, paginas }) => ({ arquivo, titulo, paginas }))).toEqual([
      { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', paginas: 7 },
      { arquivo: 'linha-profissional.pdf', titulo: 'Linha Profissional', paginas: 5 },
      { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', paginas: 4 },
    ]);
    expect(fs.readdirSync(destinoDir).sort()).toEqual(['catalogo-completo.pdf', 'linha-pet.pdf', 'linha-profissional.pdf']);

    const completo = await ler('catalogo-completo.pdf');
    expect(completo.paginas).toHaveLength(7); // nada continuou numa página a mais
    expect(completo.titulo).toBe('Pacce Coleiras · Catálogo completo · Edição 2026');
    expect(completo.idioma).toBe('pt-BR');
    const [capa, abertura, cinto, bainha, , coleira, contracapa] = completo.paginas;
    expect(capa).toContain('EDIÇÃO 2026 OUT/2026');
    expect(capa).toContain('FEITO PARA O TRABALHO.');
    expect(capa).toContain('COMPLETO · PROFISSIONAL + PET 3 PRODUTOS');
    expect(abertura).toContain('SEÇÃO 01 — 2 PRODUTOS LINHA PROFISSIONAL Abertura profissional.');
    expect(abertura).toContain(`${RODAPE} 02`);
    // A faixa azul: a linha, a categoria e o número da página; o rodapé, sem o número.
    expect(cinto).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 03 REF\. 1727 CINTO TESTE/);
    expect(cinto).toContain(RODAPE);
    expect(bainha).toMatch(/^LINHA PROFISSIONAL · BAINHAS PARA FACÃO 04 REF\. 23 BAINHA TESTE/);
    expect(coleira).toMatch(/^LINHA PET · COLEIRAS 06 REFS\. 1593 · 1594 · 1595 COLEIRA TESTE/);
    expect(coleira).toContain('FICHA TÉCNICA MATERIAL Couro DESTORCEDOR Sim COR Natural');
    expect(coleira).toContain('COR Preto Azul Sortidas TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
    expect(coleira).toContain('Não disponível: Nº 02 Azul Ver no catálogo online e fazer o pedido →');
    // O botão de cada página de produto abre o produto no site, onde se monta o pedido.
    expect(completo.links.slice(2, 6)).toEqual([
      ['https://catalogo-3yn.pages.dev/p/cinto-teste'],
      ['https://catalogo-3yn.pages.dev/p/bainha-teste'],
      [],
      ['https://catalogo-3yn.pages.dev/p/coleira-teste'],
    ]);
    expect(contracapa).toContain('COMO FAZER SEU PEDIDO');
    expect(contracapa).toContain('CATÁLOGO ONLINE catalogo-3yn.pages.dev WHATSAPP (49) 3555-2636 ENDEREÇO Rua Fortunato Melotto');
    expect(contracapa).not.toContain('INSTAGRAM');
    expect(contracapa).toContain('PACCE COLEIRAS · DESDE 1988 · PROCURANDO FAZER MELHOR');
    expect(completo.paginas.join(' ')).not.toContain('R$');
  });

  it('o PDF de uma linha só tem aquela linha e o QR code leva à página dela', async () => {
    const { ler } = await gerarDeTeste(conteudoExemplo());
    const pet = await ler('linha-pet.pdf');
    expect(pet.paginas).toHaveLength(4);
    expect(pet.titulo).toBe('Pacce Coleiras · Linha Pet · Edição 2026');
    expect(pet.paginas[0]).toContain('LINHA PET 1 PRODUTO');
    expect(pet.paginas.join(' ')).not.toContain('PROFISSIONAL');
    expect(pet.paginas[3]).toContain('catalogo-3yn.pages.dev/linha/pet');
  });

  it('a página do produto se lê no celular: o nome com 30 pt, os dados com 15 a 16 pt e nada menor que 10 pt', async () => {
    const { ler } = await gerarDeTeste(conteudoExemplo());
    const coleira = (await ler('linha-pet.pdf')).textos[2];
    expect(tamanhoDe(coleira, 'COLEIRA TESTE')).toBe(30);
    expect(tamanhoDe(coleira, 'Coleira de teste.')).toBe(16); // o resumo
    expect(tamanhoDe(coleira, 'Couro')).toBe(16); // um valor da ficha
    expect(tamanhoDe(coleira, 'Nº 02')).toBe(15); // a tabela de tamanhos
    expect(tamanhoDe(coleira, '1593')).toBe(15);
    expect(menorLetra(coleira)).toBe(10); // o rodapé
  });

  it('capa, aberturas e contracapa no azul-marinho, entre as páginas de produto claras, e nada nelas menor que 11 pt', async () => {
    const { ler } = await gerarDeTeste(conteudoExemplo());
    const { fundos, textos } = await ler('catalogo-completo.pdf');
    // capa, abertura da Profissional, cinto, bainha, abertura da Pet, coleira, contracapa
    expect(fundos).toEqual(['#133163', '#133163', '#eeece6', '#eeece6', '#133163', '#eeece6', '#133163']);
    for (const i of [0, 1, 4, 6]) expect(menorLetra(textos[i]), `página ${i + 1}`).toBeGreaterThanOrEqual(11);
    expect(tamanhoDe(textos[1], 'Abertura profissional.')).toBe(16);
    expect(tamanhoDe(textos[6], 'Monte a grade de tamanhos e cores de cada produto.')).toBe(16);
    expect(tamanhoDe(textos[6], '(49) 3555-2636')).toBe(16);
  });

  it('a data dos arquivos é a do build, a mesma impressa no rodapé', async () => {
    const { destinoDir } = await gerarDeTeste(conteudoExemplo());
    expect(fs.statSync(path.join(destinoDir, 'linha-pet.pdf')).mtime.toISOString()).toBe(GERADO_EM.toISOString());
  });

  it('apaga PDFs antigos da pasta (ex.: uma linha que ficou sem produtos)', async () => {
    const c = conteudoExemplo();
    c.produtos[2] = { ...c.produtos[2], ativo: false };
    const dir = criarDiretorioTemporario('pdfs-');
    const recursos = await recursosDeTeste(c, dir);
    const destinoDir = path.join(dir, 'pdf');
    fs.mkdirSync(destinoDir);
    fs.writeFileSync(path.join(destinoDir, 'linha-pet.pdf'), 'velho');
    await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
    expect(fs.readdirSync(destinoDir).sort()).toEqual(['catalogo-completo.pdf', 'linha-profissional.pdf']);
  });

  it('um eixo de texto sem tabela (como "Modelo") aparece em caixinhas, mesmo sendo o eixo secundário', async () => {
    const c = conteudoExemplo();
    const coleira = c.produtos[2];
    const modelo = { nome: 'Modelo', tipo: 'texto' as const, valores: [{ id: 'simples', rotulo: 'Simples' }, { id: 'duplo', rotulo: 'Duplo' }] };
    c.produtos[2] = { ...coleira, grade: { ...coleira.grade, secundario: modelo, indisponiveis: [] } };
    const { ler } = await gerarDeTeste(c);
    expect((await ler('linha-pet.pdf')).paginas[2]).toContain('MODELO Simples Duplo TAMANHO REF. MEDIDA');
  });

  it('o build conta as páginas do arquivo gerado e não avisa quando são as do documento', async () => {
    const { gerados } = await gerarDeTeste(conteudoExemplo());
    for (const pdf of gerados) {
      expect(pdf.paginasNoArquivo, pdf.arquivo).toBe(pdf.paginas);
      expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();
    }
  });

  it('o produto que não cabe continua na página seguinte, com a faixa repetida e a numeração certa, e o build avisa', async () => {
    const { gerados, ler } = await gerarDeTeste(conteudoComCintoLongo());
    const completo = gerados.find((p) => p.arquivo === 'catalogo-completo.pdf')!;
    expect([completo.paginas, completo.paginasNoArquivo]).toEqual([8, 9]);
    const { paginas, links } = await ler('catalogo-completo.pdf');
    expect(paginas[3]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 04 REFS\. 2000–2039 CINTO LONGO/);
    // A tabela continua na página seguinte, abaixo da faixa repetida e sem partir uma linha ao meio.
    expect(paginas[4]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 05 Nº \d\d 20\d\d \d\d cm /);
    expect(paginas[4]).toContain('Nº 40 2039 69 cm');
    expect(paginas[4]).toContain(RODAPE);
    // O botão de pedido fica no fim do produto, na página em que ele termina.
    expect([links[3], links[4]]).toEqual([[], ['https://catalogo-3yn.pages.dev/p/cinto-longo']]);
    // As páginas depois dele têm o número de verdade.
    expect(paginas[5]).toMatch(/^LINHA PROFISSIONAL · BAINHAS PARA FACÃO 06 /);
    expect(paginas[6]).toContain(`LINHA PET Abertura pet. ${RODAPE} 07`);
    expect(avisoDePaginas(completo)).toBe(
      'Aviso: catalogo-completo.pdf tem 9 páginas, mas o catálogo previa 8. Não coube numa página e continuou na seguinte: "Cinto Longo".',
    );
  });

  it('o aviso do build diz qual página não coube, também quando é uma abertura com texto enorme, e o log conta as páginas do arquivo', async () => {
    const c = conteudoExemplo();
    c.linhas.find((linha) => linha.id === 'pet')!.abertura = 'palavra '.repeat(1500);
    const { gerados } = await gerarDeTeste(c);
    const pet = gerados.find((p) => p.arquivo === 'linha-pet.pdf')!;
    expect(pet.paginasNoArquivo).toBeGreaterThan(pet.paginas);
    expect(avisoDePaginas(pet)).toBe(
      `Aviso: linha-pet.pdf tem ${pet.paginasNoArquivo} páginas, mas o catálogo previa ${pet.paginas}. Não coube numa página e continuou na seguinte: abertura "Linha Pet".`,
    );
    expect(linhaDoPdf(pet)).toMatch(new RegExp(`^  linha-pet\\.pdf: ${pet.paginasNoArquivo} páginas, `));
  });
});

describe('o acabamento do desenho em produtos mais cheios', () => {
  it('as legendas azuis das fotos das variantes têm a mesma altura, com o nome em 1 ou 2 linhas', async () => {
    const c = conteudoExemplo();
    const cintas = [
      { id: 'fivela', rotulo: 'Polipropileno com fivela', ref: '894' },
      { id: 'couro', rotulo: 'Couro', ref: '1548' },
      { id: 'pinhao', rotulo: 'Polipropileno com fecho, cor pinhão', ref: '1549' },
    ];
    c.produtos.push(
      produtoExemplo({
        id: 'cinto-tres-cintas',
        nome: 'Cinto de três cintas',
        linha: 'profissional',
        categoria: 'cintos-carpinteiro',
        ordem: 20,
        ref: null,
        fotos: cintas.map((cinta, i) => ({ arquivo: `cinto-tres-${String(i).repeat(8)}.jpg`, alt: `Cinta ${i + 1}`, pontos: [], variante: cinta.id })),
        grade: { principal: { nome: 'Cinta', tipo: 'texto', valores: cintas }, secundario: null, indisponiveis: [] },
      }),
    );
    const { ler } = await gerarDeTeste(c);
    const { paginas, preenchimentos } = await ler('linha-profissional.pdf');
    const pagina = paginas.findIndex((p) => p.includes('CINTO DE TRÊS CINTAS'));
    // A faixa azul tem a largura da página; as legendas, a de uma foto.
    const legendas = preenchimentos[pagina].filter((forma) => forma.cor === '#133163' && forma.largura < 300);
    expect(legendas).toHaveLength(3);
    expect(new Set(legendas.map((legenda) => legenda.altura)).size).toBe(1);
  });

  it('nenhuma amostra de cor é cortada ao meio quando a lista continua na página seguinte', async () => {
    const hexes = Array.from({ length: 40 }, (_, i) => `#${(0x203040 + i * 0x010203).toString(16)}`);
    // Mais ou menos itens de ficha deslocam a lista de cores para cima ou para baixo, e a quebra da página cai em pontos diferentes dela.
    for (const itensDeFicha of [2, 3, 4]) {
      const c = conteudoExemplo();
      c.cores.push(...hexes.map((hex, i) => ({ id: `cor-${i}`, nome: `Cor número ${i + 1}`, hex })));
      c.produtos = [
        ...c.produtos.filter((p) => p.linha !== 'pet'),
        produtoExemplo({
          id: 'coleira-muitas-cores',
          nome: 'Coleira de muitas cores',
          ficha: Array.from({ length: itensDeFicha }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'Valor curto' })),
          grade: {
            principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'p', rotulo: 'P' }] },
            secundario: { nome: 'Cor', tipo: 'cor', valores: hexes.map((_, i) => ({ id: `cor-${i}` })) },
            indisponiveis: [],
          },
        }),
      ];
      const { gerados, ler } = await gerarDeTeste(c);
      expect(gerados.find((p) => p.arquivo === 'linha-pet.pdf')!.paginasNoArquivo, `${itensDeFicha} itens: o produto continua na página seguinte`).toBeGreaterThan(4);
      const { preenchimentos } = await ler('linha-pet.pdf');
      // As 4 primeiras cores também listram a amostra das Sortidas: ficam de fora, para cada cor ter um só preenchimento.
      for (const hex of hexes.slice(4)) {
        const amostras = preenchimentos.flat().filter((forma) => forma.cor === hex);
        expect(amostras, `${itensDeFicha} itens: ${hex}`).toHaveLength(1);
        expect(amostras[0].altura).toBeCloseTo(mm(5.5), 0);
      }
    }
  });

  it('um valor de ficha tão longo que não cabe numa página continua na seguinte, sem perder o fim do texto', async () => {
    const palavras = Array.from({ length: 400 }, (_, i) => `p${String(i + 1).padStart(3, '0')}`);
    const c = conteudoExemplo();
    c.produtos = [
      ...c.produtos.filter((p) => p.linha !== 'pet'),
      produtoExemplo({ id: 'coleira-ficha-enorme', nome: 'Coleira de ficha enorme', ficha: [{ rotulo: 'Detalhes', valor: palavras.join(' ') }] }),
    ];
    const { ler } = await gerarDeTeste(c);
    const { textos } = await ler('linha-pet.pdf');
    // O que passa do pé da página não aparece: o texto visível de todas as páginas tem de ter a primeira e a última palavra.
    const visivel = textos.flat().filter((texto) => texto.dentroDaPagina).map((texto) => texto.texto).join(' ');
    expect(visivel).toContain('p001');
    expect(visivel).toContain('p400');
  });

  it('nenhuma caixinha de valor é cortada ao meio quando a lista continua na página seguinte', async () => {
    const c = conteudoExemplo();
    c.produtos = [
      ...c.produtos.filter((p) => p.linha !== 'pet'),
      produtoExemplo({
        id: 'coleira-muitos-modelos',
        nome: 'Coleira de muitos modelos',
        grade: { principal: { nome: 'Modelo', tipo: 'texto', valores: Array.from({ length: 150 }, (_, i) => ({ id: `m-${i}`, rotulo: `Modelo ${i + 1}` })) }, secundario: null, indisponiveis: [] },
      }),
    ];
    const { gerados, ler } = await gerarDeTeste(c);
    expect(gerados.find((p) => p.arquivo === 'linha-pet.pdf')!.paginasNoArquivo).toBeGreaterThan(4);
    const { contornos } = await ler('linha-pet.pdf');
    // Cada caixinha tem um lado esquerdo e um direito com a altura inteira dela; um lado mais baixo é uma caixinha cortada.
    // (O botão de pedido também tem lados azuis, mais altos que uma caixinha.)
    const lados = contornos.flat().filter((forma) => forma.cor === '#133163' && forma.largura === 0 && forma.altura < 30);
    expect(lados).toHaveLength(2 * 150);
    expect(Math.min(...lados.map((lado) => lado.altura))).toBeCloseTo(Math.max(...lados.map((lado) => lado.altura)), 0);
  });
});

describe('produto de uma foto com a ficha mais alta que a página', () => {
  it('a ficha começa na primeira página, ao lado da foto, e só o que não cabe continua na seguinte', async () => {
    const c = conteudoExemplo();
    const ficha = Array.from({ length: 12 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'palavra '.repeat(7).trim() }));
    const valores = Array.from({ length: 13 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida: '4 × 81 cm', ref: String(1590 + i) }));
    c.produtos = [
      ...c.produtos.filter((p) => p.linha !== 'pet'),
      produtoExemplo({ id: 'coleira-ficha-longa', nome: 'Coleira de ficha longa', ficha, grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] } }),
    ];
    const { gerados, ler } = await gerarDeTeste(c);
    const pet = gerados.find((p) => p.arquivo === 'linha-pet.pdf')!;
    const { paginas } = await ler('linha-pet.pdf');
    // A página 3 é a primeira do produto (depois da capa e da abertura): com a foto esticada até o fim da ficha, ela ficava só com o cabeçalho e a foto.
    expect(paginas[2]).toContain('FICHA TÉCNICA');
    expect(pet.paginasNoArquivo - pet.paginas).toBe(1);
  });
});

describe('os limites do painel (spec da 7c, §4.3) valem no PDF', () => {
  const tamanhos = (n: number, medida = '4 × 81 cm'): Grade => ({
    principal: { nome: 'Tamanho', tipo: 'texto', valores: Array.from({ length: n }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida, ref: String(1590 + i) })) },
    secundario: null,
    indisponiveis: [],
  });
  const itens = (n: number) => Array.from({ length: n }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'Valor curto' }));

  /** A Linha Pet só com um produto comum, como os do catálogo: nome de 1 linha, resumo de 1 linha, 3 itens de ficha e sem cores. */
  async function lerProdutoComum(sobrescrever: Partial<Produto>) {
    const c = conteudoExemplo();
    c.produtos = [
      ...c.produtos.filter((p) => p.linha !== 'pet'),
      produtoExemplo({
        id: 'coleira-comum',
        nome: 'Coleira de couro cromo sem destorcedor',
        resumo: 'Coleira clássica em couro cromo, resistente à água, à sujeira e ao desgaste.',
        ficha: [
          { rotulo: 'Couro', valor: 'Cromo' },
          { rotulo: 'Destorcedor', valor: 'Não' },
          { rotulo: 'Resistência', valor: 'Água, sujeira e desgaste' },
        ],
        grade: tamanhos(6),
        ...sobrescrever,
      }),
    ];
    const { ler } = await gerarDeTeste(c);
    const pet = await ler('linha-pet.pdf');
    // Sem a capa, a abertura e a contracapa: as páginas do produto.
    return { paginas: pet.paginas.length - 3, textos: pet.textos[2] };
  }

  it('no limite, o nome fica em 2 linhas, a medida numa linha da tabela e o valor da ficha em 3 linhas', async () => {
    const frase = 'Coleira de couro natural atanado dupla com destorcedor fivela de metal argola soldada reforçada';
    const nome = await lerProdutoComum({ nome: frase.slice(0, LIMITES_PDF.nome) });
    expect(nome.textos.filter((t) => t.tamanho === 25)).toHaveLength(2);
    const medidaNoLimite = '2,5 × 47,5 cm';
    expect(medidaNoLimite).toHaveLength(LIMITES_PDF.medida);
    const medida = await lerProdutoComum({ grade: tamanhos(6, medidaNoLimite) });
    expect(medida.textos.filter((t) => t.texto === medidaNoLimite)).toHaveLength(6); // as 6 linhas, sem quebrar
    const texto = 'Couro atanado natural curtido em tanino, sem tingimento, costurado com linha sintética resistente à umidade';
    const ficha = await lerProdutoComum({ ficha: [{ rotulo: 'Material', valor: texto.slice(0, LIMITES_PDF.valorDaFicha) }] });
    expect(ficha.textos.filter((t) => t.tamanho === 16 && texto.includes(t.texto.trim()))).toHaveLength(3);
  });

  it(`até ${LIMITES_PDF.valoresNumaPagina} tamanhos o produto comum cabe numa página; com um a mais, ocupa 2`, async () => {
    expect((await lerProdutoComum({ grade: tamanhos(LIMITES_PDF.valoresNumaPagina) })).paginas).toBe(1);
    expect((await lerProdutoComum({ grade: tamanhos(LIMITES_PDF.valoresNumaPagina + 1) })).paginas).toBe(2);
  });

  it('com 60 valores, o limite do PDF, o produto passa de uma página (o painel avisa)', async () => {
    expect((await lerProdutoComum({ grade: tamanhos(LIMITES_PDF.valores) })).paginas).toBeGreaterThan(1);
  });

  it(`com 13 tamanhos, até ${LIMITES_PDF.itensDaFicha} itens de ficha cabem ao lado da foto; com um a mais, o produto ocupa 2 páginas`, async () => {
    expect((await lerProdutoComum({ grade: tamanhos(13), ficha: itens(LIMITES_PDF.itensDaFicha) })).paginas).toBe(1);
    expect((await lerProdutoComum({ grade: tamanhos(13), ficha: itens(LIMITES_PDF.itensDaFicha + 1) })).paginas).toBe(2);
  });
});

describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
  it('os 12 produtos da cópia fixa: 3 PDFs com um produto por página, nada continuando e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
    const c = obterConteudo(CONTEUDO_INICIAL);
    const dir = criarDiretorioTemporario('pdfs-reais-');
    const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-completo-clara.svg'), path.join(dir, 'cache'));
    const destinoDir = path.join(dir, 'pdf');
    const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
    expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
      ['catalogo-completo.pdf', 16],
      ['linha-profissional.pdf', 9],
      ['linha-pet.pdf', 9],
    ]);
    expect(gerados[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
    for (const pdf of gerados) expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();

    const completo = await lerPdf(fs.readFileSync(path.join(destinoDir, 'catalogo-completo.pdf')));
    expect(completo.paginas).toHaveLength(16);
    const texto = completo.paginas.join(' ');
    for (const produto of c.produtos) expect(texto, produto.id).toContain(produto.nome.toUpperCase());
    expect(texto).toContain('REFS. 1593–1782');
    expect(texto).toContain('Nº 14 1782 4 × 81 cm');
    // Nos cintos, cada cinta na sua foto, com o nome e a REF embaixo; sem a tabela "Cinta / Ref.", que as legendas já cobrem.
    expect(texto).toContain('REFS. 1727 · 1690 CINTO PARA CARPINTEIRO EM COURO CROMO');
    expect(texto).toContain('Polipropileno REF. 1727 Couro REF. 1690 FICHA TÉCNICA');
    expect(texto).toContain('Polipropileno com fivela REF. 894 Couro REF. 1548 Polipropileno com fecho, cor pinhão REF. 1549 FICHA TÉCNICA');
    expect(texto).not.toContain('CINTA REF.');
    expect(texto).toContain('COR Preto Amarelo Verde-musgo Azul Vermelho Lilás Rosa Verde Sortidas');
    // Toda página de produto (as que começam pela faixa) se lê no celular.
    completo.paginas.forEach((pagina, i) => {
      if (pagina.startsWith('LINHA ')) expect(menorLetra(completo.textos[i]), `página ${i + 1}`).toBeGreaterThanOrEqual(10);
    });
  });
});

describe('avisoDeTamanho', () => {
  it('avisa só quando o PDF passa de 15 MB (o build não falha)', () => {
    const pdf = { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', paginas: 12, paginasNoArquivo: 12, continuaram: [] };
    expect(avisoDeTamanho({ ...pdf, bytes: 15 * 1024 * 1024 })).toBeNull();
    expect(avisoDeTamanho({ ...pdf, bytes: 16 * 1024 * 1024 })).toBe(
      'Aviso: catalogo-completo.pdf tem 16,0 MB, acima de 15 MB. Reduza as fotos ou divida o catálogo.',
    );
  });
});
