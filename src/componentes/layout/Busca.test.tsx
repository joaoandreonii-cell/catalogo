// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { Busca } from './Busca';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/' }));

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

function abrir(): HTMLDialogElement {
  fireEvent.click(screen.getByRole('button', { name: 'Buscar produto ou REF' }));
  return document.querySelector('dialog')!;
}

const campo = () => screen.getByRole('searchbox', { name: 'Buscar produto ou referência' });
const digitar = (texto: string) => fireEvent.change(campo(), { target: { value: texto } });

describe('Busca', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
    push.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('abre o painel, baixa o catálogo uma vez só e acha pelo nome', async () => {
    render(<Busca />);
    const dialogo = abrir();
    expect(dialogo).toHaveAttribute('open');
    expect(campo()).toHaveFocus();
    digitar('cinto');
    expect(await screen.findByRole('link', { name: /Cinto Teste/ })).toHaveAttribute('href', '/p/cinto-teste');
    expect(screen.getByText('1 resultado')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(dialogo).not.toHaveAttribute('open');
    abrir();
    expect(buscarArquivo).toHaveBeenCalledTimes(1);
    expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json');
  });

  it('referência de variação mostra "Nº 03 · Ref. 1594" e leva a ?ref=', async () => {
    render(<Busca />);
    abrir();
    digitar('1594');
    expect(await screen.findByRole('link', { name: /Nº 03 · Ref\. 1594/ })).toHaveAttribute('href', '/p/coleira-teste?ref=1594');
  });

  it('Enter vai para o primeiro resultado e fecha o painel', async () => {
    render(<Busca />);
    const dialogo = abrir();
    digitar('bainha');
    await screen.findByRole('link', { name: /Bainha Teste/ });
    fireEvent.submit(screen.getByRole('search'));
    expect(push).toHaveBeenCalledWith('/p/bainha-teste');
    expect(dialogo).not.toHaveAttribute('open');
  });

  it('as setas levam do campo aos resultados e de volta', async () => {
    render(<Busca />);
    abrir();
    digitar('159');
    const links = await screen.findAllByRole('link');
    expect(links).toHaveLength(3);
    fireEvent.keyDown(campo(), { key: 'ArrowDown' });
    expect(links[0]).toHaveFocus();
    fireEvent.keyDown(links[0], { key: 'ArrowDown' });
    expect(links[1]).toHaveFocus();
    fireEvent.keyDown(links[1], { key: 'ArrowUp' });
    fireEvent.keyDown(links[0], { key: 'ArrowUp' });
    expect(campo()).toHaveFocus();
  });

  it('avisa quando nada é encontrado', async () => {
    render(<Busca />);
    abrir();
    digitar('remo');
    expect(await screen.findByText('Nenhum produto encontrado para "remo".')).toBeInTheDocument();
  });

  it('se o catálogo não carregar, mostra o erro e "Tentar de novo" funciona', async () => {
    buscarArquivo.mockReset().mockResolvedValueOnce(falha()).mockResolvedValueOnce(ok());
    render(<Busca />);
    abrir();
    expect(await screen.findByText('Não foi possível carregar a busca.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    digitar('cinto');
    expect(await screen.findByRole('link', { name: /Cinto Teste/ })).toBeInTheDocument();
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });

  it('Esc dentro do campo preenchido fecha o painel de uma vez (o navegador só limparia o campo)', async () => {
    render(<Busca />);
    const dialogo = abrir();
    digitar('cinto');
    await screen.findByRole('link', { name: /Cinto Teste/ });
    const solto = fireEvent.keyDown(campo(), { key: 'Escape' });
    expect(solto).toBe(false);
    expect(dialogo).not.toHaveAttribute('open');
  });

  it('duas variações com a mesma ref aparecem as duas, sem chave repetida', async () => {
    const repetido = structuredClone(catalogo);
    const coleira = repetido.produtos.find((p) => p.id === 'coleira-teste')!;
    coleira.principal!.valores[1].ref = coleira.principal!.valores[0].ref;
    buscarArquivo.mockReset().mockResolvedValue({ ok: true, status: 200, json: async () => repetido } as Response);
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Busca />);
    abrir();
    digitar('1593');
    const links = await screen.findAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      expect.stringContaining('Nº 02 · Ref. 1593'),
      expect.stringContaining('Nº 03 · Ref. 1593'),
    ]);
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });

  it('depois de um erro, reabrir o painel tenta baixar o catálogo de novo', async () => {
    buscarArquivo.mockReset().mockResolvedValueOnce(falha()).mockResolvedValueOnce(ok());
    render(<Busca />);
    abrir();
    expect(await screen.findByText('Não foi possível carregar a busca.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    abrir();
    digitar('cinto');
    expect(await screen.findByRole('link', { name: /Cinto Teste/ })).toBeInTheDocument();
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });

  it('"Tentar de novo" devolve o foco ao campo, para quem usa teclado ou leitor de tela', async () => {
    buscarArquivo.mockReset().mockResolvedValueOnce(falha()).mockResolvedValueOnce(ok());
    render(<Busca />);
    abrir();
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    tentar.focus();
    fireEvent.click(tentar);
    expect(campo()).toHaveFocus();
  });

  it('"/" com o painel já aberto leva o foco de volta ao campo', () => {
    render(<Busca />);
    abrir();
    const fechar = screen.getByRole('button', { name: 'Fechar' });
    fechar.focus();
    expect(fechar).toHaveFocus();
    fireEvent.keyDown(fechar, { key: '/' });
    expect(campo()).toHaveFocus();
  });

  it('ao reabrir, a consulta anterior continua e vem selecionada, pronta para ser trocada', async () => {
    render(<Busca />);
    abrir();
    digitar('cinto');
    await screen.findByRole('link', { name: /Cinto Teste/ });
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    abrir();
    const entrada = campo() as HTMLInputElement;
    expect(entrada.value).toBe('cinto');
    expect([entrada.selectionStart, entrada.selectionEnd]).toEqual([0, 5]);
  });

  it('o atalho "/" abre o painel, mas não quando se digita num campo', () => {
    render(
      <>
        <input aria-label="Outro campo" />
        <Busca />
      </>,
    );
    const dialogo = document.querySelector('dialog')!;
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Outro campo' }), { key: '/' });
    expect(dialogo).not.toHaveAttribute('open');
    fireEvent.keyDown(document.body, { key: '/' });
    expect(dialogo).toHaveAttribute('open');
  });
});
