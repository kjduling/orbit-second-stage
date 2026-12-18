/**
 * Headless screenshot tool for iterating on the game's visuals.
 *
 * Usage:
 *   npm run shot                         # default: https://localhost:5173/ -> .screenshots/latest.png
 *   npm run shot -- --out hud-v2.png     # custom output path
 *   npm run shot -- --url "https://localhost:5173/?debug=1"
 *   npm run shot -- --width 1920 --height 1080 --wait 4000
 *   npm run shot -- --selector "#game-canvas"   # clip to an element
 *
 * Notes:
 * - Uses playwright-core + the system Google Chrome (no browser download).
 * - ignoreHTTPSErrors handles vite-plugin-mkcert's self-signed cert.
 * - SwiftShader flags give us software WebGL so Babylon renders headless.
 */
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function parseArgs(argv) {
  const args = {
    url: 'https://localhost:5173/',
    out: '.screenshots/latest.png',
    width: 1600,
    height: 900,
    wait: 2500, // ms to let the scene settle after load
    selector: null,
  };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case '--url':
        args.url = argv[++i];
        break;
      case '--out':
        args.out = argv[++i];
        break;
      case '--width':
        args.width = Number(argv[++i]);
        break;
      case '--height':
        args.height = Number(argv[++i]);
        break;
      case '--wait':
        args.wait = Number(argv[++i]);
        break;
      case '--selector':
        args.selector = argv[++i];
        break;
      default:
        console.error(`Unknown argument: ${argv[i]}`);
        process.exit(1);
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const outPath = resolve(args.out);

if (!existsSync(dirname(outPath))) {
  mkdirSync(dirname(outPath), { recursive: true });
}

const browser = await chromium.launch({
  executablePath: existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
  headless: true,
  args: [
    '--ignore-certificate-errors',
    '--enable-unsafe-swiftshader', // software WebGL for headless rendering
    '--use-gl=angle',
    '--use-angle=swiftshader',
  ],
});

try {
  const context = await browser.newContext({
    viewport: { width: args.width, height: args.height },
    ignoreHTTPSErrors: true, // vite-plugin-mkcert self-signed cert
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(`[page error] ${msg.text()}`);
  });

  await page.goto(args.url, { waitUntil: 'networkidle', timeout: 30_000 });

  // Wait for a <canvas> to exist (Babylon render target), then give the
  // scene extra time to compile shaders / settle before capturing.
  try {
    await page.waitForSelector('canvas', { timeout: 15_000 });
  } catch {
    console.warn('No <canvas> found within 15s — capturing anyway.');
  }
  await page.waitForTimeout(args.wait);

  if (args.selector) {
    await page.locator(args.selector).first().screenshot({ path: outPath });
  } else {
    await page.screenshot({ path: outPath });
  }

  console.log(`Screenshot saved to ${outPath}`);
} finally {
  await browser.close();
}
