// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { renderizarNoPainel } from './teste-central';
import { TelaDePrecos } from './TelaDePrecos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/precos' }));

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
  },
};

async function abrirReajuste(publicados: Precos = PUBLICADOS) {
  const servidor = await criarServidorDeTeste({ ...arquivosDoRepositorioDeTeste(), 'content/precos.json': serializarJson(publicados) });
  const painel = await renderizarNoPainel(<TelaDePrecos />, { servidor });
  fireEvent.click(screen.getByRole('button', { name: 'Reajustar preços…' }));
  const dialogo = within(screen.getByRole('dialog', { name: 'Reajustar preços' }));
  const precos = () => {
    const { base, rascunho } = painel.central.obter();
    return precosDeTrabalho(base!, rascunho!);
  };
  return { ...painel, dialogo, precos };
}

describe('Reajustar preços (spec da fase 8, §6.3)', () => {
  it('as duas categorias vêm marcadas; sem percentual, não dá para aplicar', async () => {
    const { dialogo } = await abrirReajuste();
    expect(dialogo.getByRole('checkbox', { name: 'Lojista' })).toBeChecked();
    expect(dialogo.getByRole('checkbox', { name: 'Atacado' })).toBeChecked();
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
  });

  it('mostra o exemplo e aplica em todos os preços das categorias marcadas, só no rascunho', async () => {
    const { dialogo, precos, central } = await abrirReajuste();
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '8' } });
    expect(dialogo.getByText(/^Exemplo: Cinto Teste, Lojista:/)).toHaveTextContent('Exemplo: Cinto Teste, Lojista: R$ 89,00 → R$ 96,12');
    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar reajuste' }));
    expect(precos()).toEqual({
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 9612, atacado: 8532 } },
        'coleira-teste': { 'n-02': { lojista: 842, atacado: 745 }, 'n-03': { lojista: 886 } },
      },
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Reajuste de +8% aplicado em Lojista e Atacado: 5 preços mudaram. Confira e clique em Publicar, ou descarte as alterações.',
    );
    expect(screen.getByLabelText('Coleira Teste, Nº 02, preço Lojista')).toHaveAccessibleDescription('Publicado: 7,80');
    expect(central.obter().alteracoes).toBe(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('avisa quando um preço passou do teto de R$ 999.999,99 e ficou nele', async () => {
    const { dialogo } = await abrirReajuste({ precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 95_000_000, atacado: 7900 } } } });
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '10' } });
    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar reajuste' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 preço passou do limite de R$ 999.999,99 e ficou nele.');
  });

  it('a categoria desmarcada fica como está; percentual negativo baixa', async () => {
    const { dialogo, precos } = await abrirReajuste();
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Lojista' }));
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '-10' } });
    expect(dialogo.getByText(/^Exemplo:/)).toHaveTextContent('Exemplo: Cinto Teste, Atacado: R$ 79,00 → R$ 71,10');
    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar reajuste' }));
    expect(precos().precos['cinto-teste'][ITEM_UNICO]).toEqual({ lojista: 8900, atacado: 7110 });
    expect(precos().precos['coleira-teste']['n-03']).toEqual({ lojista: 820 });
    expect(screen.getByRole('status')).toHaveTextContent('Reajuste de −10% aplicado em Atacado: 2 preços mudaram.');
  });

  it('percentual que não serve é apontado e não aplica; sem categoria marcada também não', async () => {
    const { dialogo } = await abrirReajuste();
    const campo = dialogo.getByLabelText('Percentual (%)');
    fireEvent.change(campo, { target: { value: '0' } });
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Use um percentual como 8 ou 7,5, diferente de zero.');
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
    fireEvent.change(campo, { target: { value: '5' } });
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Lojista' }));
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Atacado' }));
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
  });

  it('Cancelar fecha sem mudar nada', async () => {
    const { dialogo, precos, central } = await abrirReajuste();
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '8' } });
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }));
    expect(precos()).toEqual(PUBLICADOS);
    expect(central.obter().alteracoes).toBe(0);
  });
});
