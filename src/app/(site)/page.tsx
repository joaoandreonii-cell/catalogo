import type { Metadata } from 'next';
import { Abertura } from '@/componentes/inicio/Abertura';
import { Destaque } from '@/componentes/inicio/Destaque';
import { SecaoLinha } from '@/componentes/vitrine/SecaoLinha';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis, obterProduto, produtosDaLinha } from '@/lib/conteudo/consultas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { dimensoesDe } from '@/lib/imagens/dimensoes';
import { lerPdfsPublicados } from '@/lib/pdf/publicados';
import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export async function generateMetadata(): Promise<Metadata> {
  const conteudo = obterConteudo();
  const textos = textosDoSite(conteudo.config);
  const capa = obterProduto(conteudo, conteudo.config.catalogo.destaqueInicio)?.fotos[0];
  return metadadosDaPagina(
    {
      descricao: textos.descricaoPadrao,
      caminho: '/',
      imagem: capa ? imagemOg(capa, dimensoesDe(capa.arquivo)) : null,
    },
    textos,
  );
}

export default function Inicio() {
  const conteudo = obterConteudo();
  const linhas = linhasVisiveis(conteudo).filter((l) => !l.emBreve);
  const totalProdutos = linhas.reduce((total, l) => total + l.quantidade, 0);
  const destaque = obterProduto(conteudo, conteudo.config.catalogo.destaqueInicio);
  if (!destaque) throw new Error('Produto em destaque não encontrado (config.catalogo.destaqueInicio).');
  const primeiraLinha = linhas[0]?.linha.id;

  return (
    <>
      <Abertura
        config={conteudo.config}
        totalLinhas={linhas.length}
        totalProdutos={totalProdutos}
        hrefPedido={primeiraLinha ? `/linha/${primeiraLinha}` : '/'}
        pdfs={lerPdfsPublicados()}
        destaque={
          <Destaque
            produto={destaque}
            dimensoes={dimensoesDe(destaque.fotos[0].arquivo)}
            rotuloRef={faixaReferencias(destaque)}
          />
        }
      />
      {linhas.map((linhaVisivel) => (
        <SecaoLinha
          key={linhaVisivel.linha.id}
          linhaVisivel={linhaVisivel}
          produtos={produtosDaLinha(conteudo, linhaVisivel.linha.id).slice(0, 4)}
          categorias={conteudo.categorias}
          cores={conteudo.cores}
        />
      ))}
    </>
  );
}
