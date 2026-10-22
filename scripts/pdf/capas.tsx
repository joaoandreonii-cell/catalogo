import { Image, Link, Path, Svg, Text, View } from '@react-pdf/renderer';
import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { e, LARGURA_UTIL, mm } from './estilos';
import { FONTE_MONO } from './fontes';
import { srcDaFoto, srcDoArquivo, type RecursosPdf } from './fotos-pdf';
import { Folha, TituloDestacado } from './moldura';
import { desenharQr } from './qr';

/** Os 3 passos da contracapa (spec §11), como os do rodapé do site, com o QR code no lugar do primeiro. */
export const PASSOS_PDF = [
  'Acesse o catálogo online pelo QR code ou pelo link.',
  'Monte a grade de tamanhos e cores de cada produto.',
  'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
];

const linhaCentro = { flexDirection: 'row', alignItems: 'center' } as const;
/** As 3 fotos da capa, lado a lado na largura útil. */
const VAO_CAPA = mm(4);
const FOTO_CAPA = (LARGURA_UTIL - 2 * VAO_CAPA) / 3;

/** Capa (spec da 7c, §4.2): fundo marinho com grade, logo, edição, título com a última palavra em amarelo, até 3 fotos e o número de produtos. */
export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosPdf }) {
  return (
    <Folha escura>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(58) }} />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={e.metaClaro}>{doc.edicao}</Text>
          <Text style={e.metaClaro}>{doc.mesAno}</Text>
        </View>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={linhaCentro}>
          <View style={e.quadradinho} />
          <Text style={e.metaClaroGrande}>Catálogo de atacado</Text>
        </View>
        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 84, marginTop: mm(5) }} />
      </View>
      <View style={{ flexDirection: 'row', gap: VAO_CAPA }}>
        {doc.fotosCapa.map((foto, i) => (
          <View key={i} style={[e.quadroFoto, { width: FOTO_CAPA, height: FOTO_CAPA }]}>
            <Image src={srcDaFoto(recursos, foto)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </View>
        ))}
      </View>
      <View style={[e.rodape, e.rodapeClaro, { marginTop: mm(8) }]}>
        <Text style={e.metaClaroGrande}>{doc.subtitulo}</Text>
        <Text style={[e.metaClaroGrande, { color: C.amarelo }]}>{doc.rotuloProdutos}</Text>
      </View>
    </Folha>
  );
}

/** Abertura da linha (spec da 7c, §4.2): marinho como a capa, para separar bem uma linha da outra rolando no celular. */
export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf, { tipo: 'abertura' }>; doc: DocumentoPdf; recursos: RecursosPdf }) {
  const { secao } = pagina;
  return (
    <Folha escura rodape={{ texto: doc.rodape, numerada: true }}>
      <View style={[e.quadroFoto, { height: mm(130) }]}>
        {secao.foto ? <Image src={srcDaFoto(recursos, secao.foto)} style={e.foto} /> : null}
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={linhaCentro}>
          <View style={e.quadradinho} />
          <Text style={e.metaClaroGrande}>{secao.rotulo}</Text>
        </View>
        <TituloDestacado texto={secao.nome} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 72, marginTop: mm(4) }} />
        <Text style={{ fontSize: 16, lineHeight: 1.45, marginTop: mm(5), color: C.papel }}>{secao.abertura}</Text>
      </View>
    </Folha>
  );
}

function Contato({ rotulo, valor, href }: { rotulo: string; valor: string; href?: string }) {
  return (
    <View>
      <Text style={e.metaClaro}>{rotulo}</Text>
      {href ? (
        <Link src={href} style={{ fontSize: 16, color: C.papel, textDecoration: 'none' }}>
          {valor}
        </Link>
      ) : (
        <Text style={{ fontSize: 16, color: C.papel }}>{valor}</Text>
      )}
    </View>
  );
}

/** Contracapa: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram (se a loja tiver) e endereço, em letra de celular. */
export function Contracapa({ doc }: { doc: DocumentoPdf }) {
  const qr = desenharQr(doc.contato.url);
  return (
    <Folha escura>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={e.metaClaro}>{doc.loja}</Text>
        <Text style={e.metaClaro}>Como pedir</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 64 }} />
        <View style={{ marginTop: mm(9), gap: mm(4) }}>
          {PASSOS_PDF.map((passo, i) => (
            <View key={passo} style={{ flexDirection: 'row' }}>
              <Text style={{ fontFamily: FONTE_MONO, fontWeight: 600, fontSize: 15, color: C.amarelo, width: mm(11) }}>{String(i + 1).padStart(2, '0')}</Text>
              <Text style={{ flex: 1, fontSize: 16, lineHeight: 1.35, color: C.papel }}>{passo}</Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: mm(12) }}>
          <Link src={doc.contato.url} style={{ backgroundColor: C.branco, padding: mm(5) }}>
            <Svg width={mm(38)} height={mm(38)} viewBox={`0 0 ${qr.tamanho} ${qr.tamanho}`}>
              <Path d={qr.caminho} fill={C.marinho} />
            </Svg>
          </Link>
          <View style={{ marginLeft: mm(7), gap: mm(3.5), flex: 1 }}>
            <Contato rotulo="Catálogo online" valor={doc.contato.urlVisivel} href={doc.contato.url} />
            <Contato rotulo="WhatsApp" valor={doc.contato.whatsapp} href={doc.contato.linkWhatsapp} />
            {doc.contato.instagram ? <Contato rotulo="Instagram" valor={doc.contato.instagram} /> : null}
            <Contato rotulo="Endereço" valor={doc.contato.endereco} />
          </View>
        </View>
      </View>
      <View style={[e.rodape, e.rodapeClaro]}>
        <Text style={e.metaClaro}>{doc.marca}</Text>
        <Text style={e.metaClaro}>{doc.edicao}</Text>
      </View>
    </Folha>
  );
}
