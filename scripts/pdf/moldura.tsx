import { Page, Path, Svg, Text, View, type Styles } from '@react-pdf/renderer';
import type { ReactNode } from 'react';
import { GRADE_TECNICA } from '../../src/lib/pdf/tokens';
import { e, FAIXA, PAGINA, PASSO_GRADE, RODAPE } from './estilos';

type Estilo = Styles[string];

function caminhoDaGrade(): string {
  const partes: string[] = [];
  for (let x = PASSO_GRADE; x < PAGINA.largura; x += PASSO_GRADE) partes.push(`M${x.toFixed(2)} 0V${PAGINA.altura.toFixed(2)}`);
  for (let y = PASSO_GRADE; y < PAGINA.altura; y += PASSO_GRADE) partes.push(`M0 ${y.toFixed(2)}H${PAGINA.largura.toFixed(2)}`);
  return partes.join('');
}

const CAMINHO_GRADE = caminhoDaGrade();

/** Grade de desenho técnico no fundo da página inteira (spec §7.3), repetida na página em que um produto continua. */
export function GradeTecnica({ escura = false }: { escura?: boolean }) {
  const { cor, opacidade } = escura ? GRADE_TECNICA.escura : GRADE_TECNICA.clara;
  return (
    <Svg fixed style={{ position: 'absolute', top: 0, left: 0 }} width={PAGINA.largura} height={PAGINA.altura}>
      <Path d={CAMINHO_GRADE} stroke={cor} strokeOpacity={opacidade} strokeWidth={0.6} />
    </Svg>
  );
}

/** O número de verdade da página: se um produto continuar na página seguinte, os das páginas depois dele não se perdem. */
const numeroDaPagina = ({ pageNumber }: { pageNumber: number }) => String(pageNumber).padStart(2, '0');

/** A faixa azul do alto da página de produto, de ponta a ponta: no celular, marca onde cada produto começa. */
function Faixa({ texto }: { texto: string }) {
  return (
    <View fixed style={e.faixa}>
      <Text style={e.faixaTexto}>{texto}</Text>
      <Text style={e.faixaNumero} render={numeroDaPagina} />
    </View>
  );
}

/** "<loja> · Edição <edicao> · atualizado em <data>" e, nas páginas sem a faixa, o número da página. */
function RodapePagina({ texto, numerada, escura }: { texto: string; numerada: boolean; escura: boolean }) {
  const estilo = escura ? e.metaClaro : e.meta;
  return (
    <View fixed style={[e.rodape, e.rodapeFixo, ...(escura ? [e.rodapeClaro] : [])]}>
      <Text style={estilo}>{texto}</Text>
      {numerada ? <Text style={estilo} render={numeroDaPagina} /> : null}
    </View>
  );
}

type PropsFolha = { escura?: boolean; faixa?: string; rodape?: { texto: string; numerada: boolean }; children: ReactNode };

/**
 * Uma página A4 com a grade técnica no fundo. A margem fica no padding da página, que também reserva o lugar
 * da faixa e do rodapé: o que não couber continua na página seguinte, com a grade, a faixa e o rodapé repetidos
 * (`fixed`) e o número certo (spec da 7c, §4.2).
 */
export function Folha({ escura = false, faixa, rodape, children }: PropsFolha) {
  const { margem } = PAGINA;
  const espaco = { paddingTop: faixa ? FAIXA + margem : margem, paddingBottom: rodape ? RODAPE + margem : margem, paddingHorizontal: margem };
  return (
    <Page size="A4" style={[escura ? e.paginaEscura : e.pagina, espaco]}>
      <GradeTecnica escura={escura} />
      {faixa ? <Faixa texto={faixa} /> : null}
      <View style={{ flex: 1 }}>{children}</View>
      {rodape ? <RodapePagina texto={rodape.texto} numerada={rodape.numerada} escura={escura} /> : null}
    </Page>
  );
}

/** Etiqueta de referência: o amarelo do logo com a letra azul (spec da 7c, §4.1). */
export function Etiqueta({ texto }: { texto: string }) {
  return (
    <View style={e.etiqueta}>
      <Text style={e.etiquetaTexto}>{texto}</Text>
    </View>
  );
}

/** Título em caixa alta com a última palavra noutra cor, como a abertura do site. */
export function TituloDestacado({ texto, cor, corDestaque, estilo }: { texto: string; cor: string; corDestaque: string; estilo: Estilo }) {
  const palavras = texto.trim().split(/\s+/);
  const ultima = palavras.pop() ?? '';
  return (
    <Text style={[e.tituloGrande, estilo, { color: cor }]}>
      {palavras.length > 0 ? `${palavras.join(' ')} ` : ''}
      <Text style={{ color: corDestaque }}>{ultima}</Text>
    </Text>
  );
}
