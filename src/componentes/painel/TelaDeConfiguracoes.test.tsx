// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { criarArmazemEmMemoria } from '@/lib/painel/armazem';
import { definirProduto, type Rascunho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { renderizarNoPainel } from './teste-central';
import { TelaDeConfiguracoes } from './TelaDeConfiguracoes';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/configuracoes' }));

async function abrir() {
  const painel = await renderizarNoPainel(<TelaDeConfiguracoes />);
  const config = () => painel.central.obter().conteudo!.config;
  return { ...painel, config };
}

describe('TelaDeConfiguracoes (spec §9.2)', () => {
  it('mostra os dados da loja e os textos da página inicial', async () => {
    await abrir();
    const loja = within(screen.getByRole('region', { name: 'A loja' }));
    expect(loja.getByLabelText('Nome da loja')).toHaveValue('Pacce Coleiras');
    expect(loja.getByLabelText('Telefone (como aparece no site)')).toHaveValue('(49) 3555-2636');
    expect(loja.getByLabelText('WhatsApp')).toHaveValue('554935552636');
    expect(loja.getByLabelText('E-mail')).toHaveValue('pacce@pacce.com.br');
    expect(loja.getByLabelText('Endereço')).toHaveValue('Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000');
    expect(loja.getByLabelText('Link do Instagram')).toHaveValue('');
    expect(loja.getByLabelText('Link do Facebook')).toHaveValue('');
    expect(loja.getByLabelText('Slogan (opcional)')).toHaveValue('Procurando fazer melhor');
    expect(loja.getByLabelText('Ano de fundação')).toHaveValue('1988');
    const catalogo = within(screen.getByRole('region', { name: 'O catálogo' }));
    expect(catalogo.getByLabelText('Edição do catálogo')).toHaveValue('2026');
    expect(catalogo.getByLabelText('Título da página inicial')).toHaveValue('Feito para o trabalho.');
    expect(catalogo.getByLabelText('Subtítulo da página inicial')).toHaveValue('Subtítulo de teste.');
    expect(catalogo.getByLabelText('Produto em destaque na página inicial')).toHaveValue('cinto-teste');
  });

  it('um rascunho guardado antes de o slogan existir abre com a caixa do slogan vazia, sem a palavra "undefined"', async () => {
    const servidor = await criarServidorDeTeste();
    const primeira = await renderizarNoPainel(<TelaDeConfiguracoes />, { servidor });
    fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
    await primeira.central.salvarAgora();
    // O IndexedDB devolve o rascunho como foi gravado, sem passar pelo esquema: o de antes da fase 7a não tem o slogan.
    const guardado: Rascunho = JSON.parse(JSON.stringify((await primeira.armazem.ler())!));
    delete (guardado.globais.config!.loja as { slogan?: string }).slogan;
    primeira.resultado.unmount();

    await renderizarNoPainel(<TelaDeConfiguracoes />, { servidor, armazem: { ...criarArmazemEmMemoria(guardado), persistente: true } });
    expect(screen.getByLabelText('Slogan (opcional)')).toHaveValue('');
    expect(screen.getByLabelText('Telefone (como aparece no site)')).toHaveValue('(49) 3555-0000');
  });

  it('a razão social e o CNPJ da loja, para a Política de Privacidade; um CNPJ inválido aparece como erro no campo', async () => {
    await abrir();
    const loja = within(screen.getByRole('region', { name: 'A loja' }));
    expect(loja.getByLabelText('Razão social')).toHaveAccessibleDescription(/Política de Privacidade/);
    fireEvent.change(loja.getByLabelText('CNPJ da loja'), { target: { value: '11.222.333/0001-82' } });
    expect(await loja.findByText('CNPJ inválido. Confira os números e as letras.')).toBeInTheDocument();
    expect(loja.getByLabelText('CNPJ da loja')).toHaveAttribute('aria-invalid', 'true');
  });

  it('mudar um campo altera só o arquivo de configurações', async () => {
    const { config, central } = await abrir();
    fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
    fireEvent.change(screen.getByLabelText('Título da página inicial'), { target: { value: 'Feito para durar.' } });
    expect(config().loja.telefone).toBe('(49) 3555-0000');
    expect(config().catalogo.titulo).toBe('Feito para durar.');
    expect(config().loja.nome).toBe('Pacce Coleiras');
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['config']);
  });

  it('voltar ao texto de antes tira a alteração do rascunho', async () => {
    const { central } = await abrir();
    fireEvent.change(screen.getByLabelText('Edição do catálogo'), { target: { value: '2027' } });
    expect(central.obter().alteracoes).toBe(1);
    fireEvent.change(screen.getByLabelText('Edição do catálogo'), { target: { value: '2026' } });
    expect(central.obter().alteracoes).toBe(0);
  });

  describe('os erros aparecem no campo, na hora', () => {
    it('WhatsApp fora do formato', async () => {
      await abrir();
      const campo = screen.getByLabelText('WhatsApp');
      fireEvent.change(campo, { target: { value: '(49) 99999-0000' } });
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('WhatsApp só com dígitos: 55 + DDD + número')).toBeInTheDocument();
      expect(campo.getAttribute('aria-describedby')).toContain('config-loja-whatsapp-erro');
      fireEvent.change(campo, { target: { value: '5549999990000' } });
      expect(campo).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByText('WhatsApp só com dígitos: 55 + DDD + número')).toBeNull();
    });

    it('Instagram e Facebook podem ficar vazios (a loja sem a rede), e o slogan é opcional', async () => {
      const { config } = await abrir();
      fireEvent.change(screen.getByLabelText('Link do Instagram'), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText('Link do Facebook'), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText('Slogan (opcional)'), { target: { value: 'Procurando fazer melhor' } });
      for (const rotulo of ['Link do Instagram', 'Link do Facebook', 'Slogan (opcional)']) {
        expect(screen.getByLabelText(rotulo)).not.toHaveAttribute('aria-invalid');
      }
      expect(config().loja).toMatchObject({ instagram: '', facebook: '', slogan: 'Procurando fazer melhor' });
      expect(screen.getAllByText('O endereço completo, começando por https://. Deixe vazio se a loja não tiver.')).toHaveLength(2);
    });

    it('e-mail, links e nome vazio', async () => {
      await abrir();
      fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'sem-arroba' } });
      fireEvent.change(screen.getByLabelText('Link do Instagram'), { target: { value: 'instagram' } });
      fireEvent.change(screen.getByLabelText('Nome da loja'), { target: { value: '  ' } });
      for (const rotulo of ['E-mail', 'Link do Instagram', 'Nome da loja']) expect(screen.getByLabelText(rotulo)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Link do Facebook')).not.toHaveAttribute('aria-invalid');
      expect(screen.getByText('Campo obrigatório')).toBeInTheDocument();
    });
  });

  describe('o ano de fundação', () => {
    it('só vale quando a pessoa sai do campo', async () => {
      const { config } = await abrir();
      const campo = screen.getByLabelText('Ano de fundação');
      fireEvent.change(campo, { target: { value: '19' } });
      expect(config().loja.fundacao).toBe(1988);
      fireEvent.change(campo, { target: { value: '1990' } });
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1990);
      fireEvent.change(campo, { target: { value: '1991' } });
      fireEvent.keyDown(campo, { key: 'Enter' });
      expect(config().loja.fundacao).toBe(1991);
    });

    it('o que não é número avisa e não muda nada; um ano fora de 1900–2100 é aceito no rascunho mas apontado', async () => {
      const { config, central } = await abrir();
      const campo = screen.getByLabelText('Ano de fundação');
      fireEvent.change(campo, { target: { value: 'mil' } });
      expect(screen.getByText('Use só números, por exemplo 1988.')).toBeInTheDocument();
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1988);
      expect(central.obter().alteracoes).toBe(0);
      fireEvent.change(campo, { target: { value: '1700' } });
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1700);
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(document.getElementById('config-loja-fundacao-erro')).toHaveTextContent(/1900/);
    });
  });

  describe('o produto em destaque', () => {
    it('só lista os ativos e muda o destaque', async () => {
      const { config } = await abrir();
      const escolha = screen.getByLabelText('Produto em destaque na página inicial');
      expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['Bainha Teste', 'Cinto Teste', 'Coleira Teste']);
      fireEvent.change(escolha, { target: { value: 'bainha-teste' } });
      expect(config().catalogo.destaqueInicio).toBe('bainha-teste');
    });

    it('se o produto em destaque ficou inativo, avisa e mantém a escolha visível', async () => {
      const { central } = await abrir();
      act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos.find((p) => p.id === 'cinto-teste')!, ativo: false })));
      const escolha = screen.getByLabelText('Produto em destaque na página inicial');
      expect(escolha).toHaveAttribute('aria-invalid', 'true');
      expect(escolha).toHaveValue('cinto-teste');
      expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['cinto-teste (inativo ou excluído)', 'Bainha Teste', 'Coleira Teste']);
      expect(screen.getByRole('status')).toHaveTextContent('O produto em destaque (cinto-teste) não está ativo. Escolha outro antes de publicar.');
      fireEvent.change(escolha, { target: { value: 'bainha-teste' } });
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  it('o que foi mudado vai para o site na publicação, com a mensagem certa', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<TelaDeConfiguracoes />, { servidor });
    fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(JSON.parse(servidor.github.texto('content/config.json')!).loja.telefone).toBe('(49) 3555-0000');
    expect(servidor.github.historico()[0].mensagem).toBe('Painel: altera Configurações');
  });

  it('com um erro no formulário, a publicação é recusada e aponta para esta tela', async () => {
    const { central } = await abrir();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'sem-arroba' } });
    const resultado = await central.publicar();
    expect(resultado).toMatchObject({ tipo: 'invalido' });
    if (resultado.tipo !== 'invalido') throw new Error('esperava inválido');
    expect(resultado.problemas[0]).toMatchObject({ nivel: 'erro', onde: 'Configurações', href: '/admin/configuracoes' });
  });
});
