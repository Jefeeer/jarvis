// Live headless smoke check of the JARVIS frontend at :5173.
// Screenshots desktop + mobile, dumps console errors, checks key elements render.
import { chromium } from 'playwright';

const URL = 'http://localhost:5173';
const OUT = 'docs/screenshots';

const run = async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  const checks = {
    title: await page.title(),
    brand: await page.locator('text=J.A.R.V.I.S').first().isVisible().catch(() => false),
    canvas: await page.locator('canvas').first().isVisible().catch(() => false),
    conversation: await page.locator('text=Conversation').first().isVisible().catch(() => false),
    onlineBadge: await page.locator('text=Online').first().isVisible().catch(() => false),
    weather: await page.locator('text=Weather').first().isVisible().catch(() => false),
    camera: await page.locator('text=Camera').first().isVisible().catch(() => false),
    horizontalScroll: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  };

  await page.screenshot({ path: `${OUT}/desktop-1920x1080.png`, fullPage: false });

  // Send a chat message to exercise the integration path in-browser.
  let chatEcho = false;
  try {
    const input = page.locator('textarea[aria-label="Message input"]');
    await input.fill('What is my system status?');
    await input.press('Enter');
    await page.waitForTimeout(2500);
    chatEcho = await page.locator('text=What is my system status?').first().isVisible().catch(() => false);
    await page.screenshot({ path: `${OUT}/desktop-after-chat.png`, fullPage: false });
  } catch (e) { errors.push('CHAT: ' + e.message); }

  // Mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);
  const mobileHScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  await page.screenshot({ path: `${OUT}/mobile-390x844.png`, fullPage: true });

  console.log(JSON.stringify({ checks, chatEcho, mobileHScroll, errors }, null, 2));
  await browser.close();
};

run().catch((e) => { console.error('FATAL', e); process.exit(1); });
