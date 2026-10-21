// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderizarNoPainel } from './teste-central';
import { TelaDeCores } from './TelaDeCores';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/cores' }));

async function abrir() {
  const painel = await renderizarNoPainel(<TelaDeCores />);
  const cores = () => painel.central.obter().conteudo!.cores;
  const linhaDa = (id: string) => within(document.getElementById(`cor-${id}-nome`)!.closest('li') as HTMLElement);
  return { ...painel, cores, linhaDa };
}

describe('TelaDeCores (spec §9.2)', () => {
  it('lista as cores com a amostra, o nome, o código e o id', async () => {
    const { linhaDa } = await abrir();
    const preto = linhaDa('preto');
    expect(preto.getByRole('img', { name: 'Amostra da cor Preto' })).toHaveStyle({ backgroundColor: '#1B1B1B' });
    expect(preto.getByLabelText('Nome da cor')).toHaveValue('Preto');
    expect(preto.getByLabelText('Código de Preto')).toHaveValue('#1B1B1B');
    expect(preto.getByText('Id: preto (não muda)')).toBeInTheDocument();
  });

  it('renomear muda só o nome; o id fica', async () => {
    const { linhaDa, cores, central } = await abrir();
    fireEvent.change(linhaDa('preto').getByLabelText('Nome da cor'), { target: { value: 'Preto Fosco' } });
    expect(cores().find((c) => c.id === 'preto')).toEqual({ id: 'preto', nome: 'Preto Fosco', hex: '#1B1B1B' });
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['cores']);
  });

  it('um nome vazio é apontado na hora', async () => {
    const { linhaDa } = await abrir();
    fireEvent.change(linhaDa('preto').getByLabelText('Nome da cor'), { target: { value: ' ' } });
    expect(linhaDa('preto').getByLabelText('Nome da cor')).toHaveAttribute('aria-invalid', 'true');
    expect(linhaDa('preto').getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  it('"Sortidas" também não vale como novo nome de uma cor que já existe: o aviso aparece na hora', async () => {
    const { linhaDa } = await abrir();
    fireEvent.change(linhaDa('preto').getByLabelText('Nome da cor'), { target: { value: 'Sortidas' } });
    expect(linhaDa('preto').getByLabelText('Nome da cor')).toHaveAttribute('aria-invalid', 'true');
    expect(linhaDa('preto').getByText('As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.')).toBeInTheDocument();
  });

  describe('o código', () => {
    it('só vale quando a pessoa sai do campo, e vira #RRGGBB em maiúsculas', async () => {
      const { linhaDa, cores } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: 'c0f' } });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#1447C4');
      fireEvent.blur(campo);
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#CC00FF');
      expect(campo).toHaveValue('#CC00FF');
      expect(linhaDa('azul').getByRole('img', { name: 'Amostra da cor Azul' })).toHaveStyle({ backgroundColor: '#CC00FF' });
    });

    it('Enter também confirma', async () => {
      const { linhaDa, cores } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: '#00ff00' } });
      fireEvent.keyDown(campo, { key: 'Enter' });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#00FF00');
    });

    it('um texto que não é cor avisa, e a cor guardada continua a de antes', async () => {
      const { linhaDa, cores, central } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: '#12' } });
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(linhaDa('azul').getByText('Use o formato #RRGGBB (por exemplo #1447C4).')).toBeInTheDocument();
      fireEvent.blur(campo);
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#1447C4');
      expect(central.obter().alteracoes).toBe(0);
    });

    it('o seletor de cores também muda o código', async () => {
      const { linhaDa, cores } = await abrir();
      fireEvent.change(linhaDa('azul').getByLabelText('Código de Azul, escolher no seletor de cores'), { target: { value: '#ff8800' } });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#FF8800');
      expect(linhaDa('azul').getByLabelText('Código de Azul')).toHaveValue('#FF8800');
    });
  });

  describe('nova cor', () => {
    it('o botão só vale com nome e código de cor; o id nasce do nome', async () => {
      const { cores } = await abrir();
      const botao = screen.getByRole('button', { name: 'Adicionar cor' });
      expect(botao).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Verde Musgo' } });
      expect(botao).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#45' } });
      expect(botao).toBeDisabled();
      expect(screen.getByText('Use o formato #RRGGBB (por exemplo #1447C4).')).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '445522' } });
      expect(botao).toBeEnabled();
      fireEvent.click(botao);
      expect(cores().at(-1)).toEqual({ id: 'verde-musgo', nome: 'Verde Musgo', hex: '#445522' });
      expect(screen.getByLabelText('Nome da nova cor')).toHaveValue('');
      expect(screen.getByLabelText('Código da nova cor')).toHaveValue('');
    });

    it('"Sortidas" não pode ser o nome de uma cor nova: o catálogo já oferece as sortidas sozinho', async () => {
      const { cores } = await abrir();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: ' sortidas ' } });
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#123456' } });
      expect(screen.getByRole('button', { name: 'Adicionar cor' })).toBeDisabled();
      expect(screen.getByLabelText('Nome da nova cor')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.')).toBeInTheDocument();
      expect(cores().some((c) => c.id === 'sortidas')).toBe(false);
    });

    it('um nome que já existe ganha id com sufixo', async () => {
      const { cores } = await abrir();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Preto' } });
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#000' } });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar cor' }));
      expect(cores().at(-1)).toEqual({ id: 'preto-2', nome: 'Preto', hex: '#000000' });
    });
  });

  describe('excluir', () => {
    it('uma cor em uso não se exclui, e a tela diz em que produtos ela está, com o link', async () => {
      const { linhaDa } = await abrir();
      const azul = linhaDa('azul');
      expect(azul.getByRole('button', { name: 'Excluir a cor Azul' })).toBeDisabled();
      expect(azul.getByText(/Em uso em 1 produto; para excluir, tire a cor da grade dele/)).toBeInTheDocument();
      expect(azul.getByRole('link', { name: 'Coleira Teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste#campo-grade');
    });

    it('uma cor sem uso se exclui depois de confirmar', async () => {
      const { linhaDa, cores, central } = await abrir();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Rosa' } });
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#ff99aa' } });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar cor' }));
      fireEvent.click(linhaDa('rosa').getByRole('button', { name: 'Excluir a cor Rosa' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a cor "Rosa"?' })).getByRole('button', { name: 'Cancelar' }));
      expect(cores().some((c) => c.id === 'rosa')).toBe(true);
      fireEvent.click(linhaDa('rosa').getByRole('button', { name: 'Excluir a cor Rosa' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a cor "Rosa"?' })).getByRole('button', { name: 'Excluir cor' }));
      expect(cores().some((c) => c.id === 'rosa')).toBe(false);
      expect(central.obter().alteracoes).toBe(0);
    });
  });
});
