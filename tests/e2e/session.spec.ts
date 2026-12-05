import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CaseItem, ModelGuideItem } from '../../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cases = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../content/cases.json'), 'utf-8')
) as CaseItem[];
const models = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../content/models.json'), 'utf-8')
) as ModelGuideItem[];
const SCREENSHOT_DIR = process.env.SESSION_SCREENSHOT_DIR || '';

async function maybeScreenshot(
  page: import('@playwright/test').Page,
  filename: string,
  fullPage = true
) {
  if (!SCREENSHOT_DIR) return;
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, filename), fullPage });
}

test('Flujo completo E2E: Docente + Proyección + Estudiantes + Cambio de respuesta + Vademécum + Mapa de Decisiones', async ({
  browser,
}) => {
  // Usamos un mismo contexto de navegador para compartir localStorage/BroadcastChannel (o Firebase Emulator si ?emulator=1)
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  // 1. Pestaña del Docente: Crear una sala de 6 rondas (en modo local-broadcast determinista para E2E)
  const hostPage = await context.newPage();
  await hostPage.goto('/?local=1#/host');
  await expect(hostPage.locator('h1')).toContainText('Configurar nueva sesión');
  await expect(hostPage.locator('#select-rounds-21')).toBeVisible();
  await expect(hostPage.getByLabel(/SAM \(Successive Approximation\)/)).toBeChecked();

  await hostPage.click('#select-rounds-6');
  await hostPage.click('#create-room-btn');
  await expect(hostPage.locator('h1')).toContainText('SALA ');

  const roomHeading = await hostPage.locator('h1').textContent();
  const roomCode = roomHeading?.replace('SALA ', '').trim() || '';
  expect(roomCode.length).toBeGreaterThanOrEqual(4);

  // 2. Pestaña de Proyección en vivo
  const screenPage = await context.newPage();
  await screenPage.goto(`/#/screen/${roomCode}`);
  await expect(screenPage.locator('#screen-lobby')).toBeVisible();
  await maybeScreenshot(screenPage, 'live_screen_lobby.png', true);

  // 3. Pestaña de Estudiante (vista móvil) uniéndose con código + apodo
  const studentPage = await context.newPage();
  await studentPage.setViewportSize({ width: 430, height: 920 });
  await studentPage.goto('/#/');
  await studentPage.fill('#join-room-code', roomCode);
  await studentPage.fill('#join-player-name', 'Valeria (Lead ID)');
  await studentPage.click('#join-submit-btn');

  await expect(studentPage.locator('#student-lobby-state')).toBeVisible();

  // Verificar que el Vademécum está disponible desde antes/durante la Ronda 1 e incluye los 7 modelos y SAM
  await studentPage.click('#tab-guide-btn');
  await expect(studentPage.locator('#vademecum-guide')).toBeVisible();
  await expect(studentPage.locator('#guide-card-sam')).toBeVisible();
  await maybeScreenshot(studentPage, 'live_student_vademecum.png', false);
  await studentPage.click('#tab-brief-btn');

  // 4. El Docente abre la Ronda 1
  await hostPage.click('#host-start-round-1-btn');

  await expect(studentPage.locator('#student-case-brief')).toBeVisible();
  await expect(screenPage.locator('#screen-case-brief')).toBeVisible();

  const round1Title = (await studentPage.locator('#student-case-brief h2').textContent())?.trim();
  const round1Case = cases.find((c) => c.title === round1Title)!;
  expect(round1Case).toBeTruthy();

  const wrongRound1Opt = round1Case.options.find((o) => o !== round1Case.model)!;
  const wrongRound1Model = models.find((m) => m.id === wrongRound1Opt)!;
  const correctRound1Model = models.find((m) => m.id === round1Case.model)!;

  // Estudiante elige inicialmente un distractor y luego CAMBIA su respuesta a la correcta antes del cierre
  await studentPage.click(`#option-btn-${wrongRound1Opt}`);
  await expect(studentPage.locator('#current-choice-indicator')).toContainText(
    wrongRound1Model.shortName
  );

  await studentPage.click(`#option-btn-${round1Case.model}`);
  await expect(studentPage.locator('#current-choice-indicator')).toContainText(
    correctRound1Model.shortName
  );

  await maybeScreenshot(studentPage, 'live_student_round_open.png', false);
  await maybeScreenshot(screenPage, 'live_screen_round_open.png', true);

  // Verificar que el panel del docente registra "Respondieron: 1 / 1"
  await expect(hostPage.locator('#host-answer-counter')).toContainText('Respondieron: 1 / 1');
  await maybeScreenshot(hostPage, 'live_host_panel_open.png', true);

  // 5. El Docente cierra y revela la Ronda 1
  await hostPage.click('#host-close-and-reveal-btn');

  // Verificar que en la pantalla del estudiante y en la proyección aparece el feedback validado y el puntaje > 600
  await expect(studentPage.locator('#student-revealed-state')).toBeVisible();
  await expect(studentPage.locator('#my-choice-feedback-card')).toContainText('Modelo idóneo');
  const scoreBadgeText = await studentPage.locator('#student-score-badge').textContent();
  expect(scoreBadgeText).toMatch(/[6-9]\d\d|1000/);

  await maybeScreenshot(studentPage, 'live_student_revealed_feedback.png', false);
  await maybeScreenshot(screenPage, 'live_screen_revealed_feedback.png', true);

  // 6. Simular reconexión del estudiante recargando la página y verificando que conserva su puntaje
  await studentPage.reload();
  await expect(studentPage.locator('#student-score-badge')).toContainText(scoreBadgeText || '');

  // 7. Avanzar por las rondas 2 a 6 resolviendo dinámicamente cada caso según su título
  for (let r = 1; r < 6; r++) {
    await hostPage.click('#host-next-round-btn');
    await expect(studentPage.locator('#student-case-brief')).toBeVisible();
    const caseTitle = (await studentPage.locator('#student-case-brief h2').textContent())?.trim();
    const currentCase = cases.find((c) => c.title === caseTitle)!;
    expect(currentCase).toBeTruthy();

    await studentPage.click(`#option-btn-${currentCase.model}`);
    await hostPage.click('#host-close-and-reveal-btn');
    await expect(studentPage.locator('#student-revealed-state')).toBeVisible();
  }

  // Finalizar la sesión después de la ronda 6
  await hostPage.click('#host-next-round-btn');

  await expect(screenPage.locator('#screen-final-summary')).toBeVisible();
  await expect(screenPage.locator('#cohort-decision-map')).toBeVisible();
  await expect(screenPage.locator('#cohort-decision-map')).toContainText('SAM');
  await expect(studentPage.locator('#student-final-state')).toBeVisible();

  await maybeScreenshot(screenPage, 'live_screen_final_decision_map.png', true);

  await context.close();
});
