import { defineConfig, devices } from '@playwright/test';

// GAIA_CHROMIUM aponta para um Chromium já instalado, quando não dá para baixar o do Playwright.
const executablePath = process.env.GAIA_CHROMIUM || undefined;
export default defineConfig({
  testDir: 'testes/navegador',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://localhost:4173', locale: 'pt-BR', contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: 'node ferramentas/servir.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath } } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'safari', use: devices['Desktop Safari'] },
    { name: 'android', use: { ...devices['Pixel 7'], launchOptions: { executablePath } } },
    { name: 'iphone', use: devices['iPhone 15'] },
  ],
});
