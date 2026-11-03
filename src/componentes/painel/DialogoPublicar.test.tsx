// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { produtoExemplo } from '@/lib/conteudo/exemplo';
import { ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { URL_DAS_IMPLANTACOES } from '@/lib/painel/links';
import { editarPrecos } from '@/lib/painel/globais';
import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
import { comPreco } from '@/lib/precos/operacoes';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { DialogoPublicar } from './DialogoPublicar';
import { renderizarNoPainel } from './teste-central';

/** O site "entra no ar" na primeira espera. */
const noArNaPrimeira = (s: ServidorDeTeste) => ({
  intervaloMs: 10,
  limiteMs: 600_000,
  relogioMs: () => Date.now(),
  esperar: async () => void (s.versaoNoAr.commit = s.github.cabeca()),
});

async function abrir(opcoes: Parameters<typeof renderizarNoPainel>[1] & { editar?: (c: Awaited<ReturnType<typeof renderizarNoPainel>>['central']) => void } = {}) {
  const servidor = opcoes.servidor ?? (await criarServidorDeTeste());
  const aoFechar = vi.fn();
  const painel = await renderizarNoPainel(<DialogoPublicar aberto aoFechar={aoFechar} />, { acompanhamento: noArNaPrimeira(servidor), ...opcoes, servidor });
  if (opcoes.editar) act(() => opcoes.editar!(painel.central));
  else {
    const coleira = painel.central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => painel.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Dupla' })));
  }
  return { ...painel, servidor, aoFechar };
}

describe('DialogoPublicar', () => {
  it('mostra o que vai ser publicado e a mensagem do histórico', async () => {
    await abrir();
    const dialogo = screen.getByRole('dialog', { name: 'Publicar 1 alteração' });
    expect(within(dialogo).getByText('Altera o produto Coleira Dupla')).toBeInTheDocument();
    expect(within(dialogo).getByText('Painel: altera Coleira Dupla')).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });

  it('com erro de validação, bloqueia e leva ao campo', async () => {
    await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: '' }));
      },
    });
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('heading', { name: 'Corrija antes de publicar' })).toBeInTheDocument();
    expect(within(dialogo).getByRole('link', { name: 'coleira-teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste#campo-nome');
    expect(within(dialogo).getByText(/Nome: Campo obrigatório/)).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeDisabled();
  });

  it('clicar num problema fecha o diálogo para a pessoa ir corrigir', async () => {
    const { aoFechar } = await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, descricao: '' }));
      },
    });
    const link = screen.getByRole('link', { name: 'Coleira Teste' });
    link.addEventListener('click', (e) => e.preventDefault()); // o jsdom não navega
    fireEvent.click(link);
    expect(aoFechar).toHaveBeenCalled();
  });

  it('um aviso (o produto pode ocupar 2 páginas no PDF) aparece, mas não impede', async () => {
    await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'a'.repeat(100) }));
      },
    });
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('heading', { name: 'Atenção (não impede de publicar)' })).toBeInTheDocument();
    expect(within(dialogo).getByText(/O nome tem 100 caracteres/)).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });

  it('preço de Atacado maior que o de Lojista aparece como aviso com o link da tela Preços, e não impede de publicar', async () => {
    await abrir({
      editar: (central) => {
        central.editar(editarPrecos((p) => comPreco(comPreco(p, 'coleira-teste', 'n-02', 'lojista', 780), 'coleira-teste', 'n-02', 'atacado', 900)));
      },
    });
    const dialogo = screen.getByRole('dialog');
    const avisos = within(dialogo).getByRole('region', { name: 'Atenção (não impede de publicar)' });
    expect(within(avisos).getByRole('link', { name: 'Preços' })).toHaveAttribute('href', '/admin/precos');
    expect(within(avisos).getByText(/1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02\./)).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });

  it('com conflito pendente, pede para resolver antes', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await abrir({ servidor });
    await act(() => central.salvarAgora());
    const texto = JSON.parse(servidor.github.texto('content/produtos/coleira-teste.json')!);
    servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': `${JSON.stringify({ ...texto, nome: 'Dela' }, null, 2)}\n` });
    await act(() => central.iniciar());
    expect(screen.getByText(/Resolva os conflitos no alto da página antes de publicar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicar agora' })).toBeDisabled();
  });

  it('publica e termina em "No ar ✓ (site e PDFs atualizados)"', async () => {
    const { servidor, aoFechar } = await abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Publicado' })).toBeInTheDocument();
    expect(servidor.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Dupla"');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalled();
  });

  it('mostra o andamento das fotos e não deixa o Esc fechar no meio', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    let liberar!: () => void;
    const api: ClienteApi = {
      ...servidor.api,
      enviarFoto: (base64) => new Promise((resolver) => (liberar = () => resolver(servidor.api.enviarFoto(base64)))),
    };
    const fotos = ['guia-nova-1a2b3c4d.jpg', 'guia-nova-5e6f7a8b.jpg'].map((arquivo) => ({ arquivo, alt: 'Guia', pontos: [] }));
    await abrir({
      servidor,
      api,
      editar: (central) =>
        central.editar((r, base) => definirProduto(fotos.reduce((atual, f) => guardarFoto(atual, f.arquivo, new Blob(['x'])), r), base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos }))),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('Enviando fotos 1/2')).toBeInTheDocument();
    const cancelamento = new Event('cancel', { cancelable: true });
    document.querySelector('dialog')!.dispatchEvent(cancelamento);
    expect(cancelamento.defaultPrevented).toBe(true);
    liberar();
    await waitFor(() => expect(screen.getByText('Enviando fotos 2/2')).toBeInTheDocument());
    liberar();
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
  });

  it('um erro do servidor aparece com a mensagem em português e "Tentar de novo" funciona', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    const original = servidor.api.publicar.bind(servidor.api);
    const publicar = vi.fn(original).mockRejectedValueOnce(new ErroDaApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.'));
    await abrir({ servidor, api: { ...servidor.api, publicar } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O GitHub pediu uma pausa. Tente de novo em alguns minutos.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
  });

  it('um erro que não adianta repetir não oferece "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    const publicar = vi.fn().mockRejectedValue(new ErroDaApi(413, 'muito-grande', 'Conteúdo grande demais para uma publicação.'));
    await abrir({ servidor, api: { ...servidor.api, publicar } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Conteúdo grande demais para uma publicação.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('passados os 10 minutos sem o site mostrar a versão, avisa que não entrou no ar e leva às implantações', async () => {
    const servidor = await criarServidorDeTeste();
    await abrir({ servidor, acompanhamento: { intervaloMs: 10, limiteMs: 0, relogioMs: () => Date.now(), esperar: async () => {} } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('heading', { name: 'A publicação não entrou no ar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver as implantações na Cloudflare' })).toHaveAttribute('href', URL_DAS_IMPLANTACOES);
  });

  it('esperando o site, uma edição nova pode ser publicada sem esperar o "No ar" da anterior', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await abrir({ servidor, acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: () => new Promise(() => {}) } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText(/As alterações já foram enviadas/)).toBeInTheDocument();
    // Sem edição nova, só dá para fechar.
    expect(screen.queryByRole('button', { name: 'Publicar agora' })).toBeNull();
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Segunda versão' })));
    expect(screen.getByText(/Há alterações novas/)).toBeInTheDocument();
    expect(screen.getByText('Altera o produto Segunda versão')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    await waitFor(() => expect(servidor.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Segunda versão"'));
    expect(servidor.github.historico()[0].mensagem).toBe('Painel: altera Segunda versão');
  });

  it('em "Publicando…" (esperando o site), dá para fechar e seguir trabalhando', async () => {
    const servidor = await criarServidorDeTeste();
    const { aoFechar } = await abrir({ servidor, acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: () => new Promise(() => {}) } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText(/As alterações já foram enviadas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalled();
  });
});
