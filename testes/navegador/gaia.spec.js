import { expect, test } from '@playwright/test';
import { linhas, linhasConcluido } from '../amostra.js';
import { pdfFicticio } from '../pdf-ficticio.js';

const historico = (buffer = pdfFicticio()) => ({ name: 'historico.pdf', mimeType: 'application/pdf', buffer });
const aviso = page => page.locator('#aviso');
const janela = page => page.locator('#janela');
async function lerPdf(page) {
  await page.setInputFiles('#arquivo-pdf', historico());
  await janela(page).locator('[data-j=ok]').click();
  await expect(aviso(page)).toContainText('Histórico registrado');
}

test.beforeEach(async ({ page }) => {
  page.erros = [];
  page.on('pageerror', e => page.erros.push(e.message));
  await page.goto('/');
});
test.afterEach(({ page }) => expect(page.erros, 'erros de código na página').toEqual([]));

test('lê o PDF, separa os dois CRs e guarda depois de recarregar', async ({ page }) => {
  await lerPdf(page);
  await page.goto('/#desempenho');
  const cr = page.locator('.a-crComparado');
  await expect(cr).toContainText('7,0000');
  await expect(cr).toContainText('6,7500');
  await expect(cr).toContainText('Diferença de 0,2500');
  await page.reload();
  await expect(cr).toContainText('7,0000');
});

test('recusa PDF de outra instituição sem mudar nada', async ({ page }) => {
  await page.setInputFiles('#arquivo-pdf', historico(pdfFicticio(linhas.map(l => l.replaceAll('UFBA', 'UFXX')))));
  await expect(janela(page)).toContainText('só reconhece o histórico escolar emitido no SIGAA da UFBA');
  await expect(janela(page)).toContainText('Nada foi alterado');
});

test('preenche à mão, mostra erros, arquiva e desfaz', async ({ page }) => {
  await page.goto('/#historico');
  await page.locator('.a-cursadas [data-acao=nova]').first().click();
  await janela(page).locator('[type=submit]').click();
  await expect(janela(page)).toContainText('Escreva o nome da disciplina');
  for (const [campo, valor] of [
    ['nome', 'Teoria dos Jogos'],
    ['codigo', 'tst900'],
    ['semestre', '2029.2'],
    ['ch', '60'],
    ['nota', '8,5'],
  ])
    await page.fill(`#c-${campo}`, valor);
  await janela(page).locator('[type=submit]').click();
  const lista = page.locator('.a-cursadas');
  await expect(lista).toContainText('Teoria dos Jogos');
  await lista.locator('[data-acao=editar]').click();
  await janela(page).locator('[data-j=arquivar]').click();
  await expect(lista).not.toContainText('Teoria dos Jogos');
  await aviso(page).getByRole('button', { name: 'Desfazer' }).click();
  await expect(lista).toContainText('Teoria dos Jogos');
});

test('organiza áreas: cria, move, filtra e fecha ao clicar fora', async ({ page }) => {
  await lerPdf(page);
  await page.goto('/#ajustes');
  await page.locator('.a-resumoAreas [data-acao=organizar]').click();
  await page.fill('[data-nova-area]', 'Exatas');
  await page.click('[data-acao=criarArea]');
  await expect(aviso(page)).toContainText('Área Exatas criada');
  await page.selectOption('[data-mover=TST001]', 'Exatas');
  await expect(aviso(page)).toContainText('Área atualizada');
  await page.selectOption('[data-filtro]', 'Exatas');
  await expect(page.locator('.mover')).toHaveCount(1);
  await page.mouse.click(3, 3);
  await expect(janela(page)).toBeHidden();
  await page.goto('/#desempenho');
  await expect(page.locator('.a-porArea')).toContainText('Exatas');
});

test('projeção: simular não altera o CR calculado', async ({ page }) => {
  await lerPdf(page);
  await page.goto('/#projecao');
  await page.fill('[data-sim=TST003]', '10');
  await page.press('[data-sim=TST003]', 'Tab');
  await expect(page.locator('.a-simulador [data-acao=limparSim]')).toBeVisible();
  await page.fill('#meta-cr', '9,9');
  await page.press('#meta-cr', 'Tab');
  await expect(page.locator('.a-meta')).toContainText('não é mais alcançável');
  await page.goto('/#desempenho');
  await expect(page.locator('.a-crComparado')).toContainText('7,0000');
});

test('tema e cores para daltonismo valem na hora e ficam guardados', async ({ page }) => {
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.click('#tema');
  await janela(page).locator('[data-tema=escuro]').click();
  await expect.poll(fundo).toBe('rgb(12, 26, 19)');
  await janela(page).locator('[data-tema=claro]').click();
  await expect.poll(fundo).toBe('rgb(251, 253, 248)');
  await janela(page).locator('[data-cores]').check();
  await expect(page.locator('html')).toHaveAttribute('data-cores', 'daltonismo');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-cores', 'daltonismo');
  await expect.poll(fundo).toBe('rgb(251, 253, 248)');
});

test('backup: salva, apaga tudo e restaura igual', async ({ page }) => {
  await lerPdf(page);
  await page.goto('/#ajustes');
  const baixado = page.waitForEvent('download');
  await page.locator('[data-acao=backup]').click();
  const arquivo = await (await baixado).path();
  await page.locator('[data-acao=apagar]').click();
  await janela(page).locator('.perigo').click();
  await expect(aviso(page)).toContainText('Dados apagados');
  await page.setInputFiles('#arquivo-backup', arquivo);
  await janela(page).getByRole('button', { name: 'Restaurar' }).click();
  await expect(aviso(page)).toContainText('Dados restaurados');
  await page.goto('/#historico');
  await expect(page.locator('.a-cursadas .disc')).toHaveCount(7);
});

test('todas as telas cabem na largura e têm um título', async ({ page }) => {
  await lerPdf(page);
  for (const tela of ['painel', 'desempenho', 'projecao', 'historico', 'ajustes']) {
    await page.goto('/#' + tela);
    await expect(page.locator('section:not([hidden]) h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tela).toBeLessThanOrEqual(0);
  }
  await expect(page.locator('.placa')).toHaveAttribute('href', 'https://www.linkedin.com/in/ney-marcio/');
});

test('curso concluído: comemora uma vez, doura a GAIA e dá para voltar ao verde', async ({ page }) => {
  const html = page.locator('html'),
    festa = page.locator('#festa');
  await page.setInputFiles('#arquivo-pdf', historico(pdfFicticio(linhasConcluido)));
  await janela(page).locator('[data-j=ok]').click();
  await expect(festa).toBeVisible();
  await expect(festa).toContainText('Você concluiu');
  await expect(festa).toContainText('240 horas');
  await festa.getByRole('button', { name: 'Continuar' }).click();
  await expect(festa).toBeHidden();
  await expect(html).toHaveClass(/dourado/);
  await expect(page.locator('.a-progresso')).toContainText('100%');
  await expect(page.locator('.a-progresso')).toBeInViewport();
  await page.reload();
  await expect(html).toHaveClass(/dourado/);
  await page.waitForTimeout(1200);
  await expect(festa).toBeHidden();
  await page.locator('[data-acao=festa]').click();
  await expect(festa).toBeVisible();
  await page.keyboard.press('Escape');
  await page.click('#tema');
  await janela(page).locator('[data-dourado]').uncheck();
  await expect(html).not.toHaveClass(/dourado/);
});

test('prévia da comemoração não altera dados', async ({ page }) => {
  await lerPdf(page);
  await page.goto('/#parabens');
  await expect(page.locator('#festa')).toContainText('Prévia');
  await page.keyboard.press('Escape');
  await expect(aviso(page)).toContainText('prévia');
  await page.goto('/#painel');
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/dourado/);
  await expect(page.locator('.a-progresso')).toContainText('48%');
});
