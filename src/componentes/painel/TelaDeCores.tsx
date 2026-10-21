'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Cor } from '@/lib/conteudo/esquemas';
import { editarGlobal, nomeDeCorReservado, normalizarHex, novaCor, usosDaCor } from '@/lib/painel/globais';
import { plural } from '@/lib/texto/plural';
import { BOTAO_PERIGO, BOTAO_PRIMARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

const MENSAGEM_DO_HEX = 'Use o formato #RRGGBB (por exemplo #1447C4).';

/**
 * O código da cor: vale quando a pessoa sai do campo (ou escolhe no seletor), não a cada letra, porque "#1" ainda não é uma cor.
 * Enquanto o texto não for uma cor, o campo avisa e a cor guardada continua a de antes.
 */
function CampoDeHex({ id, rotulo, valor, aoConfirmar }: { id: string; rotulo: string; valor: string; aoConfirmar: (hex: string) => void }) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  const hex = normalizarHex(texto);

  function confirmar() {
    if (hex) {
      setTexto(hex);
      if (hex !== valor) aoConfirmar(hex);
    }
  }

  return (
    <div>
      <label htmlFor={id} className={ROTULO}>
        {rotulo}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && confirmar()}
          aria-invalid={hex ? undefined : true}
          aria-describedby={hex ? undefined : `${id}-erro`}
          className="block min-h-11 w-full border-2 border-marinho bg-white px-3 font-mono text-base text-tinta aria-[invalid=true]:border-caramelo-acao"
        />
        <input
          type="color"
          aria-label={`${rotulo}, escolher no seletor de cores`}
          value={(hex ?? valor).toLowerCase()}
          onChange={(e) => {
            const escolhido = normalizarHex(e.target.value);
            if (escolhido) {
              setTexto(escolhido);
              aoConfirmar(escolhido);
            }
          }}
          className="size-11 shrink-0 border-2 border-marinho bg-white p-0.5"
        />
      </div>
      {!hex && (
        <p id={`${id}-erro`} className="mt-1 text-sm text-caramelo-acao">
          {MENSAGEM_DO_HEX}
        </p>
      )}
    </div>
  );
}

/** A tela "Cores" (spec §9.2): nome e código de cada cor; o id não muda, e uma cor que algum produto usa não se exclui. */
export function TelaDeCores() {
  const { conteudo } = usePainel();
  const central = useCentral();
  const [nome, setNome] = useState('');
  const [hex, setHex] = useState('');
  const [excluindo, setExcluindo] = useState<Cor | null>(null);
  if (!conteudo || !central) return null;

  const mudar = (id: string, parte: Partial<Cor>) => central.editar(editarGlobal('cores', (cores) => cores.map((c) => (c.id === id ? { ...c, ...parte } : c))));
  const hexNovo = normalizarHex(hex);
  const reservado = nomeDeCorReservado(nome);

  function criar(evento: FormEvent) {
    evento.preventDefault();
    if (nome.trim() === '' || !hexNovo || reservado) return;
    central!.editar(editarGlobal('cores', (cores) => [...cores, novaCor(cores, { nome, hex: hexNovo })]));
    setNome('');
    setHex('');
  }

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Cores</h1>
      <p className="mt-1 text-sm text-cinza">As cores que os produtos podem usar na grade. O nome e o código podem mudar; o id, não.</p>

      <ul className="mt-4 grid gap-4">
        {conteudo.cores.map((cor) => {
          const usos = usosDaCor(conteudo, cor.id);
          const nomeVazio = cor.nome.trim() === '';
          const nomeDasSortidas = nomeDeCorReservado(cor.nome);
          return (
            <li key={cor.id} className={CARTAO}>
              <div className="grid gap-3 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
                <span role="img" aria-label={`Amostra da cor ${cor.nome || cor.id}`} className="block size-12 ring-1 ring-black/15" style={{ backgroundColor: cor.hex }} />
                <div>
                  <label htmlFor={`cor-${cor.id}-nome`} className={ROTULO}>
                    Nome da cor
                  </label>
                  <input
                    id={`cor-${cor.id}-nome`}
                    value={cor.nome}
                    onChange={(e) => mudar(cor.id, { nome: e.target.value })}
                    aria-invalid={nomeVazio || nomeDasSortidas ? true : undefined}
                    aria-describedby={nomeVazio || nomeDasSortidas ? `cor-${cor.id}-erro` : undefined}
                    className={CAMPO}
                  />
                  {nomeVazio && (
                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
                      O nome é obrigatório.
                    </p>
                  )}
                  {nomeDasSortidas && (
                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
                      As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.
                    </p>
                  )}
                </div>
                <CampoDeHex id={`cor-${cor.id}-hex`} rotulo={`Código de ${cor.nome || cor.id}`} valor={cor.hex} aoConfirmar={(novo) => mudar(cor.id, { hex: novo })} />
                <button type="button" aria-label={`Excluir a cor ${cor.nome || cor.id}`} disabled={usos.length > 0} onClick={() => setExcluindo(cor)} className={`${BOTAO_PERIGO} px-3 sm:mt-5`}>
                  Excluir
                </button>
              </div>
              <p className="mt-2 font-mono text-[11px] uppercase text-cinza">Id: {cor.id} (não muda)</p>
              {usos.length > 0 && (
                <p className="mt-1 text-sm">
                  Em uso em {usos.length} {plural(usos.length, 'produto', 'produtos')}; para excluir, tire a cor da grade {usos.length === 1 ? 'dele' : 'de cada um'}:{' '}
                  {usos.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ', '}
                      <Link href={`/admin/produto?id=${encodeURIComponent(p.id)}#campo-grade`} className="font-bold text-marinho hover:underline">
                        {p.nome || p.id}
                      </Link>
                    </span>
                  ))}
                  .
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={criar} aria-labelledby="titulo-nova-cor" className={`${CARTAO} mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start`}>
        <h2 id="titulo-nova-cor" className={`${TITULO_DE_SECAO} sm:col-span-3`}>
          Nova cor
        </h2>
        <div>
          <label htmlFor="nova-cor-nome" className={ROTULO}>
            Nome da nova cor
          </label>
          <input
            id="nova-cor-nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            aria-invalid={reservado ? true : undefined}
            aria-describedby={reservado ? 'nova-cor-nome-erro' : undefined}
            className={CAMPO}
          />
          {reservado && (
            <p id="nova-cor-nome-erro" className="mt-1 text-sm text-caramelo-acao">
              As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.
            </p>
          )}
        </div>
        <div>
          <label htmlFor="nova-cor-hex" className={ROTULO}>
            Código da nova cor
          </label>
          <input
            id="nova-cor-hex"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#RRGGBB"
            aria-invalid={hex !== '' && !hexNovo ? true : undefined}
            aria-describedby={hex !== '' && !hexNovo ? 'nova-cor-erro' : undefined}
            className={`${CAMPO} font-mono`}
          />
          {hex !== '' && !hexNovo && (
            <p id="nova-cor-erro" className="mt-1 text-sm text-caramelo-acao">
              {MENSAGEM_DO_HEX}
            </p>
          )}
        </div>
        <button type="submit" disabled={nome.trim() === '' || !hexNovo || reservado} className={`${BOTAO_PRIMARIO} sm:mt-5`}>
          Adicionar cor
        </button>
      </form>

      <DialogoConfirmacao
        aberto={excluindo !== null}
        titulo={excluindo ? `Excluir a cor "${excluindo.nome || excluindo.id}"?` : 'Excluir cor'}
        confirmar="Excluir cor"
        aoConfirmar={() => {
          if (excluindo) central.editar(editarGlobal('cores', (cores) => (usosDaCor(conteudo, excluindo.id).length > 0 ? cores : cores.filter((c) => c.id !== excluindo.id))));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Nenhum produto usa esta cor. Ela sai da lista na próxima publicação; até lá, descartar o rascunho a traz de volta.</p>
      </DialogoConfirmacao>
    </div>
  );
}
