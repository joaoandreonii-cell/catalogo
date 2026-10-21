import { Image, Link, Path, Svg, Text, View } from '@react-pdf/renderer';
import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { e, mm } from './estilos';
import { FONTE_MONO } from './fontes';
import { srcDaFoto, srcDoArquivo, type RecursosPdf } from './fotos-pdf';
import { Folha, RodapePagina, TituloDestacado } from './moldura';
import { desenharQr } from './qr';

/** Os 3 passos da contracapa (spec §11), como os do rodapé do site, com o QR code no lugar do primeiro. */
export const PASSOS_PDF = [
  'Acesse o catálogo online pelo QR code ou pelo link.',
  'Monte a grade de tamanhos e cores de cada produto.',
  'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
];

const BORDA_CLARA = 'rgba(244, 241, 234, 0.4)';
const linhaCentro = { flexDirection: 'row', alignItems: 'center' } as const;

/** Spec §11: fundo marinho com grade, logo, edição, título, subtítulo do arquivo, até 3 fotos e o número de produtos. */
export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosPdf }) {
  return (
    <Folha escura>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(30) }} />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={e.metaClaro}>{doc.edicao}</Text>
          <Text style={e.metaClaro}>{doc.mesAno}</Text>
        </View>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={linhaCentro}>
          <View style={e.quadradinho} />
          <Text style={e.metaClaro}>Catálogo de atacado</Text>
        </View>
        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.carameloLuz} estilo={{ fontSize: 76, marginTop: mm(5) }} />
      </View>
      <View style={{ flexDirection: 'row', gap: mm(4) }}>
        {doc.fotosCapa.map((foto, i) => (
          <View key={i} style={[e.quadroFoto, { width: mm(58), height: mm(58) }]}>
            <Image src={srcDaFoto(recursos, foto)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </View>
        ))}
      </View>
      <View style={[e.rodape, { borderTopColor: BORDA_CLARA, marginTop: mm(8) }]}>
        <Text style={e.metaClaro}>{doc.subtitulo}</Text>
        <Text style={e.metaClaro}>{doc.rotuloProdutos}</Text>
      </View>
    </Folha>
  );
}

/** Spec §11: foto de abertura, "SEÇÃO 0N — N PRODUTOS", nome da linha e texto de abertura. */
export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf, { tipo: 'abertura' }>; doc: DocumentoPdf; recursos: RecursosPdf }) {
  const { secao } = pagina;
  return (
    <Folha>
      <View style={[e.quadroFoto, { height: mm(140) }]}>
        {secao.foto ? <Image src={srcDaFoto(recursos, secao.foto)} style={e.foto} /> : null}
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={linhaCentro}>
          <View style={e.quadradinho} />
          <Text style={e.meta}>{secao.rotulo}</Text>
        </View>
        <TituloDestacado texto={secao.nome} cor={C.marinho} corDestaque={C.caramelo} estilo={{ fontSize: 64, marginTop: mm(4) }} />
        <Text style={{ fontSize: 10.5, lineHeight: 1.45, marginTop: mm(5), maxWidth: mm(130) }}>{secao.abertura}</Text>
      </View>
      <RodapePagina texto={doc.rodape} numero={pagina.numero} />
    </Folha>
  );
}

function Contato({ rotulo, valor, href }: { rotulo: string; valor: string; href?: string }) {
  return (
    <View>
      <Text style={[e.metaClaro, { fontSize: 6.5 }]}>{rotulo}</Text>
      {href ? (
        <Link src={href} style={{ fontSize: 10, color: C.papel, textDecoration: 'none' }}>
          {valor}
        </Link>
      ) : (
        <Text style={{ fontSize: 10, color: C.papel }}>{valor}</Text>
      )}
    </View>
  );
}

/** Spec §11: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram (se a loja tiver) e endereço. */
export function Contracapa({ doc }: { doc: DocumentoPdf }) {
  const qr = desenharQr(doc.contato.url);
  return (
    <Folha escura>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={e.metaClaro}>{doc.loja}</Text>
        <Text style={e.metaClaro}>Como pedir</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.carameloLuz} estilo={{ fontSize: 60 }} />
        <View style={{ marginTop: mm(9), gap: mm(3) }}>
          {PASSOS_PDF.map((passo, i) => (
            <View key={passo} style={{ flexDirection: 'row' }}>
              <Text style={{ fontFamily: FONTE_MONO, fontSize: 9, color: C.carameloLuz, width: mm(8) }}>{String(i + 1).padStart(2, '0')}</Text>
              <Text style={{ flex: 1, fontSize: 10.5, color: C.papel }}>{passo}</Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: mm(12) }}>
          <Link src={doc.contato.url} style={{ backgroundColor: C.branco, padding: mm(5) }}>
            <Svg width={mm(34)} height={mm(34)} viewBox={`0 0 ${qr.tamanho} ${qr.tamanho}`}>
              <Path d={qr.caminho} fill={C.marinho} />
            </Svg>
          </Link>
          <View style={{ marginLeft: mm(7), gap: mm(3), flex: 1 }}>
            <Contato rotulo="Catálogo online" valor={doc.contato.urlVisivel} href={doc.contato.url} />
            <Contato rotulo="WhatsApp" valor={doc.contato.whatsapp} href={doc.contato.linkWhatsapp} />
            {doc.contato.instagram ? <Contato rotulo="Instagram" valor={doc.contato.instagram} /> : null}
            <Contato rotulo="Endereço" valor={doc.contato.endereco} />
          </View>
        </View>
      </View>
      <View style={[e.rodape, { borderTopColor: BORDA_CLARA }]}>
        <Text style={e.metaClaro}>{doc.marca}</Text>
        <Text style={e.metaClaro}>{doc.edicao}</Text>
      </View>
    </Folha>
  );
}
