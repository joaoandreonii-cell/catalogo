import { describe, expect, it, vi } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import { ErroDaApi } from './api';
import { comPreco } from '../precos/operacoes';
import { criarArmazemEmMemoria } from './armazem';
import { criarCentral, type Central, type EstadoPublicacao } from './central';
import { editarPrecos } from './globais';
import { criarMemoriaEmMemoria, type PublicacaoEmCurso } from './memoria';
import { caminhoDoProduto, definirGlobal, definirProduto, guardarFoto } from './rascunho';
import { criarServidorDeTeste } from './teste-painel';

async function montar(
  opcoes: { memoria?: PublicacaoEmCurso | null; entrarNoSite?: (esperas: number) => boolean; segurarEspera?: (liberar: () => void) => void; semVersaoAoAbrir?: boolean } = {},
) {
  const s = await criarServidorDeTeste();
  await s.entrar();
  // Só a leitura do abrir falha; as da espera pelo site funcionam.
  if (opcoes.semVersaoAoAbrir) vi.spyOn(s.api, 'versao').mockRejectedValueOnce(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.'));
  const armazem = criarArmazemEmMemoria();
  const memoria = criarMemoriaEmMemoria(opcoes.memoria ?? null);
  let relogio = 1_000_000;
  let esperas = 0;
  const central = criarCentral({
    api: s.api,
    armazem,
    memoria,
    atrasoDaGravacaoMs: 0,
    acompanhamento: {
      intervaloMs: 10_000,
      limiteMs: 600_000,
      relogioMs: () => relogio,
      // O site "fica no ar" quando o teste manda: por padrão, na terceira consulta.
      esperar: async (ms) => {
        relogio += ms;
        esperas += 1;
        // Com `segurarEspera`, a espera só termina quando o teste manda.
        if (opcoes.segurarEspera) await new Promise<void>((liberar) => opcoes.segurarEspera!(liberar));
        if ((opcoes.entrarNoSite ?? ((n) => n >= 2))(esperas)) s.versaoNoAr.commit = s.github.cabeca();
      },
    },
  });
  await central.iniciar();
  return { s, armazem, memoria, central, esperas: () => esperas };
}

function fases(central: Central): EstadoPublicacao['fase'][] {
  const vistas: EstadoPublicacao['fase'][] = [central.obter().publicacao.fase];
  central.assinar(() => {
    const fase = central.obter().publicacao.fase;
    if (vistas[vistas.length - 1] !== fase) vistas.push(fase);
  });
  return vistas;
}

function aguardarFase(central: Central, fase: EstadoPublicacao['fase']): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    const limite = setTimeout(() => rejeitar(new Error(`A fase "${fase}" não chegou (está em "${central.obter().publicacao.fase}")`)), 3000);
    const verificar = () => {
      if (central.obter().publicacao.fase !== fase) return;
      clearTimeout(limite);
      cancelar();
      resolver();
    };
    const cancelar = central.assinar(verificar);
    verificar();
  });
}

/** Uma alteração válida feita direto no repositório por outra pessoa. */
function mudarForaDoPainel(s: Awaited<ReturnType<typeof criarServidorDeTeste>>, id: string, nome: string): string {
  const caminho = `content/produtos/${id}.json`;
  return s.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(s.github.texto(caminho)!), nome }, null, 2)}\n` }, 'Painel: altera por fora');
}

const editarColeira = (central: Central, nome: string) => {
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  central.editar((r, base) => definirProduto(r, base, { ...coleira, nome }));
};

describe('publicar', () => {
  it('publica, limpa o rascunho, espera o site e chega a "No ar"', async () => {
    const { s, armazem, central } = await montar();
    const vistas = fases(central);
    editarColeira(central, 'Coleira Dupla');
    await central.salvarAgora();
    const resultado = await central.publicar();
    expect(resultado).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Dupla"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: altera Coleira Dupla');
    expect(central.obter()).toMatchObject({ alteracoes: 0, conflitos: [] });
    expect(await armazem.ler()).toBeNull();
    await aguardarFase(central, 'no-ar');
    expect(vistas).toEqual(['ociosa', 'validando', 'publicando', 'aguardando', 'no-ar']);
    expect(central.obter().publicacao).toEqual({ fase: 'no-ar', sha: s.github.cabeca(), tipo: 'publicacao' });
  });

  it('depois de publicar, a base é a nova: o conteúdo mostrado é o publicado', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    await central.publicar();
    await vi.waitFor(() => expect(central.obter().base?.sha).toBe(s.github.cabeca()));
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Dupla');
  });

  it('manda as fotos novas uma de cada vez, com o progresso, e depois o commit com elas', async () => {
    const { s, central } = await montar();
    const enviar = vi.spyOn(s.api, 'enviarFoto');
    const vistas: string[] = [];
    central.assinar(() => {
      const p = central.obter().publicacao;
      const texto = p.fase === 'enviando-fotos' ? `${p.enviadas}/${p.total}` : null;
      if (texto && vistas[vistas.length - 1] !== texto) vistas.push(texto);
    });
    const fotos = [
      { arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'Guia', pontos: [] },
      { arquivo: 'guia-nova-5e6f7a8b.jpg', alt: 'Guia de lado', pontos: [] },
    ];
    central.editar((r, base) => {
      let atual = r;
      for (const f of fotos) atual = guardarFoto(atual, f.arquivo, new Blob([`bytes de ${f.arquivo}`]));
      return definirProduto(atual, base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos }));
    });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(vistas).toEqual(['0/2', '1/2', '2/2']);
    expect(new TextDecoder().decode(s.github.arquivos()['content/fotos/guia-nova-1a2b3c4d.jpg'])).toBe('bytes de guia-nova-1a2b3c4d.jpg');
    expect(s.github.texto('content/produtos/guia-nova.json')).toContain('"id": "guia-nova"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: cria Guia Nova (+2 alterações)');
  });

  it('apaga no mesmo commit as fotos que ficaram órfãs', async () => {
    const { s, central } = await montar();
    central.editar((r, base) => {
      const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
      return definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', new Blob(['nova'])), base, { ...coleira, fotos: [{ arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] });
    });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(s.github.arquivos()['content/fotos/coleira-teste-0a1b2c3d.jpg']).toBeUndefined();
    expect(s.github.arquivos()['content/fotos/coleira-teste-99999999.jpg']).toBeDefined();
  });

  it('com erro de validação, não envia nada e devolve os problemas com os links', async () => {
    const { s, central } = await montar();
    editarColeira(central, '');
    const antes = s.github.chamadas.length;
    const resultado = await central.publicar();
    expect(resultado).toMatchObject({ tipo: 'invalido' });
    expect(resultado.tipo === 'invalido' && resultado.problemas[0]).toMatchObject({ mensagem: 'Nome: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-nome' });
    expect(s.github.chamadas.length).toBe(antes);
    expect(central.obter().publicacao.fase).toBe('ociosa');
    expect(central.obter().alteracoes).toBe(1);
  });

  it('com conflito pendente, nem tenta', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Minha');
    await central.salvarAgora();
    s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Dela' }) });
    expect(await central.publicar()).toMatchObject({ tipo: 'conflitos' });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('Dela');
  });

  it('sem alterações, ou com uma publicação em andamento, não faz nada', async () => {
    const { central } = await montar();
    expect(await central.publicar()).toEqual({ tipo: 'nada' });
    editarColeira(central, 'Coleira Dupla');
    const [primeira, segunda] = await Promise.all([central.publicar(), central.publicar()]);
    expect(primeira.tipo).toBe('ok');
    expect(segunda).toEqual({ tipo: 'nada' });
  });

  describe('o catálogo mudou no meio', () => {
    it('outra pessoa excluiu um produto em que eu digitei preço: a publicação deixa o preço dele de fora (o build não quebra)', async () => {
      const { s, central } = await montar();
      central.editar(editarPrecos((p) => comPreco(comPreco(p, 'coleira-teste', 'n-02', 'lojista', 780), 'cinto-teste', '_', 'lojista', 8900)));
      // O produto sai do repositório depois de o painel abrir; o servidor só confere o SHA de cada arquivo e não notaria o preço órfão.
      s.github.commitExterno({ 'content/produtos/coleira-teste.json': null }, 'Painel: exclui Coleira Teste');
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(JSON.parse(s.github.texto('content/precos.json')!)).toEqual({ precos: { 'cinto-teste': { _: { lojista: 8900 } } } });
    });

    it('409 de arquivo: reconsulta, mostra o conflito e, resolvido, publica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Minha');
      // O conflito nasce depois de aberto: só o servidor percebe, no momento de publicar.
      s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Dela' }) });
      const resultado = await central.publicar();
      expect(resultado).toMatchObject({ tipo: 'conflitos', conflitos: [{ caminho: caminhoDoProduto('coleira-teste'), rotulo: 'Minha', motivo: 'alterado' }] });
      expect(central.obter().publicacao.fase).toBe('ociosa');
      central.resolverConflito(caminhoDoProduto('coleira-teste'), 'minha');
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Minha"');
    });

    it('409 em um arquivo, sem conflito depois de reconsultar (outra pessoa mexeu em outro): tenta de novo e publica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Minha');
      // O servidor só vê o 409 se o SHA original já não bater; aqui forçamos um 409 de mentira uma vez.
      const original = s.api.publicar.bind(s.api);
      let primeira = true;
      vi.spyOn(s.api, 'publicar').mockImplementation(async (pedido) => {
        if (primeira) {
          primeira = false;
          mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
          throw new ErroDaApi(409, 'conflito', 'Mudou.', [caminhoDoProduto('coleira-teste')]);
        }
        return original(pedido);
      });
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Minha"');
      expect(s.github.texto('content/produtos/cinto-teste.json')).toContain('"nome": "Cinto da Outra Pessoa"');
    });
  });

  describe('5xx', () => {
    it('o commit entrou mas a resposta se perdeu: reconhece o que já está publicado e segue para "No ar"', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      const original = s.api.publicar.bind(s.api);
      vi.spyOn(s.api, 'publicar').mockImplementation(async (pedido) => {
        await original(pedido);
        throw new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.');
      });
      const resultado = await central.publicar();
      expect(resultado).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
      expect(s.github.historico().filter((c) => c.mensagem.startsWith('Painel:'))).toHaveLength(1);
      await aguardarFase(central, 'no-ar');
    });

    it('nada entrou: o rascunho fica, vale tentar de novo, e as fotos já enviadas não vão outra vez', async () => {
      const { s, central } = await montar();
      const arquivo = 'guia-nova-1a2b3c4d.jpg';
      central.editar((r, base) =>
        definirProduto(guardarFoto(r, arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo, alt: 'Guia', pontos: [] }] })),
      );
      const enviar = vi.spyOn(s.api, 'enviarFoto');
      const original = s.api.publicar.bind(s.api);
      const publicar = vi.spyOn(s.api, 'publicar').mockRejectedValueOnce(new ErroDaApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.'));
      publicar.mockImplementation(original);
      const primeira = await central.publicar();
      expect(primeira).toEqual({ tipo: 'erro', mensagem: 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.', repetivel: true });
      expect(central.obter()).toMatchObject({ alteracoes: 2, publicacao: { fase: 'falhou', repetivel: true } });
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(enviar).toHaveBeenCalledTimes(1);
    });

    it('um 4xx (pedido recusado) é falha sem "tentar de novo", e o rascunho fica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(413, 'muito-grande', 'Conteúdo grande demais para uma publicação.'));
      expect(await central.publicar()).toEqual({ tipo: 'erro', mensagem: 'Conteúdo grande demais para uma publicação.', repetivel: false });
      expect(central.obter().alteracoes).toBe(1);
    });

    it('um 5xx sem conseguir nem reconsultar o estado devolve o erro original', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.'));
      vi.spyOn(s.api, 'estado').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão'));
      expect(await central.publicar()).toMatchObject({ tipo: 'erro', repetivel: true, mensagem: 'Sem conexão com o servidor. Confira a internet e tente de novo.' });
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  it('sessão que acaba no meio: a fase vira "sem-sessao" e o rascunho continua guardado', async () => {
    const { s, armazem, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    await central.salvarAgora();
    vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    expect(await central.publicar()).toEqual({ tipo: 'sessao' });
    expect(central.obter()).toMatchObject({ fase: 'sem-sessao', alteracoes: 1 });
    expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('Coleira Dupla');
  });

  describe('esperar o site', () => {
    it('o commit que o site mostra acompanha a espera: muda quando o build novo entra no ar (as fotos publicadas tentam de novo)', async () => {
      const { s, central } = await montar();
      const antes = s.github.cabeca();
      expect(central.obter().commitNoAr).toBe(antes);
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      // O commit entrou, mas o site ainda é o de antes.
      expect(central.obter().commitNoAr).toBe(antes);
      await aguardarFase(central, 'no-ar');
      expect(central.obter().commitNoAr).toBe(s.github.cabeca());
      expect(central.obter().commitNoAr).not.toBe(antes);
    });

    it('"Recarregar o catálogo" durante a espera: o abrir que termina depois de a espera ler o commit novo não devolve as fotos ao endereço velho', async () => {
      let soltarEspera!: () => void;
      const { s, central } = await montar({ entrarNoSite: () => true, segurarEspera: (liberar) => (soltarEspera = liberar) });
      const antes = s.github.cabeca();
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await vi.waitFor(() => expect(soltarEspera).toBeTypeOf('function'));
      expect(central.obter().commitNoAr).toBe(antes);
      // O abrir lê o versao.json agora (o commit velho) e só termina de ler depois de a espera ver o site novo.
      const original = s.api.versao.bind(s.api);
      let soltarLeitura!: () => void;
      vi.spyOn(s.api, 'versao').mockImplementationOnce(async () => {
        const lido = await original();
        await new Promise<void>((liberar) => (soltarLeitura = liberar));
        return lido;
      });
      const reabrir = central.iniciar();
      await vi.waitFor(() => expect(soltarLeitura).toBeTypeOf('function'));
      soltarEspera();
      await aguardarFase(central, 'no-ar');
      const novo = s.github.cabeca();
      expect(central.obter().commitNoAr).toBe(novo);
      soltarLeitura();
      await reabrir;
      expect(central.obter().commitNoAr).toBe(novo);
    });

    it('sem o versao.json ao abrir, o commit do endereço das fotos não passa à frente do site: só muda quando a espera lê o versao.json', async () => {
      const { s, central } = await montar({ semVersaoAoAbrir: true });
      const antes = s.github.cabeca();
      expect(central.obter().commitNoAr).toBe(antes);
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      // A base é a publicação nova, mas o site ainda mostra a de antes: pedir a foto nova em ?site=<commit novo> daria 404 sem sair mais dele.
      expect(central.obter().base?.sha).toBe(s.github.cabeca());
      expect(central.obter().base?.sha).not.toBe(antes);
      expect(central.obter().commitNoAr).toBe(antes);
      await aguardarFase(central, 'no-ar');
      expect(central.obter().commitNoAr).toBe(s.github.cabeca());
    });

    it('consulta o versao.json de 10 em 10 segundos até o commit aparecer', async () => {
      const { central, esperas } = await montar({ entrarNoSite: (n) => n >= 3 });
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'no-ar');
      expect(esperas()).toBe(3);
    });

    it('passados 10 minutos sem aparecer, avisa que a publicação não entrou no ar', async () => {
      const { central, esperas } = await montar({ entrarNoSite: () => false });
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'expirou');
      expect(esperas()).toBe(60);
    });

    it('lembra da espera: recarregar a página retoma o "Publicando…" e chega a "No ar"', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      const sha = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
      const central = criarCentral({
        api: s.api,
        armazem: criarArmazemEmMemoria(),
        memoria: criarMemoriaEmMemoria({ sha, tipo: 'publicacao', desde: 1_000_000 }),
        atrasoDaGravacaoMs: 0,
        acompanhamento: { intervaloMs: 10_000, limiteMs: 600_000, relogioMs: () => 1_000_000, esperar: async () => void (s.versaoNoAr.commit = sha) },
      });
      await central.iniciar();
      expect(['aguardando', 'no-ar']).toContain(central.obter().publicacao.fase);
      await aguardarFase(central, 'no-ar');
    });

    it('um commit mais novo no ar também serve, se for a cabeça da branch: ele já contém a publicação', async () => {
      const { s, central } = await montar({ entrarNoSite: () => false });
      editarColeira(central, 'Coleira Dupla');
      const resultado = await central.publicar();
      const nosso = resultado.tipo === 'ok' ? resultado.sha : '';
      // Outra pessoa commita logo depois, e o build que entra no ar é o dela, que já tem o nosso commit dentro.
      const dela = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
      s.versaoNoAr.commit = dela;
      await aguardarFase(central, 'no-ar');
      expect(central.obter().publicacao).toEqual({ fase: 'no-ar', sha: nosso, tipo: 'publicacao' });
    });

    it('um commit no ar que não é a cabeça da branch não basta (pode ser de antes da publicação), e é conferido uma vez só', async () => {
      const { s, central, esperas } = await montar({ entrarNoSite: () => false });
      const anterior = s.github.cabeca();
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      const estado = vi.spyOn(s.api, 'estado');
      // O build do commit de antes terminou depois da publicação: o site ainda não tem a alteração.
      s.versaoNoAr.commit = anterior;
      await aguardarFase(central, 'expirou');
      expect(esperas()).toBe(60);
      expect(estado).toHaveBeenCalledTimes(1);
    });

    it('se não der para perguntar qual é a cabeça da branch, tenta de novo na próxima consulta', async () => {
      const { s, central } = await montar({ entrarNoSite: () => false });
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      const dela = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
      vi.spyOn(s.api, 'estado').mockRejectedValueOnce(new ErroDaApi(0, 'rede', 'Sem conexão.'));
      s.versaoNoAr.commit = dela;
      await aguardarFase(central, 'no-ar');
    });

    it('"No ar" e a falha podem ser dispensados', async () => {
      const { central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'no-ar');
      central.dispensarPublicacao();
      expect(central.obter().publicacao).toEqual({ fase: 'ociosa' });
    });

    it('começar outra publicação encerra a espera da anterior', async () => {
      const liberacoes: (() => void)[] = [];
      const { s, central } = await montar({ entrarNoSite: () => false, segurarEspera: (liberar) => liberacoes.push(liberar) });
      editarColeira(central, 'Um');
      await central.publicar();
      const primeiro = s.github.cabeca();
      await vi.waitFor(() => expect(liberacoes).toHaveLength(1));
      editarColeira(central, 'Dois');
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      const segundo = s.github.cabeca();
      expect(segundo).not.toBe(primeiro);
      // O site mostra o commit da primeira publicação: quem esperava por ele já não está mais olhando.
      s.versaoNoAr.commit = primeiro;
      liberacoes.forEach((liberar) => liberar());
      await new Promise((resolver) => setTimeout(resolver, 20));
      expect(central.obter().publicacao).toEqual({ fase: 'aguardando', sha: segundo, tipo: 'publicacao' });
    });
  });
});

describe('restaurar', () => {
  it('volta para uma versão, espera o site e chega a "No ar"', async () => {
    const { s, central } = await montar();
    const inicial = s.github.cabeca();
    editarColeira(central, 'Coleira Dupla');
    await central.publicar();
    await aguardarFase(central, 'no-ar');
    central.dispensarPublicacao();
    expect(await central.restaurar(inicial)).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Teste"');
    await aguardarFase(central, 'no-ar');
    expect(central.obter().publicacao).toMatchObject({ tipo: 'restauracao' });
    await vi.waitFor(() => expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste'));
  });

  it('com rascunho pendente, não restaura', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    const antes = s.github.cabeca();
    expect(await central.restaurar(antes)).toEqual({ tipo: 'rascunho-pendente' });
    expect(s.github.cabeca()).toBe(antes);
  });

  it('versão que não está no histórico: o erro da API, em português', async () => {
    const { central } = await montar();
    const resultado = await central.restaurar('f'.repeat(40));
    expect(resultado).toEqual({ tipo: 'erro', mensagem: 'Essa versão não está entre as últimas 20 publicações do catálogo.', repetivel: false });
    expect(central.obter().publicacao).toMatchObject({ fase: 'falhou' });
  });

  it('sessão que acabou', async () => {
    const { s, central } = await montar();
    vi.spyOn(s.api, 'restaurar').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    expect(await central.restaurar(s.github.cabeca())).toEqual({ tipo: 'sessao' });
    expect(central.obter().fase).toBe('sem-sessao');
  });

  it('fora do "pronto" (ou durante uma publicação), não faz nada', async () => {
    const s = await criarServidorDeTeste();
    const central = criarCentral({ api: s.api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
    expect(await central.restaurar('a'.repeat(40))).toEqual({ tipo: 'nada' });
  });
});

describe('restaurar a partir de um catálogo publicado inválido', () => {
  it('depois de voltar a uma versão boa, o painel reabre sozinho (não fica preso no aviso de catálogo inválido)', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const boa = s.github.cabeca();
    s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ id: 'coleira-teste', nome: '' }) }, 'Painel: estragou');
    const central = criarCentral({
      api: s.api,
      armazem: criarArmazemEmMemoria(),
      atrasoDaGravacaoMs: 0,
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: async () => void (s.versaoNoAr.commit = s.github.cabeca()) },
    });
    await central.iniciar();
    expect(central.obter().fase).toBe('conteudo-invalido');
    expect(await central.restaurar(boa)).toMatchObject({ tipo: 'ok' });
    expect(central.obter()).toMatchObject({ fase: 'pronto', problemasDoCatalogo: [] });
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
    await aguardarFase(central, 'no-ar');
  });

  it('recarregar a página no meio da espera, ainda com o catálogo inválido, retoma o "Publicando…"', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const sha = s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ id: 'coleira-teste', nome: '' }) }, 'Painel: estragou');
    const central = criarCentral({
      api: s.api,
      armazem: criarArmazemEmMemoria(),
      memoria: criarMemoriaEmMemoria({ sha, tipo: 'restauracao', desde: 1_000_000 }),
      atrasoDaGravacaoMs: 0,
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => 1_000_000, esperar: async () => void (s.versaoNoAr.commit = sha) },
    });
    await central.iniciar();
    expect(central.obter().fase).toBe('conteudo-invalido');
    await aguardarFase(central, 'no-ar');
  });
});

describe('a base nova depois de publicar', () => {
  it('o diálogo só passa a "aguardando" (com "Fechar") depois de a base publicada chegar: nada de editar sobre a base velha', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Nome Publicado');
    const original = s.api.estado.bind(s.api);
    let liberar!: () => void;
    vi.spyOn(s.api, 'estado').mockImplementation(() => new Promise((resolver) => (liberar = () => resolver(original()))));
    const publicacao = central.publicar();
    await vi.waitFor(() => expect(liberar).toBeTypeOf('function'));
    expect(central.obter().publicacao.fase).toBe('publicando');
    liberar();
    expect(await publicacao).toMatchObject({ tipo: 'ok' });
    expect(central.obter().publicacao.fase).toMatch(/aguardando|no-ar/);
    expect(central.obter().base?.sha).toBe(s.github.cabeca());
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Nome Publicado');
    expect(central.obter().precisaRecarregar).toBe(false);
  });

  it('se a base nova não chega (sem rede logo depois do commit), a tela avisa em vez de mostrar o catálogo antigo em silêncio, e recarregar resolve', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Nome Publicado');
    const consulta = vi.spyOn(s.api, 'estado').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão'));
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(central.obter().precisaRecarregar).toBe(true);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
    consulta.mockRestore();
    await central.iniciar();
    expect(central.obter().precisaRecarregar).toBe(false);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Nome Publicado');
  });
});

describe('arquivos globais', () => {
  it('publicar uma alteração de cores grava cores.json', async () => {
    const { s, central } = await montar();
    central.editar((r, base) => definirGlobal(r, base, 'cores', [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }]));
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(s.github.texto('content/cores.json')).toContain('"id": "verde"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: altera Cores');
  });
});
