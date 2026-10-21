'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Logo } from '@/componentes/marca/Logo';
import { criarClienteApi, ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { caminhoDeRetorno } from '@/lib/painel/navegacao';
import { BOTAO_PRIMARIO, CAMPO, ERRO, ROTULO } from './classes';
import { useCentral } from './ProvedorDoPainel';

/** A tela de entrada do painel (spec §9.1): só um campo, a senha. Depois de entrar, volta para a tela de onde a pessoa saiu. */
export function FormularioDeEntrada({ api }: { api?: ClienteApi }) {
  const router = useRouter();
  const voltar = useSearchParams().get('voltar');
  const central = useCentral();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await (api ?? criarClienteApi()).login(senha);
      await central?.iniciar();
      router.replace(caminhoDeRetorno(voltar));
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : 'Não foi possível entrar. Tente de novo.');
      setEnviando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <Logo variante="completa" className="mb-6 h-16 w-auto self-start" />
      <h1 className="texto-secao text-3xl text-marinho">Painel do catálogo</h1>
      <form onSubmit={entrar} className="mt-6 border-t-2 border-marinho bg-cartao p-5" noValidate>
        <label htmlFor="senha" className={ROTULO}>
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? 'erro-de-entrada' : undefined}
          className={CAMPO}
        />
        {erro && (
          <p id="erro-de-entrada" role="alert" className={`${ERRO} mt-3`}>
            {erro}
          </p>
        )}
        <button type="submit" disabled={enviando || senha === ''} className={`${BOTAO_PRIMARIO} mt-4 w-full`}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
