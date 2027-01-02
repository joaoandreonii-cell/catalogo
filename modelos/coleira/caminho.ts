import { contornoFechado } from '../comum/contorno';
import type { Superficie } from '../comum/folha';
import { escalar, passos, produtoEscalar, produtoVetorial, somar, subtrair, suavizar, tamanho, unitario, type V2, type V3 } from '../comum/vetor';
import type { MedidasDaColeira } from './medidas';

const Y: V3 = [0, 1, 0];
const PASSO = 0.1;
/** Folga entre duas camadas de couro encostadas. */
const FOLGA = 0.05;

/** Interpola entre pares (posição, valor), sem quina. */
const entre = (pares: V2[]) => (s: number) => {
  if (s <= pares[0][0]) return pares[0][1];
  for (let i = 1; i < pares.length; i++) {
    const [[a, va], [b, vb]] = [pares[i - 1], pares[i]];
    if (s <= b) return va + (vb - va) * suavizar(a, b, s);
  }
  return pares[pares.length - 1][1];
};

const grau = (g: number) => (g * Math.PI) / 180;

/** O quadro do passador ou da meia argola: a origem no meio da barra que fica entre as camadas e a direção em que a peça sai. */
export type EixoDaPeca = { origem: V3; fora: V3 };

/** A primeira e a última das posições em que a dobra está presa, por rebites ou por costuras. */
export function pontasDaEmenda({ rebites, costuras = [] }: MedidasDaColeira) {
  const presas = [...rebites.map(([s]) => s), ...costuras];
  return { primeiro: Math.min(...presas), ultimo: Math.max(...presas) };
}

export type Caminho = ReturnType<typeof caminhoDaTira>;

/**
 * O caminho da tira vista de cima, numa linha só: a sobra por dentro, a dobra na barra da fivela, a volta no pescoço e a ponta por
 * cima. `q` anda por essa linha em milímetros de couro, então os furos e a gravação ficam na distância certa também nas curvas.
 */
export function caminhoDaTira(m: MedidasDaColeira) {
  const { volta, trilho, naFaixa } = contornoFechado(m.contorno);
  const E = m.tira.espessura;
  const F = m.forro ?? 0;
  const { barra, sobra, passador, argola, fivela } = m;

  // As barras do passador e da meia argola ficam entre as duas camadas e estufam uma para cada lado.
  const calombo = (s: number, lado: 'fora' | 'dentro') =>
    [passador, argola].reduce((w, { s: c, arame }) => w + 2 * arame * (lado === 'fora' ? 0.55 : 0.45) * Math.exp(-(((s - c) / (2.2 + arame)) ** 2)), 0);

  const centroDaBarra = -E / 2;
  const dobra = fivela.arame + 0.3 + E / 2;
  const deFora = (s: number) => (centroDaBarra + dobra) * (1 - suavizar(barra, barra + 9, s)) + calombo(s, 'fora');
  const deDentro = (s: number) => (centroDaBarra - dobra) * (1 - suavizar(barra, barra + 9, s)) - (E + F + FOLGA) * suavizar(barra, barra + 9, s) - calombo(s, 'dentro');

  const { p: pb, t: tb, n: nb } = trilho(barra);
  const origemDaBarra = somar(pb, escalar(nb, centroDaBarra));
  // O quadro da fivela sai reto da barra, para longe da tira.
  const abre = grau(fivela.abre);
  const aoLongo = somar(escalar(tb, -Math.cos(abre)), escalar(nb, Math.sin(abre)));
  const paraFora = somar(escalar(tb, Math.sin(abre)), escalar(nb, Math.cos(abre)));
  /** Ponto do quadro da fivela: `u` mm da barra para o rolete, `y` para cima e `w` para fora. */
  const naFivela = (u: number, y: number, w: number): V3 => somar(somar(origemDaBarra, escalar(aoLongo, u)), somar(escalar(paraFora, w), [0, y, 0]));

  // Por cima: passa por dentro do rolete, sobe sobre a dobra, corre por cima das cabeças dos rebites e encosta na volta de baixo.
  const { primeiro, ultimo } = pontasDaEmenda(m);
  const sobreOsRebites = m.rebites.length > 0 ? E + F + m.rebite.altura + 0.15 + (F && 0.5) : E + F + (m.folga ?? 0);
  const porCimaCom = (aperto: number) => entre([
    [barra - fivela.comprimento - 22, 0], [barra - fivela.comprimento - 3, aperto],
    [barra + 1, Math.max(centroDaBarra + dobra + E + F + FOLGA, sobreOsRebites)],
    [primeiro, sobreOsRebites + 0.35], [passador.s, sobreOsRebites + 0.3], [ultimo + m.rebite.raio - 1, sobreOsRebites],
    [ultimo + 12, E + F + (m.folga ?? 0.3)],
  ]);
  // Onde a volta do pescoço é mais aberta que o quadro da fivela, o rolete empurra o couro para dentro.
  const meioRolete = fivela.rolete.lado / 2;
  const livre = passos(-meioRolete, meioRolete, 8).map((d) => {
    const s = barra - fivela.comprimento + d;
    const { p, n } = trilho(s);
    return produtoEscalar(subtrair(naFivela(-(s - barra), 0, -meioRolete), p), n) - E / 2 - 0.1 - porCimaCom(0)(s);
  });
  const reto = porCimaCom(Math.min(0, ...livre) * 1.2);
  // Sem rebites entre elas, a ponta sobe e desce com a camada de baixo.
  const porCima = m.rebites.length > 0 ? reto : (s: number) => reto(s) + calombo(s, 'fora');
  /** Daqui em diante a ponta não acompanha mais a curva: segue quase reta. */
  const solta = volta + ultimo + m.ponta.soltaEm;

  const pontos: V3[] = [];
  const marcas = { barraDentro: 0, barraFora: 0 };
  for (let d = sobra; d > 0; d -= PASSO) pontos.push(naFaixa(barra + d, 0, deDentro(barra + d)));
  marcas.barraDentro = pontos.length;
  const naDobra = Math.ceil((Math.PI * dobra) / PASSO);
  for (let i = 0; i < naDobra; i++) {
    const a = (Math.PI * i) / naDobra;
    pontos.push(somar(origemDaBarra, somar(escalar(tb, -dobra * Math.sin(a)), escalar(nb, -dobra * Math.cos(a)))));
  }
  marcas.barraFora = pontos.length;
  const indiceDe = (s: number) => marcas.barraFora + (s - barra) / PASSO;
  for (let s = barra; s < solta; s += PASSO) pontos.push(naFaixa(s, 0, s < volta / 2 ? deFora(s) : porCima(s - volta)));
  const fim = pontos.length - 1;
  const inicioDaPonta = pontos[fim];
  let direcao = unitario(subtrair(pontos[fim], pontos[fim - 8]));
  let atual = inicioDaPonta;
  for (let d = 0; d < 150; d += PASSO) {
    direcao = unitario(subtrair(direcao, escalar(produtoVetorial(direcao, Y), PASSO / m.ponta.raio)));
    atual = somar(atual, escalar(direcao, PASSO));
    pontos.push(atual);
  }

  const ate = [0];
  for (let i = 1; i < pontos.length; i++) ate.push(ate[i - 1] + tamanho(subtrair(pontos[i], pontos[i - 1])));
  const linha = (q: number): V3 => {
    let i = 0;
    let j = ate.length - 1;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (ate[k] <= q) i = k;
      else j = k;
    }
    // Fora das pontas, continua reto: a normal da última fileira sai certa.
    return somar(pontos[i], escalar(subtrair(pontos[j], pontos[i]), (q - ate[i]) / (ate[j] - ate[i])));
  };
  /** `q` da tira sobre a posição `s` do contorno: na camada de fora, ou na que passa por cima (segunda vez pela frente). */
  const qDe = (s: number, camada: 'dentro' | 'fora' | 'cima') => {
    const i = camada === 'dentro' ? (sobra - (s - barra)) / PASSO : indiceDe(camada === 'cima' ? s + volta : s);
    const a = Math.floor(i);
    return ate[a] + (ate[a + 1] - ate[a]) * (i - a);
  };

  const alturaDoPino = fivela.rolete.lado / 2 + fivela.pino;
  const subidaDoPino = fivela.arame + fivela.pino;
  /** O eixo do pino, de cima da barra até passar do rolete. */
  const pino = (u: number) => naFivela(u, 0, subidaDoPino + ((alturaDoPino - subidaDoPino) * u) / fivela.comprimento);
  // O pino atravessa a tira de cima onde as duas linhas se cruzam: é ali que o furo dele fica.
  const lado = (q: number) => {
    const d = subtrair(linha(q), pino(0));
    const reta = unitario(subtrair(pino(fivela.comprimento), pino(0)));
    return produtoEscalar(d, produtoVetorial(Y, reta));
  };
  let [a, b] = [qDe(barra - fivela.comprimento, 'cima'), qDe(barra, 'cima')];
  const sinal = Math.sign(lado(a));
  for (let i = 0; i < 40; i++) {
    const k = (a + b) / 2;
    if (Math.sign(lado(k)) === sinal) a = k;
    else b = k;
  }
  const noPino = (a + b) / 2;
  const furos = Array.from({ length: m.furos.quantos }, (_, i) => noPino + (i + 1 - m.furos.noPino) * m.furos.passo);
  const fimDaTira = furos[furos.length - 1] + m.furos.ateAPonta;

  const ferragem = (s: number, inclina: number, arame: number): EixoDaPeca => {
    const { t, n } = trilho(s);
    const g = grau(inclina);
    return { origem: naFaixa(s, 0, calombo(s, 'fora') - E / 2 - F - arame), fora: somar(escalar(n, Math.cos(g)), escalar(t, -Math.sin(g))) };
  };

  return {
    volta,
    linha,
    /** Da peça plana ao lugar: `x` é a altura na largura da tira e `y` corre ao contrário de `q`, para a frente olhar para fora. */
    superficie: ((x, y) => somar(linha(-y), [0, x, 0])) as Superficie,
    furos,
    fim: fimDaTira,
    /** Começo e fim da dobra em volta da barra. */
    /** Onde começa o forro: logo depois da dobra, que é da camada de fora. */
    inicioDoForro: qDe(barra + 6, 'fora'),
    dobra: [ate[marcas.barraDentro], ate[marcas.barraFora]] as const,
    qDe,
    naFivela,
    pino,
    passador: ferragem(passador.s, passador.inclina, passador.arame),
    argola: ferragem(argola.s, argola.inclina, argola.arame),
  };
}
