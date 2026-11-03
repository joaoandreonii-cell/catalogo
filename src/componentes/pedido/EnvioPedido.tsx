'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { armazemPedido } from '@/lib/pedido/armazem';
import { CAMPOS_LOJISTA, validarLojista, type CampoLojista, type DadosLojista } from '@/lib/pedido/lojista';
import { montarMensagem, montarMensagemDoCliente } from '@/lib/pedido/mensagem';
import { definirLojista, limparItens } from '@/lib/pedido/pedido';
import type { ResumoItem } from '@/lib/pedido/resumo';
import type { ItemValorizado, Total } from '@/lib/pedido/valores';
import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from '@/lib/pedido/whatsapp';
import { copiarTexto } from './copiarTexto';
import { DadosDaConta } from './DadosDaConta';
import { CampoObservacoes, FormularioLojista } from './FormularioLojista';

type Props = {
  itens: ResumoItem[];
  lojista: DadosLojista;
  whatsapp: string;
  nomeLoja: string;
  /**
   * Quem entrou (spec da fase 8, §7.7): os dados da conta no lugar do formulário, e a mensagem com os valores. Sem isto, é o pedido
   * de sempre. Tudo já está na memória da página: o clique que abre o WhatsApp não espera nada.
   * `aoEnviar` grava a cópia do pedido no histórico (fase 8c). Roda no mesmo clique, logo depois de abrir o WhatsApp, e não espera.
   */
  cliente?: { conta: DadosDoCliente; itens: readonly ItemValorizado[]; total: Total; aoEnviar?: () => void };
  /** Só para testes: troca o LIMITE_MENSAGEM_WHATSAPP. */
  limiteMensagem?: number;
};

/** Depois de abrir o WhatsApp: o link da conversa e, se a mensagem era longa, como ficou a cópia. */
type Envio = { link: string; mensagem: string; copia: 'nao-precisa' | 'copiando' | 'copiada' | 'falhou' };
type Copia = { estado: 'copiada' } | { estado: 'falhou'; mensagem: string } | null;

function TextoParaCopiar({ mensagem }: { mensagem: string }) {
  return (
    <div>
      <label htmlFor="pedido-mensagem" className="block font-mono text-[11px] uppercase text-cinza">
        Mensagem do pedido
      </label>
      <textarea
        id="pedido-mensagem"
        readOnly
        value={mensagem}
        rows={8}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-1 block w-full border-2 border-marinho bg-white p-2 font-mono text-xs"
      />
    </div>
  );
}

/** Formulário do lojista e envio (spec §8.7): WhatsApp, cópia, "Limpar pedido" e "Conseguiu enviar?". */
export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, cliente, limiteMensagem = LIMITE_MENSAGEM_WHATSAPP }: Props) {
  const [tentou, setTentou] = useState(false);
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [copia, setCopia] = useState<Copia>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
  // Os dados de quem entrou vêm da conta, já validados no cadastro: não há o que conferir (as observações têm limite na caixa).
  const erros = tentou && !cliente ? validarLojista(lojista) : {};
  const temErros = Object.keys(erros).length > 0;

  function mudarCampo(campo: CampoLojista, valor: string) {
    armazemPedido.atualizar((p) => definirLojista(p, { [campo]: valor }));
  }

  /** Valida e monta a mensagem. Com erro, foca o primeiro campo inválido e devolve null. */
  function prepararMensagem(): string | null {
    if (cliente) {
      return montarMensagemDoCliente({ nomeLoja, conta: cliente.conta, observacoes: lojista.observacoes, itens: cliente.itens, total: cliente.total, agora: new Date() });
    }
    setTentou(true);
    const encontrados = validarLojista(lojista);
    const primeiro = CAMPOS_LOJISTA.find((campo) => encontrados[campo]);
    if (primeiro) {
      document.getElementById(`lojista-${primeiro}`)?.focus();
      return null;
    }
    return montarMensagem({ nomeLoja, lojista, itens, agora: new Date() });
  }

  // Tudo o que abre a aba roda dentro do clique, sem await antes, para o navegador não tratar como pop-up.
  function enviar(e: FormEvent) {
    e.preventDefault();
    const mensagem = prepararMensagem();
    if (!mensagem) return;
    setCopia(null);
    if (cabeNoLink(mensagem, limiteMensagem)) {
      const link = linkWhatsApp(whatsapp, mensagem);
      window.open(link, '_blank', 'noopener');
      cliente?.aoEnviar?.();
      setEnvio({ link, mensagem, copia: 'nao-precisa' });
      return;
    }
    const link = linkWhatsApp(whatsapp);
    const copiando = copiarTexto(mensagem);
    window.open(link, '_blank', 'noopener');
    cliente?.aoEnviar?.();
    setEnvio({ link, mensagem, copia: 'copiando' });
    copiando.then(
      () => setEnvio((atual) => (atual ? { ...atual, copia: 'copiada' } : atual)),
      () => setEnvio((atual) => (atual ? { ...atual, copia: 'falhou' } : atual)),
    );
  }

  function copiar() {
    const mensagem = prepararMensagem();
    if (!mensagem) return;
    copiarTexto(mensagem).then(
      () => setCopia({ estado: 'copiada' }),
      () => setCopia({ estado: 'falhou', mensagem }),
    );
  }

  return (
    <form noValidate onSubmit={enviar}>
      {cliente ? (
        <div className="grid gap-4">
          <DadosDaConta conta={cliente.conta} />
          <CampoObservacoes valor={lojista.observacoes} aoMudar={(valor) => mudarCampo('observacoes', valor)} />
        </div>
      ) : (
        <FormularioLojista dados={lojista} erros={erros} aoMudar={mudarCampo} />
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="submit"
          className="min-h-12 border-2 border-marinho bg-amarelo px-5 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo"
        >
          Enviar pelo WhatsApp
        </button>
        <button
          type="button"
          onClick={copiar}
          className="min-h-12 border-[1.5px] border-marinho px-4 text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-white"
        >
          Copiar pedido
        </button>
        <button
          type="button"
          onClick={() => setConfirmandoLimpar(true)}
          className="min-h-12 px-4 font-mono text-xs uppercase text-cinza underline hover:text-tinta"
        >
          Limpar pedido
        </button>
      </div>
      {temErros && (
        <p role="alert" className="mt-3 text-sm text-erro">
          Confira os campos destacados.
        </p>
      )}
      <div role="status" className="mt-3 text-sm">
        {copia?.estado === 'copiada' && <p>Pedido copiado. Cole onde quiser enviar.</p>}
        {copia?.estado === 'falhou' && (
          <div className="space-y-2">
            <p>Não foi possível copiar sozinho. Selecione o texto abaixo e copie.</p>
            <TextoParaCopiar mensagem={copia.mensagem} />
          </div>
        )}
      </div>
      <DialogoConfirmacao
        aberto={envio !== null}
        titulo="Conseguiu enviar?"
        confirmar="Sim, limpar pedido"
        cancelar="Não, manter"
        aoConfirmar={() => {
          armazemPedido.atualizar(limparItens);
          setEnvio(null);
        }}
        aoFechar={() => setEnvio(null)}
      >
        {envio?.copia === 'copiando' && <p>Copiando o pedido…</p>}
        {envio?.copia === 'copiada' && (
          <p>
            A mensagem ficou longa para ir direto no link. Ela já foi copiada: <strong>cole a mensagem na conversa</strong> do
            WhatsApp.
          </p>
        )}
        {envio?.copia === 'falhou' && (
          <>
            <p>A mensagem ficou longa para ir direto no link. Copie o texto abaixo e cole na conversa do WhatsApp.</p>
            <TextoParaCopiar mensagem={envio.mensagem} />
          </>
        )}
        <p>
          Se o WhatsApp não abriu,{' '}
          <a href={envio?.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-marinho underline">
            abra a conversa por aqui
          </a>
          .
        </p>
      </DialogoConfirmacao>
      <DialogoConfirmacao
        aberto={confirmandoLimpar}
        titulo="Limpar o pedido?"
        confirmar="Limpar pedido"
        aoConfirmar={() => {
          armazemPedido.atualizar(limparItens);
          setConfirmandoLimpar(false);
        }}
        aoFechar={() => setConfirmandoLimpar(false)}
      >
        <p>Os produtos saem do pedido. Os dados da loja continuam salvos para o próximo pedido.</p>
      </DialogoConfirmacao>
    </form>
  );
}
