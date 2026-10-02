import { StyleSheet } from '@react-pdf/renderer';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { FONTE_MONO, FONTE_TEXTO, FONTE_TITULO } from './fontes';

/** Milímetros em pontos (a unidade do PDF). */
export const mm = (n: number) => (n * 72) / 25.4;

/** A4 retrato com margens de 14 mm (spec §11). */
export const PAGINA = { largura: mm(210), altura: mm(297), margem: mm(14) };
/** A grade de desenho técnico do site tem 32 px; no papel, 8 mm. */
export const PASSO_GRADE = mm(8);
/** Foto de capa do produto em meia página (spec §11: ~70 mm, quadrada) e as da página inteira. */
export const FOTO_MEIA = mm(70);
export const FOTO_INTEIRA = mm(88);

export const e = StyleSheet.create({
  // A página não tem padding: a grade técnica cobre o A4 inteiro e a margem fica no miolo.
  pagina: { backgroundColor: C.concreto, fontFamily: FONTE_TEXTO, color: C.tinta },
  paginaEscura: { backgroundColor: C.marinho, fontFamily: FONTE_TEXTO, color: C.papel },
  miolo: { flex: 1, padding: PAGINA.margem },

  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: mm(4) },
  rodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 0.75,
    borderTopColor: C.marinho,
    paddingTop: mm(2),
    marginTop: mm(3),
  },
  meta: { fontFamily: FONTE_MONO, fontSize: 7, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
  metaClaro: { fontFamily: FONTE_MONO, fontSize: 7.5, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.75)' },
  quadradinho: { width: mm(2.4), height: mm(2.4), backgroundColor: C.caramelo, marginRight: mm(2) },

  etiqueta: { alignSelf: 'flex-start', backgroundColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(1.8) },
  etiquetaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: 7, color: C.branco, letterSpacing: 0.4 },
  nome: { fontFamily: FONTE_TITULO, fontWeight: 800, fontSize: 16, lineHeight: 0.95, textTransform: 'uppercase', color: C.marinho, marginTop: mm(2) },
  resumo: { fontSize: 7.5, lineHeight: 1.35, marginTop: mm(1.5) },

  quadroFoto: { backgroundColor: C.fundoFoto },
  foto: { width: '100%', height: '100%', objectFit: 'contain' },

  ficha: { marginTop: mm(2.5), borderTopWidth: 1.5, borderTopColor: C.marinho },
  fichaLinha: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.borda, paddingVertical: mm(0.7) },
  fichaRotulo: { width: mm(28), fontFamily: FONTE_MONO, fontSize: 6.5, textTransform: 'uppercase', color: C.cinza },
  fichaValor: { flex: 1, fontFamily: FONTE_MONO, fontSize: 6.5 },

  grade: { marginTop: mm(2.5) },
  eixoNome: { fontFamily: FONTE_MONO, fontSize: 6.5, textTransform: 'uppercase', color: C.cinza, marginBottom: mm(1) },
  eixoValores: { fontFamily: FONTE_MONO, fontSize: 6.5 },
  amostras: { flexDirection: 'row', flexWrap: 'wrap', gap: mm(1) },
  amostra: { width: mm(3.4), height: mm(3.4), borderWidth: 0.5, borderColor: C.borda },
  nomesCores: { fontFamily: FONTE_MONO, fontSize: 6, color: C.cinza, marginTop: mm(1) },
  blocos: { flexDirection: 'row', gap: mm(4), marginTop: mm(2) },
  bloco: { flex: 1, borderTopWidth: 1.5, borderTopColor: C.marinho },
  tabelaLinha: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.borda, paddingVertical: mm(0.6) },
  tabelaCabeca: { fontFamily: FONTE_MONO, fontSize: 6, textTransform: 'uppercase', color: C.cinza },
  tabelaCelula: { fontFamily: FONTE_MONO, fontSize: 6.5 },
  colValor: { flex: 1.1 },
  colRef: { flex: 0.9 },
  colMedida: { flex: 1.6 },
  nota: { fontFamily: FONTE_MONO, fontSize: 6, color: C.cinza, marginTop: mm(1.5) },

  tituloGrande: { fontFamily: FONTE_TITULO, fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.86 },
});
