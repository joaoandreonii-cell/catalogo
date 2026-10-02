import { Page, Path, Svg, Text, View, type Styles } from '@react-pdf/renderer';
import type { ReactNode } from 'react';
import { GRADE_TECNICA } from '../../src/lib/pdf/tokens';
import { e, PAGINA, PASSO_GRADE } from './estilos';

type Estilo = Styles[string];

function caminhoDaGrade(): string {
  const partes: string[] = [];
  for (let x = PASSO_GRADE; x < PAGINA.largura; x += PASSO_GRADE) partes.push(`M${x.toFixed(2)} 0V${PAGINA.altura.toFixed(2)}`);
  for (let y = PASSO_GRADE; y < PAGINA.altura; y += PASSO_GRADE) partes.push(`M0 ${y.toFixed(2)}H${PAGINA.largura.toFixed(2)}`);
  return partes.join('');
}

const CAMINHO_GRADE = caminhoDaGrade();

/** Grade de desenho técnico no fundo da página inteira (spec §7.3). */
export function GradeTecnica({ escura = false }: { escura?: boolean }) {
  const { cor, opacidade } = escura ? GRADE_TECNICA.escura : GRADE_TECNICA.clara;
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={PAGINA.largura} height={PAGINA.altura}>
      <Path d={CAMINHO_GRADE} stroke={cor} strokeOpacity={opacidade} strokeWidth={0.6} />
    </Svg>
  );
}

/**
 * Uma página A4 (spec §11) com a grade técnica no fundo e o conteúdo dentro das margens de 14 mm.
 * A página fica sem padding de propósito: com padding, a grade (do tamanho do A4) não cabe na área útil
 * e o react-pdf a joga numa página só dela.
 */
export function Folha({ escura = false, children }: { escura?: boolean; children: ReactNode }) {
  return (
    <Page size="A4" style={escura ? e.paginaEscura : e.pagina}>
      <GradeTecnica escura={escura} />
      <View style={e.miolo}>{children}</View>
    </Page>
  );
}

/** Spec §11: "LINHA <X>" e a categoria. */
export function CabecalhoPagina({ esquerda, direita }: { esquerda: string; direita: string }) {
  return (
    <View style={e.cabecalho}>
      <Text style={e.meta}>{esquerda}</Text>
      <Text style={e.meta}>{direita}</Text>
    </View>
  );
}

/** Spec §11: "Real Acessórios · Edição <edicao> · atualizado em <data>" e o número da página. */
export function RodapePagina({ texto, numero }: { texto: string; numero: number }) {
  return (
    <View style={e.rodape}>
      <Text style={e.meta}>{texto}</Text>
      <Text style={e.meta}>{String(numero).padStart(2, '0')}</Text>
    </View>
  );
}

/** Etiqueta de referência: caixa marinho com texto mono branco (spec §7.3). */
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
