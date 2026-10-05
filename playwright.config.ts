import { defineConfig, devices } from '@playwright/test';
import { SENHA_DO_PAINEL, URL_DAS_TELAS, URL_DO_PAINEL } from './e2e/painel/apoio';

const ENV_DO_PAINEL = { PAINEL_SENHA: SENHA_DO_PAINEL, PAINEL_ROTAS_DE_TESTE: '1', PAINEL_ATRASO_BUILD_MS: '300', PAINEL_CONTEUDO: 'scripts/fixtures/conteudo-inicial' };

export default defineConfig({
  testDir: 'e2e',
  // O out/ tem de ter saído da cópia fixa do conteúdo inicial (npm run build:teste): o content/ de verdade muda pelo painel.
  globalSetup: './e2e/preparar.ts',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173' },
  webServer: [
    {
      command: 'npm run servir',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
    },
    {
      // O painel local guarda estado (o GitHub de mentira): cada rodada começa com um servidor novo.
      command: 'npm run painel:local',
      url: `${URL_DO_PAINEL}/versao.json`,
      reuseExistingServer: false,
      env: ENV_DO_PAINEL,
    },
    {
      command: 'tsx scripts/servir-painel.ts out 4176',
      url: `${URL_DAS_TELAS}/versao.json`,
      reuseExistingServer: false,
      env: ENV_DO_PAINEL,
    },
  ],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /painel\// },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testIgnore: /painel\// },
    { name: 'painel', use: { ...devices['Desktop Chrome'], baseURL: URL_DO_PAINEL }, testMatch: /painel\/.*\.spec\.ts/, testIgnore: /painel\/telas\// },
    { name: 'telas', use: { ...devices['Desktop Chrome'], baseURL: URL_DAS_TELAS }, testMatch: /painel\/telas\/.*\.spec\.ts/ },
  ],
});
