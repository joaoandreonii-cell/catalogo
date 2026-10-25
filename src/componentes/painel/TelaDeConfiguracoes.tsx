'use client';

import { useEffect, useState } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import { candidatosAoDestaque, editarGlobal, errosDaConfig } from '@/lib/painel/globais';
import { AVISO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

type CampoDeTexto = {
  caminho: string;
  rotulo: string;
  dica?: string;
  inputMode?: 'numeric' | 'email' | 'url' | 'tel';
};

const CAMPOS_DA_LOJA: CampoDeTexto[] = [
  { caminho: 'loja.nome', rotulo: 'Nome da loja' },
  { caminho: 'loja.telefone', rotulo: 'Telefone (como aparece no site)', inputMode: 'tel' },
  { caminho: 'loja.whatsapp', rotulo: 'WhatsApp', dica: 'Só dígitos: 55 + DDD + número, por exemplo 554935552636. É para este número que o pedido do lojista vai.', inputMode: 'numeric' },
  { caminho: 'loja.email', rotulo: 'E-mail', inputMode: 'email' },
  { caminho: 'loja.endereco', rotulo: 'Endereço' },
  { caminho: 'loja.instagram', rotulo: 'Link do Instagram', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
  { caminho: 'loja.facebook', rotulo: 'Link do Facebook', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
  { caminho: 'loja.slogan', rotulo: 'Slogan (opcional)', dica: 'Aparece no rodapé do site e na contracapa do PDF. Vazio, não aparece.' },
  { caminho: 'loja.razaoSocial', rotulo: 'Razão social', dica: 'Aparece na Política de Privacidade do site, como a empresa que cuida dos dados dos clientes.' },
  { caminho: 'loja.cnpj', rotulo: 'CNPJ da loja', dica: 'Também aparece na Política de Privacidade.' },
];

const CAMPOS_DO_CATALOGO: CampoDeTexto[] = [
  { caminho: 'catalogo.edicao', rotulo: 'Edição do catálogo', dica: 'Aparece na capa do PDF e no site, por exemplo 2026.' },
  { caminho: 'catalogo.titulo', rotulo: 'Título da página inicial' },
  { caminho: 'catalogo.subtitulo', rotulo: 'Subtítulo da página inicial' },
];

function valorDe(config: Config, caminho: string): string {
  const [grupo, chave] = caminho.split('.') as ['loja' | 'catalogo', string];
  return String((config[grupo] as Record<string, unknown>)[chave]);
}

function comValor(config: Config, caminho: string, valor: string | number): Config {
  const [grupo, chave] = caminho.split('.') as ['loja' | 'catalogo', string];
  return { ...config, [grupo]: { ...config[grupo], [chave]: valor } };
}

function Erro({ id, texto }: { id: string; texto: string | undefined }) {
  return texto ? (
    <p id={id} className="mt-1 text-sm text-erro">
      {texto}
    </p>
  ) : null;
}

/** O ano de fundação: vale quando a pessoa sai do campo, porque "19" ainda não é um ano. */
function CampoDoAno({ valor, erro, aoConfirmar }: { valor: number; erro: string | undefined; aoConfirmar: (ano: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const soNumeros = /^\d{1,4}$/.test(texto.trim());
  const mensagem = soNumeros ? erro : 'Use só números, por exemplo 1988.';

  function confirmar() {
    if (soNumeros && Number(texto) !== valor) aoConfirmar(Number(texto));
  }

  return (
    <div>
      <label htmlFor="config-loja-fundacao" className={ROTULO}>
        Ano de fundação
      </label>
      <input
        id="config-loja-fundacao"
        inputMode="numeric"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => e.key === 'Enter' && confirmar()}
        aria-invalid={mensagem ? true : undefined}
        aria-describedby={mensagem ? 'config-loja-fundacao-erro' : undefined}
        className={`${CAMPO} font-mono`}
      />
      <Erro id="config-loja-fundacao-erro" texto={mensagem} />
    </div>
  );
}

/** A tela "Configurações" (spec §9.2): os dados da loja e os textos da página inicial. */
export function TelaDeConfiguracoes() {
  const { conteudo } = usePainel();
  const central = useCentral();
  if (!conteudo || !central) return null;

  const { config } = conteudo;
  const erros = errosDaConfig(config);
  const candidatos = candidatosAoDestaque(conteudo);
  const destaque = config.catalogo.destaqueInicio;
  const destaqueValido = candidatos.some((p) => p.id === destaque);
  const mudar = (caminho: string, valor: string | number) => central.editar(editarGlobal('config', (atual) => comValor(atual, caminho, valor)));

  const campo = ({ caminho, rotulo, dica, inputMode }: CampoDeTexto) => {
    const id = `config-${caminho.replace('.', '-')}`;
    const descricao = [dica ? `${id}-dica` : null, erros[caminho] ? `${id}-erro` : null].filter(Boolean).join(' ') || undefined;
    return (
      <div key={caminho}>
        <label htmlFor={id} className={ROTULO}>
          {rotulo}
        </label>
        <input id={id} inputMode={inputMode} value={valorDe(config, caminho)} onChange={(e) => mudar(caminho, e.target.value)} aria-invalid={erros[caminho] ? true : undefined} aria-describedby={descricao} className={CAMPO} />
        {dica && (
          <p id={`${id}-dica`} className="mt-1 text-xs text-cinza">
            {dica}
          </p>
        )}
        <Erro id={`${id}-erro`} texto={erros[caminho]} />
      </div>
    );
  };

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Configurações</h1>
      <p className="mt-1 text-sm text-cinza">Os dados da loja e os textos da página inicial. Valem para o site e para os PDFs.</p>

      <section aria-labelledby="titulo-loja" className={`${CARTAO} mt-4`}>
        <h2 id="titulo-loja" className={TITULO_DE_SECAO}>
          A loja
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {CAMPOS_DA_LOJA.map(campo)}
          <CampoDoAno valor={config.loja.fundacao} erro={erros['loja.fundacao']} aoConfirmar={(ano) => mudar('loja.fundacao', ano)} />
        </div>
      </section>

      <section aria-labelledby="titulo-catalogo" className={`${CARTAO} mt-6`}>
        <h2 id="titulo-catalogo" className={TITULO_DE_SECAO}>
          O catálogo
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {CAMPOS_DO_CATALOGO.map(campo)}
          <div>
            <label htmlFor="config-catalogo-destaque" className={ROTULO}>
              Produto em destaque na página inicial
            </label>
            <select id="config-catalogo-destaque" value={destaque} onChange={(e) => mudar('catalogo.destaqueInicio', e.target.value)} aria-invalid={destaqueValido ? undefined : true} className={CAMPO}>
              {!destaqueValido && <option value={destaque}>{destaque} (inativo ou excluído)</option>}
              {candidatos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome || p.id}
                </option>
              ))}
            </select>
            {!destaqueValido && (
              <p role="status" className={`${AVISO} mt-2`}>
                O produto em destaque ({destaque}) não está ativo. Escolha outro antes de publicar.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
