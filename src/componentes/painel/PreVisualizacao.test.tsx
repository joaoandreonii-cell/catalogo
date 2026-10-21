// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { PreVisualizacao } from './PreVisualizacao';
import { ContextoDaCentral } from './ProvedorDoPainel';
import { renderizarNoPainel } from './teste-central';
import { gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Produto } from '@/lib/conteudo/esquemas';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

async function previa(produto: Produto) {
  const painel = await renderizarNoPainel(<div />);
  const conteudo = painel.central.obter().conteudo!;
  // Dentro da central, como no painel: o endereço das fotos publicadas depende do commit que o site mostra.
  painel.resultado.rerender(
    <ContextoDaCentral.Provider value={painel.central}>
      <PreVisualizacao produto={produto} conteudo={conteudo} />
    </ContextoDaCentral.Provider>,
  );
  return painel;
}

describe('PreVisualizacao — o cartão (spec §8.3)', () => {
  it('mostra o que o cartão do site mostra: referências, categoria, foto, nome, resumo da grade e o botão', async () => {
    const { servidor } = await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
    expect(within(cartao).getByText('Coleiras')).toBeInTheDocument();
    expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
    expect(within(cartao).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    expect(within(cartao).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
    expect(within(cartao).getByLabelText('Cores: Preto, Azul ou sortidas')).toBeInTheDocument();
    expect(within(cartao).getByText('+ Montar grade')).toBeInTheDocument();
    expect(within(cartao).queryByRole('link')).toBeNull();
  });

  it('um produto sem grade mostra "+ Adicionar" e os dois primeiros itens da ficha', async () => {
    await previa(produtoExemplo());
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('+ Adicionar')).toBeInTheDocument();
    expect(within(cartao).getByText('Material')).toBeInTheDocument();
    expect(within(cartao).getByText('Destorcedor')).toBeInTheDocument();
    expect(within(cartao).queryByText('Natural')).toBeNull();
  });

  it('foto recém-publicada que o site ainda não gerou: "Processando" no lugar da imagem quebrada, no cartão e na página', async () => {
    await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    fireEvent.error(within(cartao).getByRole('img', { name: 'Coleira de teste' }));
    expect(within(cartao).getByRole('img', { name: 'Coleira de teste (processando)' })).toHaveTextContent('Processando');
    fireEvent.click(screen.getByRole('button', { name: 'Página do produto' }));
    const pagina = screen.getByRole('article', { name: 'Página do produto' });
    fireEvent.error(within(pagina).getAllByRole('img', { name: 'Coleira de teste' })[0]);
    expect(within(pagina).getByRole('img', { name: 'Coleira de teste (processando)' })).toHaveTextContent('Processando');
  });

  it('sem foto e sem nome, avisa em vez de quebrar', async () => {
    await previa(produtoExemplo({ nome: '', fotos: [] }));
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('Sem foto ainda')).toBeInTheDocument();
    expect(within(cartao).getByRole('heading', { name: 'Produto sem nome' })).toBeInTheDocument();
  });
});

describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
  const abrirPagina = () => fireEvent.click(screen.getByRole('button', { name: 'Página do produto' }));

  it('os dois botões escolhem o que ver (e dizem qual está escolhido)', async () => {
    await previa(produtoExemplo());
    expect(screen.getByRole('button', { name: 'Cartão' })).toHaveAttribute('aria-pressed', 'true');
    abrirPagina();
    expect(screen.getByRole('button', { name: 'Página do produto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('article', { name: 'Cartão do produto' })).toBeNull();
    expect(screen.getByRole('article', { name: 'Página do produto' })).toBeInTheDocument();
  });

  it('mostra nome, descrição em parágrafos, ficha técnica, medidas e o resumo da grade', async () => {
    await previa(produtoExemplo({ descricao: 'Primeiro parágrafo.\n\nSegundo parágrafo.', ref: null, grade: gradeTamanhoCor() }));
    abrirPagina();
    const pagina = screen.getByRole('article', { name: 'Página do produto' });
    expect(within(pagina).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    expect(within(pagina).getByText('Primeiro parágrafo.')).toBeInTheDocument();
    expect(within(pagina).getByText('Segundo parágrafo.')).toBeInTheDocument();
    expect(within(pagina).getByRole('table', { name: 'Ficha técnica' })).toBeInTheDocument();
    const medidas = within(pagina).getByRole('table', { name: 'Medidas' });
    expect(within(medidas).getByText('1,5 × 33 cm')).toBeInTheDocument();
    const grade = within(pagina).getByRole('region', { name: 'Resumo da grade' });
    expect(within(grade).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
    expect(within(grade).getByLabelText('Cores: Preto, Azul ou sortidas')).toBeInTheDocument();
  });

  it('a descrição sai formatada, como no site: subtítulo e lista', async () => {
    await previa(produtoExemplo({ descricao: 'Couro **atanado**.\n\n## Cuidados\n- Limpe com pano úmido' }));
    abrirPagina();
    const pagina = screen.getByRole('article', { name: 'Página do produto' });
    expect(within(pagina).getByRole('heading', { level: 4, name: 'Cuidados' })).toBeInTheDocument();
    expect(within(pagina).getByText('Limpe com pano úmido').closest('li')).not.toBeNull();
    expect(within(pagina).getByText('atanado').tagName).toBe('STRONG');
  });

  it('os pontos de anatomia aparecem sobre a foto, com a legenda', async () => {
    const painel = await renderizarNoPainel(<div />);
    const conteudo = painel.central.obter().conteudo!;
    const cinto = conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    painel.resultado.rerender(<PreVisualizacao produto={cinto} conteudo={conteudo} />);
    abrirPagina();
    const marcador = screen.getByRole('img', { name: 'Ponto A: Porta-pregos' });
    expect(marcador).toHaveStyle({ left: '50%', top: '50%' });
    expect(screen.getByText('Porta-pregos')).toBeInTheDocument();
  });

  it('com mais de uma foto, as miniaturas trocam a foto mostrada', async () => {
    const produto = produtoExemplo({
      fotos: [
        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Verso', pontos: [{ x: 10, y: 20, texto: 'Argola' }] },
      ],
    });
    const { servidor } = await previa(produto);
    abrirPagina();
    expect(screen.getByRole('img', { name: 'Frente' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Ponto A: Argola' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
    expect(screen.getByRole('img', { name: 'Verso' })).toHaveAttribute('src', `/img/coleira-teste-4e5f6a7b-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
    expect(screen.getByRole('img', { name: 'Ponto A: Argola' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver a foto 2 de 2' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('a foto ligada a uma variante mostra o nome e a REF dela, como no site', async () => {
    const produto = produtoExemplo({
      ref: null,
      grade: gradeTamanhoCor(),
      fotos: [
        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
      ],
    });
    await previa(produto);
    abrirPagina();
    const pagina = screen.getByRole('article', { name: 'Página do produto' });
    expect(within(pagina).queryByText(/· Ref\./)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
    expect(within(pagina).getByText('Nº 03 · Ref. 1594')).toBeInTheDocument();
  });

  it('se a foto mostrada sai da lista, volta para a última que existe', async () => {
    const duas = produtoExemplo({
      fotos: [
        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Verso', pontos: [] },
      ],
    });
    const painel = await previa(duas);
    abrirPagina();
    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
    painel.resultado.rerender(<PreVisualizacao produto={{ ...duas, fotos: duas.fotos.slice(0, 1) }} conteudo={painel.central.obter().conteudo!} />);
    expect(screen.getByRole('img', { name: 'Frente' })).toBeInTheDocument();
  });
});

describe('PreVisualizacao dentro do editor', () => {
  it('acompanha o que se digita, sem publicar nada', async () => {
    const { central } = await renderizarNoPainel(<EditorDeProduto />);
    const painel = screen.getByRole('complementary', { name: 'Pré-visualização' });
    expect(within(painel).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Coleira Nova' } });
    expect(within(painel).getByRole('heading', { name: 'Coleira Nova' })).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(1);
  });

  it('no celular, o botão abre e fecha a pré-visualização', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const botao = screen.getByRole('button', { name: 'Ver como vai ficar' });
    const area = document.getElementById('previa-do-produto')!;
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(area).toHaveClass('hidden');
    fireEvent.click(botao);
    expect(screen.getByRole('button', { name: 'Esconder como vai ficar' })).toHaveAttribute('aria-expanded', 'true');
    expect(area).toHaveClass('block');
    expect(area).not.toHaveClass('hidden');
  });
});
