// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor } from '@/lib/conteudo/exemplo';
import { medidasDaGrade, type Medidas } from '@/lib/grade/medidas';
import { TabelaMedidas } from './TabelaMedidas';
import { TabelaMedidasComRef } from './TabelaMedidasComRef';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

const medidas = medidasDaGrade(gradeTamanhoCor(), conteudoExemplo().cores)!;
const linhasDoCorpo = () => within(screen.getByRole('table', { name: 'Medidas' })).getAllByRole('row').slice(1);

describe('TabelaMedidas', () => {
  it('tem as colunas Tamanho · Ref. · Medida, na ordem do PDF', () => {
    render(<TabelaMedidas medidas={medidas} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Ref.', 'Medida']);
    const [primeira] = linhasDoCorpo();
    expect(within(primeira).getByRole('rowheader')).toHaveTextContent('Nº 02');
    expect(within(primeira).getAllByRole('cell').map((td) => td.textContent)).toEqual(['1593', '1,5 × 33 cm']);
  });

  it('esconde a coluna sem dados e usa "—" no valor que falta', () => {
    const semRef: Medidas = {
      nomeEixo: 'Tamanho',
      temRef: false,
      temMedida: true,
      linhas: [
        { id: 'n-08', rotulo: 'Nº 08', ref: null, medida: '51 cm' },
        { id: 'n-09', rotulo: 'Nº 09', ref: null, medida: null },
      ],
    };
    render(<TabelaMedidas medidas={semRef} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida']);
    expect(within(linhasDoCorpo()[1]).getByRole('cell')).toHaveTextContent('—');
  });

  it('sem medida nenhuma (variantes de cinta com REF própria), o título é "Referências"', () => {
    const cintas: Medidas = {
      nomeEixo: 'Cinta',
      temRef: true,
      temMedida: false,
      linhas: [
        { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727', medida: null },
        { id: 'couro', rotulo: 'Couro', ref: '1690', medida: null },
      ],
    };
    render(<TabelaMedidas medidas={cintas} refDestacada={null} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Referências');
    const tabela = screen.getByRole('table', { name: 'Referências' });
    expect(within(tabela).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Cinta', 'Ref.']);
  });

  it('destaca só a linha da referência pedida', () => {
    render(<TabelaMedidas medidas={medidas} refDestacada="1594" />);
    const linhas = linhasDoCorpo();
    expect(linhas[1]).toHaveAttribute('aria-current', 'true');
    expect(linhas.filter((tr) => tr.hasAttribute('aria-current'))).toHaveLength(1);
  });
});

describe('TabelaMedidasComRef', () => {
  const rolar = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = rolar;
  });
  afterEach(() => {
    rolar.mockReset();
    window.history.replaceState(null, '', '/');
  });

  it('lê ?ref= da URL, destaca a linha e rola até ela', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=1595');
    render(<TabelaMedidasComRef medidas={medidas} />);
    expect(linhasDoCorpo()[2]).toHaveAttribute('aria-current', 'true');
    expect(rolar).toHaveBeenCalledWith({ block: 'center' });
  });

  it('ignora referência que não está na tabela, mesmo com caracteres estranhos', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=%22%5D%3Cb%3E');
    render(<TabelaMedidasComRef medidas={medidas} />);
    expect(linhasDoCorpo().some((tr) => tr.hasAttribute('aria-current'))).toBe(false);
    expect(rolar).not.toHaveBeenCalled();
  });
});
