// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { escreverXlsx, lerXlsx, type Celula } from '@/lib/precos/xlsx';
import { COLUNAS_DA_PLANILHA } from '@/lib/precos/planilha';
import { renderizarNoPainel } from './teste-central';
import { TelaDePrecos } from './TelaDePrecos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/precos' }));

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } },
  },
};

async function abrir() {
  const servidor = await criarServidorDeTeste({ ...arquivosDoRepositorioDeTeste(), 'content/precos.json': serializarJson(PUBLICADOS) });
  const painel = await renderizarNoPainel(<TelaDePrecos />, { servidor });
  const precos = () => {
    const { base, rascunho } = painel.central.obter();
    return precosDeTrabalho(base!, rascunho!);
  };
  return { ...painel, precos };
}

/** Escolhe o arquivo no campo escondido, como o "Importar planilha…" faz. */
function escolher(nome: string, bytes: Uint8Array) {
  fireEvent.click(screen.getByRole('button', { name: 'Importar planilha…' }));
  fireEvent.change(screen.getByLabelText('Planilha de preços para importar'), { target: { files: [new File([new Uint8Array(bytes)], nome)] } });
}

/** Uma planilha no formato da exportada, só com as linhas dadas (as colunas de guia vazias). */
function planilhaCom(linhas: [codigo: string, lojista: Celula, atacado: Celula][]): Uint8Array {
  return escreverXlsx({ aba: 'Preços', colunas: COLUNAS_DA_PLANILHA, linhas: linhas.map(([codigo, l, a]) => [null, null, null, null, null, l, a, codigo]) });
}

const lerBlob = (blob: Blob) =>
  new Promise<Uint8Array>((resolver) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(new Uint8Array(leitor.result as ArrayBuffer));
    leitor.readAsArrayBuffer(blob);
  });

describe('Baixar planilha (Excel) (spec da fase 8, §14.2)', () => {
  let baixados: { blob: Blob; nome: string }[];
  beforeEach(() => {
    baixados = [];
    let ultimo: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      ultimo = blob;
      return 'blob:planilha';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      baixados.push({ blob: ultimo!, nome: this.download });
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('baixa o .xlsx com os preços como a tela mostra agora (com o rascunho), com a data no nome', async () => {
    await abrir();
    const campo = screen.getByLabelText('Coleira Teste, Nº 03, preço Lojista');
    fireEvent.change(campo, { target: { value: '8,20' } });
    fireEvent.blur(campo);
    fireEvent.click(screen.getByRole('button', { name: 'Baixar planilha (Excel)' }));
    expect(baixados).toHaveLength(1);
    expect(baixados[0].nome).toMatch(/^precos-pacce-\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(baixados[0].blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const linhas = await lerXlsx(await lerBlob(baixados[0].blob));
    expect(linhas[0]).toEqual(['Linha', 'Produto', 'Tamanho ou variante', 'Medida', 'REF', 'Lojista', 'Atacado', 'Código (não altere)']);
    expect(linhas.find((l) => l[7] === 'coleira-teste/n-03')).toEqual(['Linha Pet', 'Coleira Teste', 'Nº 03', '1,5 × 36 cm', '1594', 8.2, null, 'coleira-teste/n-03']);
  });
});

describe('Importar planilha… (spec da fase 8, §14.3)', () => {
  it('mostra o resumo e, ao aplicar, muda só o rascunho e avisa', async () => {
    const { precos, central } = await abrir();
    escolher('precos.xlsx', planilhaCom([['coleira-teste/n-02', 8.4, 6.9], ['coleira-teste/n-03', '9,10', null], ['guia-teste/_', 1, 1]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('2 preços mudam:')).toBeInTheDocument();
    expect(within(dialogo.getByRole('list', { name: 'Preços que mudam' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Coleira Teste, Nº 02, Lojista: 7,80 → 8,40',
      'Coleira Teste, Nº 03, Lojista: sem preço → 9,10',
    ]);
    expect(dialogo.getByText('2 preços ficam iguais. Nada é publicado até você clicar em Publicar.')).toBeInTheDocument();
    expect(dialogo.getByText('Linha 4: o código guia-teste/_ não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.')).toBeInTheDocument();
    expect(dialogo.getByText('3 itens do catálogo não estão na planilha e ficam como estão.')).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(0);

    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar 2 mudanças' }));
    expect(precos().precos['coleira-teste']).toEqual({ 'n-02': { lojista: 840, atacado: 690 }, 'n-03': { lojista: 910 } });
    expect(screen.getByRole('status')).toHaveTextContent('Planilha importada: 2 preços mudaram. Confira e clique em Publicar, ou descarte as alterações.');
    expect(screen.getByLabelText('Coleira Teste, Nº 02, preço Lojista')).toHaveAccessibleDescription('Publicado: 7,80');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('o resumo diz quantos dos preços que mudam ficam sem preço (uma coluna esvaziada de propósito ou sem querer)', async () => {
    await abrir();
    escolher('precos.xlsx', planilhaCom([['cinto-teste/_', null, null], ['coleira-teste/n-02', 8.4, 6.9]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('3 preços mudam:')).toBeInTheDocument();
    expect(dialogo.getByText('2 deles ficam sem preço.')).toBeInTheDocument();
  });

  it('um preço só que fica sem preço usa o singular, e sem nenhum a frase não aparece', async () => {
    await abrir();
    escolher('precos.xlsx', planilhaCom([['cinto-teste/_', 89, null]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('1 preço muda:')).toBeInTheDocument();
    expect(dialogo.getByText('1 deles fica sem preço.')).toBeInTheDocument();
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }));
    escolher('outra.xlsx', planilhaCom([['cinto-teste/_', 95, 79]]));
    expect(await screen.findByText('1 preço muda:')).toBeInTheDocument();
    expect(screen.queryByText(/ficam? sem preço\.$/)).not.toBeInTheDocument();
  });

  it('um arquivo grande demais é recusado antes de o navegador lê-lo inteiro', async () => {
    await abrir();
    const ler = vi.spyOn(FileReader.prototype, 'readAsArrayBuffer');
    escolher('enorme.xlsx', new Uint8Array(2 * 1024 * 1024 + 1));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('O arquivo passa de 2 MB. A planilha de preços é bem menor: confira se escolheu o arquivo certo.')).toBeInTheDocument();
    expect(ler).not.toHaveBeenCalled();
    ler.mockRestore();
  });

  it('com erro na planilha, nada é importado e a janela lista o que corrigir', async () => {
    const { precos } = await abrir();
    escolher('precos.xlsx', planilhaCom([['coleira-teste/n-02', 'oito', 6.9]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('Nada foi importado.')).toBeInTheDocument();
    expect(within(dialogo.getByRole('list', { name: 'Erros da planilha' })).getByText('Linha 2, coluna Lojista: “oito” não é um preço.')).toBeInTheDocument();
    expect(dialogo.queryByRole('button', { name: /^Aplicar/ })).not.toBeInTheDocument();
    fireEvent.click(dialogo.getByRole('button', { name: 'Fechar' }));
    expect(precos()).toEqual(PUBLICADOS);
  });

  it('um arquivo que não é planilha é recusado com o que escolher', async () => {
    await abrir();
    escolher('catalogo.pdf', new TextEncoder().encode('%PDF-1.7'));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.')).toBeInTheDocument();
  });

  it('o CSV também importa, e Cancelar fecha sem mudar nada', async () => {
    const { precos } = await abrir();
    escolher('precos.csv', new TextEncoder().encode('Lojista;Atacado;Código (não altere)\r\n95,00;79,00;cinto-teste/_\r\n'));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    await waitFor(() => expect(dialogo.getByRole('list', { name: 'Preços que mudam' })).toHaveTextContent('Cinto Teste, Lojista: 89,00 → 95,00'));
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }));
    expect(precos()).toEqual(PUBLICADOS);
  });
});
