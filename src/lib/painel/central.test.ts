import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarArmazemEmMemoria, type ArmazemRascunho } from './armazem';
import { ErroDaApi } from './api';
import { criarCentral } from './central';
import { caminhoDoProduto, definirGlobal, definirProduto, guardarFoto, rascunhoVazio, type Rascunho } from './rascunho';
import { arquivosDoRepositorioDeTeste } from '../api/teste-api';
import { baseDeConteudo, criarServidorDeTeste } from './teste-painel';

async function montar(opcoes: { arquivos?: ReturnType<typeof arquivosDoRepositorioDeTeste>; guardado?: Rascunho | null; entrar?: boolean } = {}) {
  const s = await criarServidorDeTeste(opcoes.arquivos);
  if (opcoes.entrar !== false) await s.entrar();
  const armazem = criarArmazemEmMemoria(opcoes.guardado ?? null);
  const gravar = vi.spyOn(armazem, 'gravar');
  const limpar = vi.spyOn(armazem, 'limpar');
  const central = criarCentral({ api: s.api, armazem, atrasoDaGravacaoMs: 0, agora: () => new Date('2026-10-03T12:00:00Z') });
  return { s, armazem, central, gravar, limpar };
}

const coleiraDe = (c: ReturnType<ReturnType<typeof criarCentral>['obter']>) => c.base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;

describe('central do painel', () => {
  describe('abrir', () => {
    it('sem sessão a fase é "sem-sessao" (a tela leva para /admin/entrar)', async () => {
      const { central } = await montar({ entrar: false });
      await central.iniciar();
      expect(central.obter().fase).toBe('sem-sessao');
    });

    it('com sessão: a base, o conteúdo e um rascunho vazio', async () => {
      const { central, s } = await montar();
      expect(central.obter().fase).toBe('carregando');
      await central.iniciar();
      const e = central.obter();
      expect(e.fase).toBe('pronto');
      expect(e.base?.sha).toBe(s.github.cabeca());
      expect(e.conteudo).toEqual(e.base?.conteudo);
      expect(e.alteracoes).toBe(0);
      expect(e.rascunho?.baseSha).toBe(s.github.cabeca());
      expect(e.conflitos).toEqual([]);
    });

    it('abre sabendo qual commit o site mostra (o versao.json): é ele que vai no endereço das fotos publicadas', async () => {
      const { central, s } = await montar();
      s.versaoNoAr.commit = 'c'.repeat(40);
      await central.iniciar();
      expect(central.obter().commitNoAr).toBe('c'.repeat(40));
    });

    it('sem o versao.json (sem rede, ou o site fora do ar), o painel abre do mesmo jeito, com o commit do catálogo de agora como reserva', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      const api = { ...s.api, versao: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
      const central = criarCentral({ api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'pronto', commitNoAr: s.github.cabeca() });
    });

    it('erro de rede: mensagem em português, vale tentar de novo, e tentar de novo funciona', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      let falhar = true;
      const api = { ...s.api, estado: () => (falhar ? Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) : s.api.estado()) };
      const central = criarCentral({ api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'erro', repetivel: true, mensagemDeErro: 'Sem conexão com o servidor. Confira a internet e tente de novo.' });
      falhar = false;
      await central.iniciar();
      expect(central.obter().fase).toBe('pronto');
    });

    it('um catálogo publicado inválido não abre o editor: lista os problemas', async () => {
      const arquivos = arquivosDoRepositorioDeTeste();
      arquivos['content/produtos/coleira-teste.json'] = JSON.stringify({ id: 'coleira-teste', nome: '' });
      const { central } = await montar({ arquivos });
      await central.iniciar();
      const e = central.obter();
      expect(e.fase).toBe('conteudo-invalido');
      expect(e.base).toBeNull();
      expect(e.problemasDoCatalogo.some((p) => p.caminho.startsWith('produtos/coleira-teste.json'))).toBe(true);
    });
  });

  describe('catálogo publicado que nem lê (JSON quebrado)', () => {
    it('o painel não vira um erro sem saída: entra em "conteudo-invalido", para o histórico poder voltar a uma versão boa', async () => {
      const arquivos = arquivosDoRepositorioDeTeste();
      arquivos['content/produtos/coleira-teste.json'] = '{ isto nao e json';
      const { central } = await montar({ arquivos });
      await central.iniciar();
      const e = central.obter();
      expect(e.fase).toBe('conteudo-invalido');
      expect(e.base).toBeNull();
      expect(e.problemasDoCatalogo).toEqual([{ nivel: 'erro', caminho: '', mensagem: 'content/produtos/coleira-teste.json não é um JSON válido.' }]);
    });

    it('um erro do servidor que não é de conteúdo continua sendo "erro" (com "tentar de novo")', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      const api = { ...s.api, estado: () => Promise.reject(new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.')) };
      const central = criarCentral({ api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'erro', repetivel: true });
    });
  });

  describe('editar e guardar', () => {
    it('cada edição atualiza o conteúdo e o contador, e o rascunho vai para o armazém numa gravação só', async () => {
      const { central, armazem, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'A' }));
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'AB' }));
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'ABC' }));
      expect(central.obter().alteracoes).toBe(1);
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('ABC');
      expect(gravar).not.toHaveBeenCalled();
      await central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('ABC');
    });

    it('salvarAgora começa a gravar na hora, sem esperar uma volta da fila (é o que a página que vai embora consegue fazer)', async () => {
      const { central, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'A' }));
      const pronto = central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      await pronto;
    });

    describe('o atraso da gravação', () => {
      async function comRelogioFalso(atraso: number) {
        const s = await criarServidorDeTeste();
        await s.entrar();
        const armazem = criarArmazemEmMemoria();
        const gravar = vi.spyOn(armazem, 'gravar');
        const central = criarCentral({ api: s.api, armazem, atrasoDaGravacaoMs: atraso });
        await central.iniciar();
        vi.useFakeTimers();
        return { central, gravar };
      }
      afterEach(() => vi.useRealTimers());

      it('um rascunho sem fotos novas é gravado em 50 ms: recarregar a página logo depois de editar não o perde', async () => {
        const { central, gravar } = await comRelogioFalso(300);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Novo nome' }));
        vi.advanceTimersByTime(49);
        expect(gravar).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(gravar).toHaveBeenCalledTimes(1);
      });

      it('com fotos novas, que a cada gravação são escritas de novo, espera o atraso inteiro', async () => {
        const { central, gravar } = await comRelogioFalso(300);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', new Blob(['nova'])), base, { ...coleira, fotos: [...coleira.fotos, { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] }));
        vi.advanceTimersByTime(299);
        expect(gravar).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(gravar).toHaveBeenCalledTimes(1);
      });

      it('o atraso configurado vale como teto também para o rascunho leve', async () => {
        const { central, gravar } = await comRelogioFalso(10);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Novo nome' }));
        vi.advanceTimersByTime(10);
        expect(gravar).toHaveBeenCalledTimes(1);
      });
    });

    it('uma gravação que chega com outra em curso espera a anterior, e a última palavra é a mais nova', async () => {
      const { central, armazem, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      let liberar!: () => void;
      gravar.mockImplementationOnce(async () => {
        await new Promise<void>((resolver) => (liberar = resolver));
      });
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Primeiro' }));
      const primeira = central.salvarAgora();
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Segundo' }));
      const segunda = central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      liberar();
      await Promise.all([primeira, segunda]);
      expect(gravar).toHaveBeenCalledTimes(2);
      expect(gravar.mock.calls.map(([r]) => r.produtos['coleira-teste']?.nome)).toEqual(['Primeiro', 'Segundo']);
      expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('Segundo');
    });

    it('voltar ao que está publicado esvazia o rascunho e apaga o que estava guardado', async () => {
      const { central, armazem, limpar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro' }));
      await central.salvarAgora();
      expect(await armazem.ler()).not.toBeNull();
      central.editar((r, base) => definirProduto(r, base, coleira));
      await central.salvarAgora();
      expect(central.obter().alteracoes).toBe(0);
      expect(limpar).toHaveBeenCalled();
      expect(await armazem.ler()).toBeNull();
    });

    it('descartar o rascunho limpa tudo e o armazém', async () => {
      const { central, armazem } = await montar();
      await central.iniciar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await central.salvarAgora();
      await central.descartarRascunho();
      expect(central.obter().alteracoes).toBe(0);
      expect(await armazem.ler()).toBeNull();
    });

    it('se a gravação falha, o painel segue em memória e avisa (salvo: false)', async () => {
      const { central, armazem } = await montar();
      vi.spyOn(armazem, 'gravar').mockRejectedValue(new Error('cota cheia'));
      await central.iniciar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await central.salvarAgora();
      expect(central.obter()).toMatchObject({ salvo: false, alteracoes: 1 });
    });

    it('edição antes de abrir não faz nada', async () => {
      const { central } = await montar();
      central.editar((r) => r);
      expect(central.obter().rascunho).toBeNull();
    });

    it('avisa quem assinou a cada mudança, e para depois de cancelar', async () => {
      const { central } = await montar();
      const ouvinte = vi.fn();
      const cancelar = central.assinar(ouvinte);
      await central.iniciar();
      expect(ouvinte).toHaveBeenCalled();
      const chamadas = ouvinte.mock.calls.length;
      cancelar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      expect(ouvinte.mock.calls.length).toBe(chamadas);
    });
  });

  describe('abrir com um rascunho guardado', () => {
    async function comRascunho(mudarPorFora?: (s: Awaited<ReturnType<typeof criarServidorDeTeste>>) => void) {
      const primeira = await montar();
      await primeira.central.iniciar();
      const coleira = coleiraDe(primeira.central.obter());
      primeira.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Minha Coleira' }));
      await primeira.central.salvarAgora();
      const guardado = (await primeira.armazem.ler())!;
      mudarPorFora?.(primeira.s);
      const central = criarCentral({ api: primeira.s.api, armazem: criarArmazemEmMemoria(guardado), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      return { central, guardado, s: primeira.s };
    }

    it('o mesmo catálogo: o rascunho volta como estava, sem aviso', async () => {
      const { central } = await comRascunho();
      expect(central.obter()).toMatchObject({ fase: 'pronto', alteracoes: 1, desatualizado: false, conflitos: [] });
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');
    });

    it('outra pessoa mexeu em outro arquivo: aviso de "mudou desde o início", sem conflito, e o outro arquivo atualizado', async () => {
      const { central } = await comRascunho((s) => s.github.commitExterno({ 'content/produtos/cinto-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/cinto-teste.json')!), nome: 'Cinto Novo' }) }));
      const e = central.obter();
      expect(e).toMatchObject({ desatualizado: true, conflitos: [], alteracoes: 1 });
      expect(e.conteudo?.produtos.find((p) => p.id === 'cinto-teste')?.nome).toBe('Cinto Novo');
      expect(e.rascunho?.baseSha).toBe(e.base?.sha);
      central.dispensarAvisos();
      expect(central.obter().desatualizado).toBe(false);
    });

    it('outra pessoa mexeu no mesmo arquivo: conflito ao abrir, resolvido "mantendo a minha" ou "descartando"', async () => {
      const mudar = (s: Awaited<ReturnType<typeof criarServidorDeTeste>>) =>
        s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Coleira da Outra Pessoa' }) });
      const um = await comRascunho(mudar);
      expect(um.central.obter().conflitos).toEqual([{ caminho: caminhoDoProduto('coleira-teste'), tipo: 'produto', rotulo: 'Minha Coleira', motivo: 'alterado', minha: 'gravar' }]);
      um.central.resolverConflito(caminhoDoProduto('coleira-teste'), 'minha');
      expect(um.central.obter()).toMatchObject({ conflitos: [], alteracoes: 1 });
      expect(um.central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');

      const dois = await comRascunho(mudar);
      dois.central.resolverConflito(caminhoDoProduto('coleira-teste'), 'publicada');
      expect(dois.central.obter()).toMatchObject({ conflitos: [], alteracoes: 0 });
      expect(dois.central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira da Outra Pessoa');
    });

    it('o que já estava publicado igual sai do rascunho e é avisado', async () => {
      const { central } = await comRascunho((servidor) => {
        const texto = JSON.parse(servidor.github.texto('content/produtos/coleira-teste.json')!);
        servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': `${JSON.stringify({ ...texto, nome: 'Minha Coleira' }, null, 2)}\n` });
      });
      expect(central.obter()).toMatchObject({ alteracoes: 0, jaPublicados: ['Minha Coleira'], conflitos: [] });
    });

    it('o rascunho reconciliado volta para o armazém com o SHA novo', async () => {
      const primeira = await montar();
      await primeira.central.iniciar();
      primeira.central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await primeira.central.salvarAgora();
      const guardado = (await primeira.armazem.ler())!;
      primeira.s.github.commitExterno({ 'content/linhas.json': primeira.s.github.texto('content/linhas.json')! + ' ' });
      const armazem = criarArmazemEmMemoria(guardado);
      const central = criarCentral({ api: primeira.s.api, armazem, atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      await central.salvarAgora();
      expect((await armazem.ler())?.baseSha).toBe(primeira.s.github.cabeca());
    });

    it('um rascunho guardado e vazio de alterações não vira "desatualizado"', async () => {
      const { s } = await montar();
      const antigo = rascunhoVazio(baseDeConteudo(undefined, 'f'.repeat(40)));
      const central = criarCentral({ api: s.api, armazem: criarArmazemEmMemoria(antigo), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'pronto', desatualizado: false, alteracoes: 0 });
    });
  });
});

describe('armazém que falha ao ler', () => {
  it('abre sem rascunho em vez de travar', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const quebrado: ArmazemRascunho = { persistente: true, ler: () => Promise.reject(new Error('banco corrompido')), gravar: async () => {}, limpar: async () => {} };
    const central = criarCentral({ api: s.api, armazem: quebrado, atrasoDaGravacaoMs: 0 });
    await central.iniciar();
    expect(central.obter()).toMatchObject({ fase: 'pronto', alteracoes: 0 });
  });
});
