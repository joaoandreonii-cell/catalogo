import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { conteudoExemplo, produtoExemplo } from '../../src/lib/conteudo/exemplo';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { prepararRecursosPdf, type RecursosPdf } from './fotos-pdf';
import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './gerar';
import { lerPdf } from './ler-pdf';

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

/** A Linha Pet com duas coleiras no limite da meia página (nome longo, resumo de 180 caracteres, 6 itens de ficha, 14 valores, 8 cores). */
function conteudoComDuasColeirasPesadas(medida: string): Conteudo {
  const c = conteudoExemplo();
  const cores = ['amarelo', 'verde-musgo', 'vermelho', 'lilas', 'rosa', 'verde'];
  c.cores.push(...cores.map((id, i) => ({ id, nome: `Cor ${id}`, hex: `#${String(i + 1).repeat(6)}` })));
  const pesado = (id: string, ordem: number) =>
    produtoExemplo({
      id,
      ordem,
      nome: 'Coleira Dupla de Polipropileno Reforçada com Fivela de Metal e Argola Soldada Extra',
      resumo: 'Coleira resistente e durável, com camada dupla de polipropileno, fivela de metal e argola soldada, leve, confortável e fácil de limpar com um pano úmido, em 14 tamanhos e 8 cores.',
      ficha: Array.from({ length: 6 }, (_, i) => ({ rotulo: `Característica ${i + 1}`, valor: 'Valor longo que ocupa quase a linha inteira da ficha técnica' })),
      fotos: [{ arquivo: `${id}-em-pe-00000000.jpg`, alt: 'Foto em pé', pontos: [] }],
      grade: {
        principal: {
          nome: 'Tamanho',
          tipo: 'texto',
          valores: Array.from({ length: 14 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida, ref: String(1590 + i) })),
        },
        secundario: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }, ...cores.map((idCor) => ({ id: idCor }))] },
        indisponiveis: ['n-1|lilas', 'n-2|rosa', 'n-3|verde'],
      },
    });
  c.produtos[2] = pesado('coleira-a', 10);
  c.produtos.push(pesado('coleira-b', 20));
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
    expect(completo.paginas).toHaveLength(7); // nada transbordou para uma página a mais
    expect(completo.titulo).toBe('Pacce Coleiras · Catálogo completo · Edição 2026');
    expect(completo.idioma).toBe('pt-BR');
    const [capa, abertura, cinto, bainha, , coleira, contracapa] = completo.paginas;
    expect(capa).toContain('EDIÇÃO 2026 OUT/2026');
    expect(capa).toContain('FEITO PARA O TRABALHO.');
    expect(capa).toContain('COMPLETO · PROFISSIONAL + PET 3 PRODUTOS');
    expect(abertura).toContain('SEÇÃO 01 — 2 PRODUTOS LINHA PROFISSIONAL Abertura profissional.');
    expect(cinto).toMatch(/^LINHA PROFISSIONAL CINTOS PARA CARPINTEIRO REF\. 1727 CINTO TESTE/);
    expect(cinto).toContain(`${RODAPE} 03`);
    expect(bainha).toMatch(/^LINHA PROFISSIONAL BAINHAS PARA FACÃO REF\. 23 BAINHA TESTE/);
    expect(coleira).toContain('REFS. 1593 · 1594 · 1595 COLEIRA TESTE');
    expect(coleira).toContain('COR Preto · Azul · ou sortidas TAMANHO REF. MEDIDA');
    expect(coleira).toContain('TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
    expect(coleira).toContain('Não disponível: Nº 02 Azul');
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

  it('meia página no pior caso cabe na metade, nas duas metades, mesmo com foto em pé', async () => {
    const c = conteudoComDuasColeirasPesadas('2,5 × 47 cm');
    const { ler } = await gerarDeTeste(c);
    const pet = await ler('linha-pet.pdf');
    expect(pet.paginas).toHaveLength(4); // capa, abertura, as duas coleiras na mesma página, contracapa
    expect(pet.paginas[2].match(/COLEIRA DUPLA DE POLIPROPILENO REFORÇADA/g)).toHaveLength(2);
    expect(pet.paginas[2].match(/Não disponível: Nº 01 Cor lilas, Nº 02 Cor rosa, Nº 03 Cor verde/g)).toHaveLength(2);
    expect(pet.paginas[2]).toContain(`${RODAPE} 03`);
  });

  it('o build conta as páginas do arquivo gerado e não avisa quando são as do documento', async () => {
    const { gerados } = await gerarDeTeste(conteudoComDuasColeirasPesadas('2,5 × 47 cm'));
    for (const pdf of gerados) {
      expect(pdf.paginasNoArquivo, pdf.arquivo).toBe(pdf.paginas);
      expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();
    }
  });

  it('conteúdo que transborda a meia página gera uma página a mais, e o build avisa em vez de seguir em silêncio', async () => {
    // Medida de 22 caracteres: a coluna "Medida" quebra de linha e empurra o rodapé para uma página só dele.
    const { gerados, ler } = await gerarDeTeste(conteudoComDuasColeirasPesadas('2,5 cm largura × 47 cm'));
    const pet = gerados.find((p) => p.arquivo === 'linha-pet.pdf')!;
    const lido = await ler('linha-pet.pdf');
    expect(pet.paginas).toBe(4);
    expect(lido.paginas.length).toBeGreaterThan(4); // a prova de que transbordou
    expect(pet.paginasNoArquivo).toBe(lido.paginas.length);
    expect(avisoDePaginas(pet)).toBe(`Aviso: linha-pet.pdf tem ${pet.paginasNoArquivo} páginas, mas o catálogo previa 4. Algum produto não coube na metade da página (nome, medida ou ficha longos): a numeração e o rodapé saem errados.`);
  });

  it('página inteira: fotos empilhadas, ficha completa e tabela em 2 blocos, sem transbordar', async () => {
    const c = conteudoExemplo();
    const valores = Array.from({ length: 20 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida: `${30 + i} cm` }));
    c.produtos.push(
      produtoExemplo({
        id: 'coleira-grande',
        nome: 'Coleira Grande',
        ordem: 20,
        ficha: Array.from({ length: 8 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: `Valor ${i + 1}` })),
        fotos: [
          { arquivo: 'coleira-grande-aaaaaaaa.jpg', alt: 'Frente', pontos: [] },
          { arquivo: 'coleira-grande-bbbbbbbb.jpg', alt: 'Verso', pontos: [] },
        ],
        grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] },
      }),
    );
    const { ler } = await gerarDeTeste(c);
    const pet = await ler('linha-pet.pdf');
    expect(pet.paginas).toHaveLength(5); // capa, abertura, coleira-teste (só em cima), coleira grande, contracapa
    const inteira = pet.paginas[3];
    expect(inteira).toMatch(/^LINHA PET COLEIRAS REF\. 1000 COLEIRA GRANDE/);
    expect(inteira).toContain('ITEM 8 Valor 8');
    expect(inteira).toContain('Nº 01 30 cm');
    expect(inteira).toContain('Nº 20 49 cm');
    expect(inteira).toContain(`${RODAPE} 04`);
  });
});

describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
  it('os 12 produtos da cópia fixa (16 iniciais, com os cintos mesclados): 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
    const c = obterConteudo(CONTEUDO_INICIAL);
    const dir = criarDiretorioTemporario('pdfs-reais-');
    const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-completo-clara.svg'), path.join(dir, 'cache'));
    const destinoDir = path.join(dir, 'pdf');
    const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
    expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
      ['catalogo-completo.pdf', 10],
      ['linha-profissional.pdf', 6],
      ['linha-pet.pdf', 6],
    ]);
    expect(gerados[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
    for (const pdf of gerados) expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();

    const completo = await lerPdf(fs.readFileSync(path.join(destinoDir, 'catalogo-completo.pdf')));
    expect(completo.paginas).toHaveLength(10);
    const texto = completo.paginas.join(' ');
    for (const produto of c.produtos) expect(texto, produto.id).toContain(produto.nome.toUpperCase());
    expect(texto).toContain('REFS. 1593–1782');
    expect(texto).toContain('Nº 14 1782 4 × 81 cm');
    // O cinto mesclado sai com a tabela Cinta / Ref. (spec da 7b, §3.1); as fotos das variantes entram com o PDF novo (7c).
    expect(texto).toContain('REFS. 1727 · 1690 CINTO PARA CARPINTEIRO EM COURO CROMO');
    expect(texto).toContain('CINTA REF. Polipropileno 1727 Couro 1690');
    expect(texto).toContain('COR Preto · Amarelo · Verde-musgo · Azul · Vermelho · Lilás · Rosa · Verde · ou sortidas');
  });
});

describe('avisoDeTamanho', () => {
  it('avisa só quando o PDF passa de 15 MB (o build não falha)', () => {
    const pdf = { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', paginas: 12, paginasNoArquivo: 12 };
    expect(avisoDeTamanho({ ...pdf, bytes: 15 * 1024 * 1024 })).toBeNull();
    expect(avisoDeTamanho({ ...pdf, bytes: 16 * 1024 * 1024 })).toBe(
      'Aviso: catalogo-completo.pdf tem 16,0 MB, acima de 15 MB. Reduza as fotos ou divida o catálogo.',
    );
  });
});
