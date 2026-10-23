import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import { ErroDaApi, type ClienteApi } from './api';
import type { ArmazemRascunho } from './armazem';
import { lerBase, type Base } from './base';
import { blobParaBase64 } from './bytes';
import { criarMemoriaEmMemoria, type MemoriaDaPublicacao } from './memoria';
import { montarPedido } from './pedido';
import { reconciliar, type Conflito } from './reconciliar';
import { conteudoDeTrabalho, contarAlteracoes, descartarItem, estaVazio, igualJson, itensAlterados, manterMinha, precosMudam, rascunhoVazio, type Rascunho } from './rascunho';
import { temErro, validarTrabalho, type ProblemaDoPainel } from './validar';

export type FaseDoPainel = 'carregando' | 'pronto' | 'sem-sessao' | 'erro' | 'conteudo-invalido';

/** Onde está uma publicação (ou restauração), do primeiro clique até o site no ar (spec §9.5). */
export type EstadoPublicacao =
  | { fase: 'ociosa' }
  | { fase: 'validando' }
  | { fase: 'enviando-fotos'; enviadas: number; total: number }
  | { fase: 'publicando' }
  /** O commit entrou; falta o site (e os PDFs) ficarem no ar. */
  | { fase: 'aguardando'; sha: string; tipo: 'publicacao' | 'restauracao' }
  | { fase: 'no-ar'; sha: string; tipo: 'publicacao' | 'restauracao' }
  /** Passaram 10 minutos sem o `versao.json` mostrar o commit: o build deve ter falhado. */
  | { fase: 'expirou'; sha: string; tipo: 'publicacao' | 'restauracao' }
  | { fase: 'falhou'; mensagem: string; repetivel: boolean };

export type Instantaneo = {
  fase: FaseDoPainel;
  /** A mensagem em português quando `fase` é "erro". */
  mensagemDeErro: string | null;
  /** Vale tentar de novo (sem internet ou erro do servidor). */
  repetivel: boolean;
  /** Os problemas do catálogo publicado quando `fase` é "conteudo-invalido". */
  problemasDoCatalogo: Problema[];
  /** O catálogo publicado e o rascunho, `null` até a fase "pronto". */
  base: Base | null;
  rascunho: Rascunho | null;
  /** O catálogo como a pessoa o vê: o publicado com o rascunho por cima. */
  conteudo: Conteudo | null;
  alteracoes: number;
  /** Arquivos do rascunho que também mudaram no catálogo publicado e esperam uma decisão. */
  conflitos: Conflito[];
  /** O aviso "o catálogo publicado mudou desde o início deste rascunho". */
  desatualizado: boolean;
  /** O que o rascunho queria e o catálogo publicado já tinha (saiu do rascunho). */
  jaPublicados: string[];
  /** `false` quando o rascunho só vive até fechar a página (IndexedDB indisponível). */
  persistente: boolean;
  /** `false` quando a última gravação do rascunho falhou. */
  salvo: boolean;
  /** Depois de publicar (ou restaurar), não deu para ler o catálogo novo: o que a tela mostra pode ser o de antes. Recarregar resolve. */
  precisaRecarregar: boolean;
  publicacao: EstadoPublicacao;
  /**
   * O commit que o site publicado mostra (`/versao.json`), lido ao abrir e a cada consulta da espera; `null` se não deu para
   * ler. As fotos publicadas vão com ele no endereço (`useUrlDaFoto`): quando o site troca de versão, elas são pedidas de novo.
   */
  commitNoAr: string | null;
};

export type ResultadoDaPublicacao =
  | { tipo: 'ok'; sha: string }
  | { tipo: 'invalido'; problemas: ProblemaDoPainel[] }
  | { tipo: 'conflitos'; conflitos: Conflito[] }
  | { tipo: 'sessao' }
  | { tipo: 'erro'; mensagem: string; repetivel: boolean }
  /** Nada a fazer: o painel não abriu, não há alterações ou já há uma publicação em andamento. */
  | { tipo: 'nada' };

export type ResultadoDaRestauracao =
  | { tipo: 'ok'; sha: string }
  | { tipo: 'rascunho-pendente' }
  | { tipo: 'sessao' }
  | { tipo: 'erro'; mensagem: string; repetivel: boolean }
  | { tipo: 'nada' };

export type DependenciasDaCentral = {
  api: ClienteApi;
  armazem: ArmazemRascunho;
  memoria?: MemoriaDaPublicacao;
  agora?: () => Date;
  /** Atraso para juntar várias edições numa gravação só (0 nos testes). */
  atrasoDaGravacaoMs?: number;
  /** A espera pelo site no ar: de quanto em quanto tempo consultar e por quanto tempo (spec §9.5: 10 s e 10 min). */
  acompanhamento?: { intervaloMs: number; limiteMs: number; esperar: (ms: number) => Promise<void>; relogioMs: () => number };
};

export type Central = {
  assinar(ouvinte: () => void): () => void;
  obter(): Instantaneo;
  /** Abre o painel: consulta o estado, lê o rascunho e o reconcilia. Chamar de novo recarrega. */
  iniciar(): Promise<void>;
  /** Aplica uma edição ao rascunho e o guarda. */
  editar(alterar: (rascunho: Rascunho, base: Base) => Rascunho): void;
  /** Resolve um conflito: "minha" mantém a minha versão, "publicada" descarta as minhas alterações do item. */
  resolverConflito(caminho: string, escolha: 'minha' | 'publicada'): void;
  dispensarAvisos(): void;
  descartarRascunho(): Promise<void>;
  /** Valida e publica o rascunho (spec §9.5). */
  publicar(): Promise<ResultadoDaPublicacao>;
  /** Volta o catálogo para uma versão do histórico (spec §9.6). Só sem rascunho pendente. */
  restaurar(sha: string): Promise<ResultadoDaRestauracao>;
  /** Fecha o aviso "No ar ✓" ou a falha da publicação. */
  dispensarPublicacao(): void;
  /** Espera as gravações pendentes do rascunho (ao sair da página e nos testes). */
  salvarAgora(): Promise<void>;
};

export const INSTANTANEO_INICIAL: Instantaneo = {
  fase: 'carregando',
  mensagemDeErro: null,
  repetivel: false,
  problemasDoCatalogo: [],
  base: null,
  rascunho: null,
  conteudo: null,
  alteracoes: 0,
  conflitos: [],
  desatualizado: false,
  jaPublicados: [],
  persistente: true,
  salvo: true,
  precisaRecarregar: false,
  publicacao: { fase: 'ociosa' },
  commitNoAr: null,
};

const ACOMPANHAMENTO_PADRAO: NonNullable<DependenciasDaCentral['acompanhamento']> = {
  intervaloMs: 10_000,
  limiteMs: 10 * 60_000,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  relogioMs: () => Date.now(),
};

const EM_ANDAMENTO = new Set<EstadoPublicacao['fase']>(['validando', 'enviando-fotos', 'publicando']);
const MAXIMO_DE_TENTATIVAS = 3;
const ATRASO_DO_RASCUNHO_LEVE_MS = 50;

export function criarCentral({
  api,
  armazem,
  memoria = criarMemoriaEmMemoria(),
  agora = () => new Date(),
  atrasoDaGravacaoMs = 300,
  acompanhamento = ACOMPANHAMENTO_PADRAO,
}: DependenciasDaCentral): Central {
  let estado: Instantaneo = { ...INSTANTANEO_INICIAL, persistente: armazem.persistente };
  const ouvintes = new Set<() => void>();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let gravacoesPendentes = false;
  let fila: Promise<void> = Promise.resolve();
  let gravacoesEmCurso = 0;
  /** SHA dos blobs das fotos já enviadas, para uma nova tentativa não enviá-las de novo. */
  const fotosEnviadas = new Map<string, string>();
  /** Cada espera pelo site tem a sua geração; começar outra publicação encerra a anterior. */
  let geracao = 0;

  function definir(parcial: Partial<Instantaneo>) {
    estado = { ...estado, ...parcial };
    for (const ouvinte of ouvintes) ouvinte();
  }

  /** Atualiza o rascunho e tudo o que dele se deriva. */
  function definirRascunho(rascunho: Rascunho, base: Base, extras: Partial<Instantaneo> = {}) {
    const emDisputa = new Set(Object.keys(rascunho.shaOriginal));
    const conflitos = (extras.conflitos ?? estado.conflitos).filter((c) => emDisputa.has(c.caminho));
    definir({ ...extras, base, rascunho, conteudo: conteudoDeTrabalho(base, rascunho), alteracoes: contarAlteracoes(base, rascunho), conflitos });
  }

  function salvarAgora(): Promise<void> {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
      temporizador = undefined;
    }
    if (!gravacoesPendentes) return fila;
    gravacoesPendentes = false;
    const rascunho = estado.rascunho;
    const escrever = () => (rascunho && !estaVazio(rascunho) ? armazem.gravar(rascunho) : armazem.limpar());
    // Com a fila parada, a gravação começa já, dentro do evento que a pediu: numa página que está indo embora (`pagehide`),
    // uma gravação que espera a volta de um `.then` não chega a acontecer, e o rascunho de quem recarregou logo após editar se perde.
    gravacoesEmCurso += 1;
    const gravacao = gravacoesEmCurso === 1 ? escrever() : fila.then(escrever);
    fila = gravacao
      .then(() => definir({ salvo: true }))
      .catch(() => definir({ salvo: false }))
      .finally(() => {
        gravacoesEmCurso -= 1;
      });
    return fila;
  }

  function agendarGravacao() {
    gravacoesPendentes = true;
    // Gravar no `pagehide` não adianta: o IndexedDB não conclui uma escrita enquanto a página é descarregada (verificado no
    // Chromium). Só o que já foi gravado sobrevive a um recarregar, então o rascunho leve é gravado quase na hora. Com fotos
    // novas cada gravação reescreve os bytes delas, e aí vale o atraso inteiro.
    const temFotosNovas = Object.keys(estado.rascunho?.fotos ?? {}).length > 0;
    const espera = temFotosNovas ? atrasoDaGravacaoMs : Math.min(atrasoDaGravacaoMs, ATRASO_DO_RASCUNHO_LEVE_MS);
    if (temporizador === undefined) temporizador = setTimeout(() => void salvarAgora(), espera);
  }

  /** O que a reconciliação muda (SHA da base, itens já publicados) precisa voltar para o disco. */
  function guardarSeMudou(antes: Rascunho | null, depois: Rascunho) {
    if (antes && !igualJson(antes, depois)) agendarGravacao();
  }

  /**
   * Guarda o commit que o site mostra, se mudou (as telas das fotos dependem dele). `leitura` é a ordem em que o pedido do
   * `/versao.json` saiu: uma resposta que chega depois de a de um pedido mais novo ter sido aplicada é velha e não vale (o abrir
   * de "Recarregar o catálogo", no meio da espera, não pode devolver as fotos ao endereço de antes).
   */
  let leiturasPedidas = 0;
  let leituraAplicada = 0;
  function anotarCommitNoAr(commit: string | null, leitura: number) {
    if (!commit || leitura < leituraAplicada) return;
    leituraAplicada = leitura;
    if (commit !== estado.commitNoAr) definir({ commitNoAr: commit });
  }

  async function iniciar(): Promise<void> {
    definir({ fase: 'carregando', mensagemDeErro: null });
    // O pedido sai junto com o do estado (os tempos não se somam), mas a abertura espera a resposta ou o erro dele: é um arquivo
    // estático da mesma origem, mais rápido que a API. Um erro não impede a abertura: as fotos usam o commit do catálogo.
    const leitura = (leiturasPedidas += 1);
    const versao = Promise.resolve()
      .then(() => api.versao())
      .then((v) => v.commit, () => null);
    let bruto;
    try {
      bruto = await api.estado();
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return definir({ fase: 'sem-sessao' });
      const erro = e instanceof ErroDaApi ? e : null;
      // Um JSON quebrado (ou que falta) no repositório é um catálogo inválido como outro qualquer: o histórico continua abrindo.
      if (erro?.codigo === 'conteudo-invalido') {
        definir({ fase: 'conteudo-invalido', base: null, rascunho: null, conteudo: null, problemasDoCatalogo: [{ nivel: 'erro', caminho: '', mensagem: erro.message }] });
        return retomarEspera();
      }
      return definir({ fase: 'erro', mensagemDeErro: erro?.message ?? 'Não foi possível abrir o painel. Tente de novo.', repetivel: erro?.repetivel ?? true });
    }
    const { base, problemas } = lerBase(bruto);
    if (!base) {
      definir({ fase: 'conteudo-invalido', problemasDoCatalogo: problemas, precisaRecarregar: false });
      return retomarEspera();
    }

    let guardado: Rascunho | null = null;
    try {
      guardado = await armazem.ler();
    } catch {
      guardado = null;
    }
    const reconciliado = guardado ? reconciliar(guardado, base) : null;
    const rascunho = reconciliado?.rascunho ?? rascunhoVazio(base, agora());
    // Sem o versao.json, o reserva é a base de agora (o catálogo de quando o painel abriu): ela não anda com as publicações, que
    // chegam antes de o site; só as leituras do versao.json movem o commit depois disso.
    anotarCommitNoAr((await versao) ?? base.sha, leitura);
    definirRascunho(rascunho, base, {
      fase: 'pronto',
      conflitos: reconciliado?.conflitos ?? [],
      desatualizado: reconciliado?.desatualizado ?? false,
      jaPublicados: reconciliado?.jaPublicados ?? [],
      persistente: armazem.persistente,
      precisaRecarregar: false,
      problemasDoCatalogo: [],
    });
    guardarSeMudou(guardado, rascunho);
    retomarEspera();
  }

  /** Reconsulta o catálogo publicado e reconcilia o rascunho com ele. `false` se não foi possível consultar. */
  async function recarregar(): Promise<boolean> {
    try {
      const { base } = lerBase(await api.estado());
      if (!base || !estado.rascunho) return false;
      const antes = estado.rascunho;
      const r = reconciliar(antes, base);
      definirRascunho(r.rascunho, base, {
        conflitos: r.conflitos,
        desatualizado: estado.desatualizado || r.desatualizado,
        jaPublicados: [...new Set([...estado.jaPublicados, ...r.jaPublicados])],
      });
      guardarSeMudou(antes, r.rascunho);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * O site já mostra a publicação quando o `versao.json` tem o commit dela, ou um commit mais novo que a contém: se alguém
   * commitar logo depois, o build que entra no ar pode ser o dessa pessoa. Depois da publicação a branch só anda para a frente,
   * então um commit no ar que é a cabeça da branch agora (a API diz qual é) já tem a publicação dentro. Cada commit que não é o
   * da publicação é conferido uma vez só; se a pergunta falhar, ele volta a ser conferido na próxima consulta.
   */
  async function estaNoAr(sha: string, conferidos: Set<string>): Promise<boolean> {
    const leitura = (leiturasPedidas += 1);
    const { commit } = await api.versao();
    anotarCommitNoAr(commit, leitura);
    if (commit === sha) return true;
    if (!commit || conferidos.has(commit)) return false;
    const cabeca = (await api.estado()).sha;
    conferidos.add(commit);
    return cabeca === commit;
  }

  function aguardarSite(sha: string, tipo: 'publicacao' | 'restauracao', desde: number) {
    geracao += 1;
    const minha = geracao;
    memoria.gravar({ sha, tipo, desde });
    definir({ publicacao: { fase: 'aguardando', sha, tipo } });
    const conferidos = new Set<string>();
    void (async () => {
      while (minha === geracao) {
        try {
          if (await estaNoAr(sha, conferidos)) {
            if (minha !== geracao) return;
            memoria.limpar();
            return definir({ publicacao: { fase: 'no-ar', sha, tipo } });
          }
        } catch {
          /* o site pode estar trocando de versão: tenta de novo */
        }
        if (acompanhamento.relogioMs() - desde >= acompanhamento.limiteMs) {
          if (minha !== geracao) return;
          memoria.limpar();
          return definir({ publicacao: { fase: 'expirou', sha, tipo } });
        }
        await acompanhamento.esperar(acompanhamento.intervaloMs);
      }
    })();
  }

  function retomarEspera() {
    const emCurso = memoria.ler();
    if (emCurso && estado.publicacao.fase === 'ociosa') aguardarSite(emCurso.sha, emCurso.tipo, emCurso.desde);
  }

  /**
   * Depois de um commit, traz o catálogo publicado de agora para a tela, antes de liberar a edição (a fase segue "publicando", com o
   * diálogo bloqueado): uma edição feita sobre a base velha viraria um falso conflito da pessoa consigo mesma. Tenta até 3 vezes; se
   * nenhuma consulta funcionar, `precisaRecarregar` avisa a tela em vez de deixá-la mostrar o catálogo de antes em silêncio.
   */
  async function trazerABaseNova(sha: string): Promise<void> {
    let consultou = false;
    for (let tentativa = 0; tentativa < 3 && !(consultou && estado.base?.sha === sha); tentativa += 1) {
      if (await recarregar()) consultou = true;
    }
    definir({ precisaRecarregar: !consultou });
  }

  /** O commit entrou: o rascunho some (spec §9.5, passo 4), a base nova chega e começa a espera pelo site. */
  async function concluir(sha: string): Promise<ResultadoDaPublicacao> {
    const { base } = estado;
    if (base) definirRascunho(rascunhoVazio(base, agora()), base, { conflitos: [], desatualizado: false, jaPublicados: [] });
    fotosEnviadas.clear();
    agendarGravacao();
    await salvarAgora();
    const desde = acompanhamento.relogioMs();
    // Se a página for recarregada agora, a espera retoma: o commit já entrou.
    memoria.gravar({ sha, tipo: 'publicacao', desde });
    await trazerABaseNova(sha);
    aguardarSite(sha, 'publicacao', desde);
    return { tipo: 'ok', sha };
  }

  function emSessaoExpirada(): { tipo: 'sessao' } {
    definir({ fase: 'sem-sessao', publicacao: { fase: 'ociosa' } });
    return { tipo: 'sessao' };
  }

  function falhou(e: unknown): { tipo: 'erro'; mensagem: string; repetivel: boolean } {
    const erro = e instanceof ErroDaApi ? e : null;
    const mensagem = erro?.message ?? 'Algo deu errado. Tente de novo.';
    const repetivel = erro?.repetivel ?? true;
    definir({ publicacao: { fase: 'falhou', mensagem, repetivel } });
    return { tipo: 'erro', mensagem, repetivel };
  }

  async function enviarFotos(): Promise<void> {
    const { base, rascunho } = estado;
    if (!base || !rascunho) return;
    const pendentes = itensAlterados(base, rascunho).filter((i) => i.tipo === 'foto' && i.acao === 'gravar' && !fotosEnviadas.has(i.rotulo));
    for (const [i, item] of pendentes.entries()) {
      definir({ publicacao: { fase: 'enviando-fotos', enviadas: i, total: pendentes.length } });
      fotosEnviadas.set(item.rotulo, await api.enviarFoto(await blobParaBase64(rascunho.fotos[item.rotulo])));
    }
    if (pendentes.length > 0) definir({ publicacao: { fase: 'enviando-fotos', enviadas: pendentes.length, total: pendentes.length } });
  }

  async function publicar(): Promise<ResultadoDaPublicacao> {
    if (estado.fase !== 'pronto' || !estado.base || !estado.rascunho || estado.alteracoes === 0 || EM_ANDAMENTO.has(estado.publicacao.fase)) return { tipo: 'nada' };
    if (estado.conflitos.length > 0) return { tipo: 'conflitos', conflitos: estado.conflitos };
    geracao += 1;
    definir({ publicacao: { fase: 'validando' } });
    // Publicação com preços: o que outra pessoa publicou desde que este painel abriu entra na base antes de montar o pedido. O
    // servidor só confere o SHA de cada arquivo, e não notaria um preço digitado para um produto que ela excluiu (o build
    // recusaria o arquivo inteiro). Se a consulta falhar, segue como antes: o servidor ainda confere os SHAs.
    if (precosMudam(estado.base, estado.rascunho) && (await recarregar())) {
      if (estado.conflitos.length > 0) {
        definir({ publicacao: { fase: 'ociosa' } });
        return { tipo: 'conflitos', conflitos: estado.conflitos };
      }
      if (estado.alteracoes === 0 && estado.base) return concluir(estado.base.sha);
    }
    if (!estado.base || !estado.rascunho) return { tipo: 'nada' };
    const problemas = validarTrabalho(estado.base, estado.rascunho);
    if (temErro(problemas)) {
      definir({ publicacao: { fase: 'ociosa' } });
      return { tipo: 'invalido', problemas };
    }
    for (let tentativa = 1; tentativa <= MAXIMO_DE_TENTATIVAS; tentativa += 1) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return { tipo: 'nada' };
      try {
        await enviarFotos();
        definir({ publicacao: { fase: 'publicando' } });
        const sha = await api.publicar(montarPedido(base, rascunho, Object.fromEntries(fotosEnviadas)));
        return await concluir(sha);
      } catch (e) {
        if (!(e instanceof ErroDaApi)) return falhou(e);
        if (e.sessaoExpirada) return emSessaoExpirada();
        if (e.codigo !== 'conflito' && !e.repetivel) return falhou(e);
        // Conflito, ou um 5xx em que o commit pode ter entrado mesmo assim: confere com o catálogo publicado agora.
        if (!(await recarregar())) return falhou(e);
        if (estado.conflitos.length > 0) {
          definir({ publicacao: { fase: 'ociosa' } });
          return { tipo: 'conflitos', conflitos: estado.conflitos };
        }
        if (estado.alteracoes === 0 && estado.base) return concluir(estado.base.sha);
        if (e.codigo !== 'conflito') return falhou(e);
      }
    }
    return falhou(new ErroDaApi(409, 'conflito', 'O catálogo continua mudando enquanto você publica. Tente de novo.'));
  }

  async function restaurar(sha: string): Promise<ResultadoDaRestauracao> {
    if (estado.fase !== 'pronto' && estado.fase !== 'conteudo-invalido') return { tipo: 'nada' };
    if (EM_ANDAMENTO.has(estado.publicacao.fase)) return { tipo: 'nada' };
    if (estado.alteracoes > 0) return { tipo: 'rascunho-pendente' };
    definir({ publicacao: { fase: 'publicando' } });
    try {
      const novo = await api.restaurar(sha);
      const desde = acompanhamento.relogioMs();
      memoria.gravar({ sha: novo, tipo: 'restauracao', desde });
      // Vindo de um catálogo inválido (o caso em que a restauração mais serve), não há base nem rascunho para recarregar: o painel abre de novo.
      if (estado.fase === 'conteudo-invalido') await iniciar();
      else await trazerABaseNova(novo);
      aguardarSite(novo, 'restauracao', desde);
      return { tipo: 'ok', sha: novo };
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return emSessaoExpirada();
      return falhou(e);
    }
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    obter: () => estado,
    iniciar,
    editar(alterar) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return;
      definirRascunho(alterar(rascunho, base), base);
      agendarGravacao();
    },
    resolverConflito(caminho, escolha) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return;
      const resolvido = escolha === 'minha' ? manterMinha(rascunho, base, caminho) : descartarItem(rascunho, base, caminho);
      definirRascunho(resolvido, base, { conflitos: estado.conflitos.filter((c) => c.caminho !== caminho) });
      agendarGravacao();
    },
    dispensarAvisos() {
      definir({ desatualizado: false, jaPublicados: [] });
    },
    async descartarRascunho() {
      const { base } = estado;
      if (!base) return;
      definirRascunho(rascunhoVazio(base, agora()), base, { conflitos: [], desatualizado: false, jaPublicados: [] });
      fotosEnviadas.clear();
      agendarGravacao();
      await salvarAgora();
    },
    publicar,
    restaurar,
    dispensarPublicacao() {
      if (['no-ar', 'expirou', 'falhou'].includes(estado.publicacao.fase)) definir({ publicacao: { fase: 'ociosa' } });
    },
    salvarAgora,
  };
}
