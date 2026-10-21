import { Image, Text, View } from '@react-pdf/renderer';
import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
import type { EixoPdf, GradePdf, ProdutoPdf, TabelaMedidasPdf } from '../../src/lib/pdf/produto';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { plural } from '../../src/lib/texto/plural';
import { e, FOTO_INTEIRA, FOTO_MEIA, mm } from './estilos';
import { srcDaFoto, type RecursosPdf } from './fotos-pdf';
import { CabecalhoPagina, Etiqueta, Folha, RodapePagina } from './moldura';

function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
  return (
    <View style={[e.quadroFoto, { width: tamanho, height: tamanho }]}>
      <Image src={src} style={e.foto} />
    </View>
  );
}

function Ficha({ itens }: { itens: ProdutoPdf['ficha'] }) {
  if (itens.length === 0) return null;
  return (
    <View style={e.ficha}>
      {itens.map((item, i) => (
        <View key={i} style={e.fichaLinha}>
          <Text style={e.fichaRotulo}>{item.rotulo}</Text>
          <Text style={e.fichaValor}>{item.valor}</Text>
        </View>
      ))}
    </View>
  );
}

/** Eixo sem tabela: amostras de cor com os nomes (tipo cor) ou a lista de valores (tipo texto). As cores terminam com "ou sortidas". */
function Eixo({ eixo }: { eixo: EixoPdf }) {
  const nomes = [...eixo.valores.map((v) => v.rotulo), ...(eixo.sortidas ? ['ou sortidas'] : [])].join(' · ');
  return (
    <View style={{ marginBottom: mm(1.5) }}>
      <Text style={e.eixoNome}>{eixo.nome}</Text>
      {eixo.tipo === 'cor' ? (
        <>
          <View style={e.amostras}>
            {eixo.valores.map((v, i) => (
              <View key={i} style={[e.amostra, { backgroundColor: v.hex ?? C.fundoFoto }]} />
            ))}
          </View>
          <Text style={e.nomesCores}>{nomes}</Text>
        </>
      ) : (
        <Text style={e.eixoValores}>{nomes}</Text>
      )}
    </View>
  );
}

/** Spec §11: colunas Valor · Ref. · Medida, em blocos lado a lado (a mesma ordem da página de produto). */
function TabelaMedidas({ tabela }: { tabela: TabelaMedidasPdf }) {
  return (
    <View>
      <View style={e.blocos}>
        {tabela.blocos.map((linhas, i) => (
          <View key={i} style={e.bloco}>
            <View style={e.tabelaLinha}>
              <Text style={[e.tabelaCabeca, e.colValor]}>{tabela.nomeEixo}</Text>
              {tabela.temRef ? <Text style={[e.tabelaCabeca, e.colRef]}>Ref.</Text> : null}
              {tabela.temMedida ? <Text style={[e.tabelaCabeca, e.colMedida]}>Medida</Text> : null}
            </View>
            {linhas.map((linha) => (
              <View key={linha.id} style={e.tabelaLinha}>
                <Text style={[e.tabelaCelula, e.colValor]}>{linha.rotulo}</Text>
                {tabela.temRef ? <Text style={[e.tabelaCelula, e.colRef]}>{linha.ref ?? '—'}</Text> : null}
                {tabela.temMedida ? <Text style={[e.tabelaCelula, e.colMedida]}>{linha.medida ?? '—'}</Text> : null}
              </View>
            ))}
          </View>
        ))}
        {tabela.blocos.length === 1 ? <View style={{ flex: 1 }} /> : null}
      </View>
      {tabela.restantes > 0 ? (
        <Text style={e.nota}>
          + {tabela.restantes} {plural(tabela.restantes, 'valor', 'valores')} no catálogo online
        </Text>
      ) : null}
    </View>
  );
}

function Grade({ grade }: { grade: GradePdf }) {
  const { medidas, valores, secundario, indisponiveis } = grade;
  if (!medidas && !valores && !secundario) return null;
  return (
    <View style={e.grade}>
      {valores ? <Eixo eixo={valores} /> : null}
      {secundario ? <Eixo eixo={secundario} /> : null}
      {medidas ? <TabelaMedidas tabela={medidas} /> : null}
      {indisponiveis ? <Text style={e.nota}>{indisponiveis}</Text> : null}
    </View>
  );
}

function Textos({ produto, grande = false }: { produto: ProdutoPdf; grande?: boolean }) {
  return (
    <>
      {produto.rotuloRef ? <Etiqueta texto={produto.rotuloRef} /> : null}
      <Text style={[e.nome, grande ? { fontSize: 24 } : {}]}>{produto.nome}</Text>
      <Text style={[e.resumo, grande ? { fontSize: 9 } : {}]}>{produto.resumo}</Text>
      <Ficha itens={produto.ficha} />
      <Grade grade={produto.grade} />
    </>
  );
}

function MeiaPagina({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <QuadroFoto src={srcDaFoto(recursos, produto.fotos[0])} tamanho={FOTO_MEIA} />
      <View style={{ flex: 1, paddingLeft: mm(6) }}>
        <Textos produto={produto} />
      </View>
    </View>
  );
}

/** Decisão 3: fotos empilhadas à esquerda; a coluna da direita usa a altura toda para a ficha e a tabela. */
function PaginaInteira({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: FOTO_INTEIRA, gap: mm(6) }}>
        {produto.fotos.map((foto, i) => (
          <QuadroFoto key={i} src={srcDaFoto(recursos, foto)} tamanho={FOTO_INTEIRA} />
        ))}
      </View>
      <View style={{ flex: 1, paddingLeft: mm(7) }}>
        <Textos produto={produto} grande />
      </View>
    </View>
  );
}

type Props = { pagina: Extract<PaginaPdf, { tipo: 'produtos' }>; doc: DocumentoPdf; recursos: RecursosPdf };

/** Uma página de produtos: duas metades (spec §11) ou um produto em página inteira. */
export function PaginaProdutos({ pagina, doc, recursos }: Props) {
  const { conteudo } = pagina;
  return (
    <Folha>
      <CabecalhoPagina esquerda={pagina.linha} direita={pagina.categoria} />
      <View style={{ flex: 1 }}>
        {conteudo.tipo === 'inteira' ? (
          <PaginaInteira produto={conteudo.produto} recursos={recursos} />
        ) : (
          <>
            <MeiaPagina produto={conteudo.cima} recursos={recursos} />
            {conteudo.baixo ? (
              <>
                <View style={{ borderTopWidth: 2, borderTopColor: C.marinho, marginVertical: mm(4) }} />
                <MeiaPagina produto={conteudo.baixo} recursos={recursos} />
              </>
            ) : (
              <View style={{ flex: 1 }} />
            )}
          </>
        )}
      </View>
      <RodapePagina texto={doc.rodape} numero={pagina.numero} />
    </Folha>
  );
}
