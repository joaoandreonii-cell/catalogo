// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { ListaUmEixo } from './ListaUmEixo';

const grade = gradeTamanhoCor();
grade.secundario = null;
grade.indisponiveis = [];
grade.principal!.valores[2] = { id: 'n-04', rotulo: 'Nº 04' }; // sem medida e sem ref
const visao = visaoDaGrade(produtoExemplo({ grade }), conteudoExemplo().cores);

function Lista({ refDestacada = null, precos }: { refDestacada?: string | null; precos?: Record<string, number> }) {
  const [quantidades, setQuantidades] = useState<Quantidades>({});
  return (
    <>
      <ListaUmEixo visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} precos={precos} />
      <output>{JSON.stringify(quantidades)}</output>
    </>
  );
}

describe('ListaUmEixo', () => {
  it('para quem entrou, o preço fica ao lado da medida e da ref, e o tamanho sem preço diz "sob consulta"', () => {
    render(<Lista precos={{ 'n-02': 780, 'n-03': 820 }} />);
    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
    expect(itens[0]).toHaveTextContent('1,5 × 33 cm · Ref. 1593 · R$ 7,80/un.');
    expect(itens[1]).toHaveTextContent('R$ 8,20/un.');
    // O Nº 04 não tem medida nem ref nem preço: só "sob consulta".
    expect(itens[2]).toHaveTextContent('Nº 04sob consulta');
  });

  it('sem os preços (visitante anônimo), nada de R$ nem "sob consulta"', () => {
    render(<Lista />);
    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
  });

  it('lista os valores com medida e ref, com um controle por valor', () => {
    render(<Lista />);
    const lista = screen.getByRole('list', { name: 'Tamanho' });
    const itens = within(lista).getAllByRole('listitem');
    expect(itens).toHaveLength(3);
    expect(itens[0]).toHaveTextContent('Nº 02');
    expect(itens[0]).toHaveTextContent('1,5 × 33 cm · Ref. 1593');
    expect(itens[2].textContent).not.toContain('Ref.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nº 03' }), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 04' }));
    expect(screen.getByRole('status')).toHaveTextContent('{"n-03":4,"n-04":1}');
  });

  it('destaca o valor da referência pedida', () => {
    render(<Lista refDestacada="1593" />);
    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
    expect(itens[0]).toHaveAttribute('aria-current', 'true');
    expect(itens.filter((li) => li.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('a variante com foto ligada mostra a miniatura dela, e as outras ficam sem imagem', () => {
    const comFoto = visaoDaGrade(produtoExemplo({ grade, fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
    render(<ListaUmEixo visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} />);
    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
    expect(itens[1].querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
    expect(itens[0].querySelector('img')).toBeNull();
    expect(itens[2].querySelector('img')).toBeNull();
  });

  it('sem foto ligada a nenhuma variante, a lista não tem miniaturas', () => {
    render(<Lista />);
    expect(screen.getByRole('list', { name: 'Tamanho' }).querySelector('img')).toBeNull();
  });
});
