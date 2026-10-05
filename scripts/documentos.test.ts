import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Os documentos entregues (spec §15). Cada tarefa de documentação acrescenta o seu. */
const DOCUMENTOS = ['docs/operacao.md', 'docs/guia-do-painel.md', 'README.md'];

const ler = (arquivo: string) => fs.readFileSync(path.resolve(arquivo), 'utf8');
const scripts = Object.keys((JSON.parse(ler('package.json')) as { scripts: Record<string, string> }).scripts);

describe.each(DOCUMENTOS)('%s', (arquivo) => {
  it('existe', () => {
    expect(fs.existsSync(path.resolve(arquivo))).toBe(true);
  });

  it('todo "npm run <script>" citado existe no package.json', () => {
    const citados = [...ler(arquivo).matchAll(/npm run ([a-z0-9:-]+)/g)].map((m) => m[1]);
    expect(citados.filter((script) => !scripts.includes(script))).toEqual([]);
  });

  it('todo link e toda imagem relativos apontam para um arquivo que existe', () => {
    const alvos = [...ler(arquivo).matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((alvo) => !/^(https?:|mailto:|#)/.test(alvo))
      .map((alvo) => alvo.split('#')[0]);
    expect(alvos.filter((alvo) => !fs.existsSync(path.join(path.dirname(path.resolve(arquivo)), alvo)))).toEqual([]);
  });

  it('nenhum segredo de verdade: token do GitHub, hash de senha completo ou endereço com o id da conta da Cloudflare', () => {
    const texto = ler(arquivo);
    expect(texto).not.toMatch(/github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{30,}/);
    expect(texto).not.toMatch(/pbkdf2\$\d+\$[A-Za-z0-9+/=]{16,}\$[A-Za-z0-9+/=]{20,}/);
    expect(texto).not.toMatch(/dash\.cloudflare\.com\/[0-9a-f]{32}/);
  });
});
