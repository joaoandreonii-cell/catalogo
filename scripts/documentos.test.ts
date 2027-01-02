import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import PRONTOS from '../src/lib/modelos/prontos.json';
import { conferirSite } from './conferir/conferir';

/**
 * Os números que um texto cita como contagem das conferências do `npm run conferir`: "N de N" e "N conferências", só nas linhas
 * que falam do conferir (um "foto 2 de 2" de outro assunto não conta).
 */
function contagensDeConferencias(texto: string): number[] {
  return texto
    .split('\n')
    .filter((linha) => /conferir|conferências/i.test(linha))
    .flatMap((linha) => [...linha.matchAll(/\b(\d+) de \1\b|\b(\d+) conferências/g)].map((m) => Number(m[1] ?? m[2])));
}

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

  it('a contagem do "npm run conferir" citada ("N de N") é a que o script faz', async () => {
    const total = (await conferirSite('https://exemplo.dev', () => Promise.reject(new TypeError('sem rede')))).length;
    expect(contagensDeConferencias(ler(arquivo)).filter((n) => n !== total)).toEqual([]);
  });
});

/** O texto de todo o código que roda (sem os testes), para conferir as mensagens que os documentos citam. */
function textoDoCodigo(): string {
  return ['src', 'scripts']
    .flatMap((pasta) => (fs.readdirSync(pasta, { recursive: true }) as string[]).map((arquivo) => path.join(pasta, arquivo)))
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo))
    .map((arquivo) => fs.readFileSync(arquivo, 'utf8'))
    .join('\n');
}

describe('docs/operacao.md, "Problemas comuns"', () => {
  it('toda mensagem citada entre aspas na coluna "O que aparece" é uma mensagem que o código mostra de verdade', () => {
    const secao = ler('docs/operacao.md').split('## 10. Problemas comuns')[1] ?? '';
    const primeiraColuna = secao
      .split('\n')
      .filter((linha) => linha.startsWith('| ') && !linha.startsWith('| O que aparece') && !linha.startsWith('|---'))
      .map((linha) => linha.split('|')[1]);
    const citadas = primeiraColuna.flatMap((celula) => [...celula.matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/…$/, '').trim()));
    expect(citadas.length).toBeGreaterThan(5);
    const codigo = textoDoCodigo();
    expect(citadas.filter((mensagem) => !codigo.includes(mensagem))).toEqual([]);
  });
});

describe('contagensDeConferencias (a guarda das contagens do "npm run conferir" nos documentos)', () => {
  it('pega "N de N" e "N conferências" nas linhas que falam do conferir, e só nelas', () => {
    expect(contagensDeConferencias('Tem de terminar em **"11 de 11 conferências passaram."**')).toEqual([11]);
    expect(contagensDeConferencias('`npm run conferir -- <url>` tem de dar 12 de 12.')).toEqual([12]);
    expect(contagensDeConferencias('confere o site, só lendo: 10 conferências')).toEqual([10]);
    expect(contagensDeConferencias('Veja a foto 2 de 2 e a página 3 de 3.')).toEqual([]);
  });
});

describe('docs/operacao.md, conferência final (2.9)', () => {
  it('o item do pedido grande cita as duas mensagens da mensagem longa: a do texto copiado e a de quando o navegador não deixa copiar', () => {
    const item = ler('docs/operacao.md')
      .split('\n')
      .find((linha) => linha.startsWith('| 10 |'));
    expect(item).toBeDefined();
    const semCopia = 'Copie o texto abaixo e cole na conversa do WhatsApp.';
    // A mensagem de quando a cópia falha existe de verdade no painel, e o item a cita.
    expect(textoDoCodigo()).toContain(semCopia);
    expect(item).toContain(semCopia);
    expect(item).toContain('A mensagem ficou longa para ir direto no link. Ela já foi copiada: cole a mensagem na conversa do WhatsApp.');
  });
});

describe('docs/operacao.md, 11.2 (Resend)', () => {
  it('manda ligar o Resend só na hora de ligar a área do cliente (11.4), porque os e-mails convidam o cliente para /entrar', () => {
    const secao = ler('docs/operacao.md').split('### 11.2')[1] ?? '';
    const antesDosPassos = secao.split('\n1. ')[0];
    expect(antesDosPassos).toMatch(/só na hora de ligar a área do cliente, na ordem da seção 11\.4/);
    expect(antesDosPassos).toContain('`/entrar`');
    const aviso = ler('docs/guia-do-painel.md')
      .split('\n')
      .find((linha) => linha.startsWith('- **Antes de a área do cliente entrar no ar'));
    expect(aviso).toContain('`/entrar`');
  });
});

describe('docs/operacao.md, 12 (incidente com dados de clientes)', () => {
  it('está no ar antes do cadastro público (spec §7.9), com os passos, os prazos da ANPD e o registro de 5 anos', () => {
    const secao = ler('docs/operacao.md').split('## 12. Incidente com dados de clientes')[1] ?? '';
    for (const trecho of ['**Conter, na hora.**', 'DELETE FROM sessoes;', '3 dias úteis', '**6 dias úteis**', '20 dias úteis', '**5 anos**', 'Resolução CD/ANPD nº 15/2024', 'Resolução CD/ANPD nº 2/2022'])
      expect(secao, trecho).toContain(trecho);
    expect(ler('docs/operacao.md')).toContain('12. [Incidente com dados de clientes](#12-incidente-com-dados-de-clientes)');
  });
});

describe('docs/operacao.md, 11.4 (ligar a área do cliente)', () => {
  it('a chave pública do Turnstile, que liga o "Entrar" do site, é o último passo, depois do banco, dos segredos e do Resend', () => {
    const secao = ler('docs/operacao.md').split('### 11.4 Ligar a área do cliente')[1]?.split('## 12.')[0] ?? '';
    const ordem = ['seção 11.1', 'seção 11.3', 'seção 11.2', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'].map((trecho) => secao.indexOf(trecho));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    expect(secao).toContain('Já existe um cliente com este e-mail');
  });
});

describe('docs/operacao.md, 13 (o produto em 3D)', () => {
  it('está no sumário, e todo arquivo que ela manda abrir existe', () => {
    const secao = ler('docs/operacao.md').split('## 13. O produto em 3D')[1] ?? '';
    const citados = [...secao.matchAll(/`((?:modelos|public|src)\/[^`]*)`/g)].map((m) => m[1]);
    expect(citados).toHaveLength(5);
    expect(citados.filter((arquivo) => !fs.existsSync(path.resolve(arquivo)))).toEqual([]);
    expect(ler('docs/operacao.md')).toContain('13. [O produto em 3D](#13-o-produto-em-3d)');
  });

  it('diz em que foto o botão "Ver em 3D" aparece, e que a foto nova do cinto tem de ser ligada ao Polipropileno (também no guia do painel)', () => {
    const guia = ler('docs/guia-do-painel.md').split('**Os produtos em 3D.**')[1]?.split('## 6.')[0] ?? '';
    const operacao = ler('docs/operacao.md').split('## 13. O produto em 3D')[1] ?? '';
    for (const texto of [guia, operacao]) {
      expect(texto).toMatch(/troc[^.]*foto[^.]*\*\*A foto \d mostra\*\*[^.]*\*Polipropileno\*/i);
      expect(texto).toMatch(/na foto ligada a outro item/i);
    }
  });

  it('cita todos os produtos que têm modelo, com o item da grade e a REF dele', () => {
    const secao = ler('docs/operacao.md').split('## 13. O produto em 3D')[1] ?? '';
    for (const { produto, variante } of PRONTOS.modelos) {
      const { nome, grade } = JSON.parse(ler(`content/produtos/${produto}.json`));
      const valor = grade.principal.valores.find((v: { id: string }) => v.id === variante);
      expect(secao).toContain(`| ${nome.replace(/\s+/g, ' ')} | *${valor.rotulo}* (Ref. ${valor.ref}) |`);
    }
  });
});

describe('o guia do painel e as capturas da tela Clientes (fase 8d)', () => {
  it('a legenda da captura da lista não promete o "Último pedido" em todos os clientes (a captura mostra só o primeiro)', () => {
    const legenda = ler('docs/guia-do-painel.md')
      .split('\n')
      .find((linha) => linha.includes('guia-do-painel/18-clientes.png'));
    expect(legenda).toContain('último pedido');
    expect(legenda).not.toContain('cada um');
  });
});

describe('o histórico de pedidos nos documentos (fase 8c)', () => {
  it('a operação (11.6) e o guia dizem que só "Enviar pelo WhatsApp" guarda o pedido: "Copiar pedido" não grava', () => {
    const secao = ler('docs/operacao.md').split('### 11.6')[1]?.split('## 12.')[0] ?? '';
    expect(secao).toContain('Só o botão **Enviar pelo WhatsApp** guarda o pedido no histórico');
    expect(secao).toContain('**Copiar pedido** não guarda');
    expect(ler('docs/guia-do-painel.md')).toContain('Só o botão **Enviar pelo WhatsApp** do site guarda a cópia');
  });
});
