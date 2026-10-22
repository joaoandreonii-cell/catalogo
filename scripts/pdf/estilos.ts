import { StyleSheet } from '@react-pdf/renderer';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { FONTE_MONO, FONTE_TEXTO, FONTE_TITULO } from './fontes';

/** Milímetros em pontos (a unidade do PDF). */
export const mm = (n: number) => (n * 72) / 25.4;

/**
 * A4 retrato, pensado para a tela do celular (spec da 7c, §4.2): no WhatsApp a página ocupa a largura da tela
 * e 595 pt viram uns 375 px (0,63 px por ponto). 16 pt na página são 10 px no celular.
 */
export const PAGINA = { largura: mm(210), altura: mm(297), margem: mm(12) };
/** A grade de desenho técnico do site tem 32 px; no papel, 8 mm. */
export const PASSO_GRADE = mm(8);
/** A faixa azul do alto da página de produto e o lugar do rodapé, reservados no padding da página. */
export const FAIXA = mm(14);
export const RODAPE = mm(10);
export const LARGURA_UTIL = PAGINA.largura - 2 * PAGINA.margem;
export const VAO = mm(6);
/** Foto do produto, quadrada: pouco mais da metade da largura útil; maior sem nada embaixo, menor com a tabela longa. */
export const FOTO = { normal: mm(100), semTabela: mm(118), comTabelaLonga: mm(90) };

/** Tamanhos de letra, em pontos, com o equivalente no celular (×0,63) no comentário. */
export const T = {
  nome: 30, // 19 px
  nomeLongo: 25, // 16 px
  resumo: 16, // 10 px
  dado: 15, // 9,5 px: ficha, tabela, cores e a REF
  rotulo: 11, // 7 px: rótulos em caixa alta
  faixa: 12, // 7,5 px
  rodape: 10, // 6,3 px
} as const;

export const e = StyleSheet.create({
  pagina: { backgroundColor: C.concreto, fontFamily: FONTE_TEXTO, color: C.tinta },
  paginaEscura: { backgroundColor: C.marinho, fontFamily: FONTE_TEXTO, color: C.papel },

  faixa: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: FAIXA,
    backgroundColor: C.marinho,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAGINA.margem,
  },
  faixaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.faixa, textTransform: 'uppercase', letterSpacing: 0.5, color: C.amarelo },
  faixaNumero: { fontFamily: FONTE_MONO, fontSize: T.faixa, color: C.papel },

  rodape: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.marinho, paddingTop: mm(2), marginTop: mm(3) },
  rodapeFixo: { position: 'absolute', bottom: PAGINA.margem, left: PAGINA.margem, right: PAGINA.margem, marginTop: 0 },
  rodapeClaro: { borderTopColor: 'rgba(244, 241, 234, 0.4)' },
  meta: { fontFamily: FONTE_MONO, fontSize: T.rodape, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
  metaClaro: { fontFamily: FONTE_MONO, fontSize: T.rodape + 1, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.8)' },
  metaClaroGrande: { fontFamily: FONTE_MONO, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.8)' },
  quadradinho: { width: mm(3), height: mm(3), backgroundColor: C.amarelo, marginRight: mm(2.5) },

  etiqueta: { alignSelf: 'flex-start', backgroundColor: C.amarelo, paddingVertical: mm(1.2), paddingHorizontal: mm(2.5) },
  etiquetaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado, color: C.marinho, letterSpacing: 0.3 },
  nome: { fontFamily: FONTE_TITULO, fontWeight: 800, lineHeight: 0.95, textTransform: 'uppercase', color: C.marinho, marginTop: mm(3) },
  resumo: { fontSize: T.resumo, lineHeight: 1.35, marginTop: mm(2.5) },

  quadroFoto: { backgroundColor: C.fundoFoto },
  foto: { width: '100%', height: '100%', objectFit: 'contain' },

  secao: { borderTopWidth: 2, borderTopColor: C.marinho, paddingTop: mm(1.5) },
  rotulo: { fontFamily: FONTE_MONO, fontSize: T.rotulo, textTransform: 'uppercase', letterSpacing: 0.4, color: C.cinza },
  tituloSecao: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.rotulo + 1, textTransform: 'uppercase', letterSpacing: 0.6, color: C.marinho, marginBottom: mm(1.5) },

  fichaItem: { borderBottomWidth: 0.75, borderBottomColor: C.borda, paddingVertical: mm(0.9) },
  fichaValor: { fontSize: T.dado + 1, lineHeight: 1.2, marginTop: mm(0.3) },

  tabelaLinha: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: C.borda, paddingVertical: mm(0.85) },
  tabelaCelula: { fontFamily: FONTE_MONO, fontSize: T.dado },
  tabelaRef: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado, color: C.marinho },
  colValor: { flex: 1 },
  colRef: { flex: 0.85 },
  colMedida: { flex: 1.45 },

  amostraLinha: { flexDirection: 'row', alignItems: 'center', width: '50%', marginBottom: mm(1.1) },
  amostra: { width: mm(5.5), height: mm(5.5), borderWidth: 0.75, borderColor: C.borda, marginRight: mm(2) },
  amostraNome: { fontSize: T.dado - 1 },
  valorChip: { borderWidth: 1, borderColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(2), marginRight: mm(2), marginBottom: mm(2) },

  // flexGrow: a linha das fotos estica as três até a mais alta, e a legenda ocupa o que sobra (o nome em 1 ou 2 linhas).
  legenda: { flexGrow: 1, backgroundColor: C.marinho, paddingVertical: mm(1.6), paddingHorizontal: mm(2.2) },
  legendaNome: { fontSize: T.dado - 1, fontWeight: 600, lineHeight: 1.2, color: C.papel },
  legendaRef: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado - 1, color: C.amarelo, marginTop: mm(0.6) },

  nota: { fontFamily: FONTE_MONO, fontSize: T.rotulo, color: C.cinza, marginTop: mm(1.5) },

  // O botão de pedido fica no pé do conteúdo, logo acima do rodapé.
  pedido: { marginTop: 'auto', paddingTop: mm(5), textDecoration: 'none' },
  pedidoBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.amarelo,
    borderWidth: 1.5,
    borderColor: C.marinho,
    paddingVertical: mm(2.2),
    paddingHorizontal: mm(4),
  },
  pedidoTexto: { fontFamily: FONTE_TEXTO, fontWeight: 600, fontSize: T.dado, color: C.marinho },
  pedidoSeta: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado + 2, color: C.marinho },

  tituloGrande: { fontFamily: FONTE_TITULO, fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.86 },
});
