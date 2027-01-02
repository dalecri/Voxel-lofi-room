// Assembles www/ for the Android app: the web app plus local copies of three.js,
// the fonts and Capacitor's runtime, so the APK works fully offline.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const nm = p => join(root, 'node_modules', p);

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'vendor', 'fonts'), { recursive: true });
mkdirSync(join(out, 'assets'), { recursive: true });

for (const f of ['friend-cards.js', 'friend-cards.css', 'tools.css', 'clean.css', 'digest.js', 'press.js', 'digest.css', 'room-qr.js', 'room-qr.css', 'focus-garden.js', 'habits.js', 'hand-drawn.js', 'games.js', 'backup.js', 'share-links.js', 'lane.js', 'lane-street.js', 'lane.css', 'nav.css', 'refresh.css', 'polish.css', 'refresh.js', 'manifest.webmanifest', 'focus-garden.css', 'barnaby.js', 'barnaby.css', 'french.js', 'french.css', 'calendar.js', 'calendar.css', 'atlas.js', 'village.js', 'room-views.js', 'performance.js', 'weather.js', 'cozy-furniture.js', 'boot.js', 'care.js', 'shop.js', 'merchant-assets.js', 'life.js', 'rituals.js', 'companion.js', 'costumes.js', 'mail-window.js', 'postcard.css', 'notepad.css', 'letters.js', 'letters.css', 'pixel-maker.js', 'mood-tracker.js', 'mood-tracker.css', 'room-tools.js', 'room-tools.css', 'dashboard.js', 'dashboard.css', 'today.js', 'home-tab.js', 'home-tab.css', 'launcher.js', 'home.js', 'home.css', 'widgets.js', 'room.js', 'furniture.js', 'japan.js', 'scene.js', 'screens.js', 'sound.js', 'render.js', 'backdrop.js', 'main.js', 'storage.js']) copyFileSync(join(root, f), join(out, f));
for (const name of ['qrcode-generator', 'jsqr']) cpSync(join(root, 'vendor', name), join(out, 'vendor', name), { recursive: true });
cpSync(join(root, 'packs'), join(out, 'packs'), { recursive: true });
cpSync(join(root, 'games'), join(out, 'games'), { recursive: true });
copyFileSync(join(root, 'assets', 'mailbox-access.png'), join(out, 'assets', 'mailbox-access.png'));
for (const f of ['icon.png', 'icon-180.png', 'icon-192.png', 'icon-512.png']) copyFileSync(join(root, 'assets', f), join(out, 'assets', f));   // the page's icon and the Home Screen ones
cpSync(join(root, 'assets', 'presets'), join(out, 'assets', 'presets'), { recursive: true });   // starter-room pictures for onboarding and Templates
copyFileSync(join(root, 'assets', 'og-card.jpg'), join(out, 'assets', 'og-card.jpg'));
copyFileSync(join(root, 'assets', 'french.json'), join(out, 'assets', 'french.json'));
mkdirSync(join(out, 'vendor', 'three', 'build'), { recursive: true });
copyFileSync(nm('three/build/three.module.js'), join(out, 'vendor', 'three', 'build', 'three.module.js'));
for (const d of ['postprocessing', 'shaders']) cpSync(nm('three/examples/jsm/' + d), join(out, 'vendor', 'three', 'examples', 'jsm', d), { recursive: true });
copyFileSync(nm('@capacitor/core/dist/capacitor.js'), join(out, 'vendor', 'capacitor.js'));
copyFileSync(nm('mediabunny/dist/bundles/mediabunny.min.mjs'), join(out, 'vendor', 'mediabunny.min.mjs'));   // loaded only when filming a timelapse

// fonts: latin subsets of the weights the app uses
let css = '';
const fonts = { fredoka: [400, 500, 600], nunito: [400, 600, 700, 800], vt323: [400], 'plus-jakarta-sans': [500, 600, 700], 'instrument-serif': [400, '400-italic'], 'ibm-plex-sans': [400, 500, 600, 700], 'bitcount-ink': [400, 600] };   // JetBrains Mono: main header (brand + intro title)   // VT323: the mailbox's retro pixel type; Plus Jakarta Sans: the UI (no 800, so heavier asks settle at 700); Instrument Serif: titles
for (const [family, weights] of Object.entries(fonts)) {
  for (const w of weights) {
    const src = readFileSync(nm(`@fontsource/${family}/latin-${w}.css`), 'utf8');
    for (const [, file] of src.matchAll(/url\(\.\/files\/([^)]+)\)/g)) {
      copyFileSync(nm(`@fontsource/${family}/files/${file}`), join(out, 'vendor', 'fonts', file));
    }
    css += src.replace(/url\(\.\/files\//g, 'url(fonts/') + '\n';
  }
}
writeFileSync(join(out, 'vendor', 'fonts.css'), css);

// index.html: swap CDN links for the bundled copies
let html = readFileSync(join(root, 'index.html'), 'utf8');
const swap = (from, to) => {
  if (!from.test(html)) throw new Error('build-www: pattern not found ' + from);
  html = html.replace(from, to);
};
swap(/<link rel="preconnect"[^>]*>\s*<link rel="preconnect"[^>]*>\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="vendor/fonts.css">');
swap(/https:\/\/unpkg\.com\/three@0\.160\.0\/build\/three\.module\.js/, './vendor/three/build/three.module.js');
swap(/https:\/\/unpkg\.com\/three@0\.160\.0\/examples\/jsm\//, './vendor/three/examples/jsm/');
swap(/https:\/\/unpkg\.com\/mediabunny@[\d.]+\/dist\/bundles\/mediabunny\.min\.mjs/, './vendor/mediabunny.min.mjs');
swap(/<script defer src="storage\.js"><\/script>/, '<script defer src="vendor/capacitor.js"></script>\n<script defer src="storage.js"></script>');
writeFileSync(join(out, 'index.html'), html);

// the page about the app, at /about/. It draws its rooms with the app's own files, so it needs the same swaps
cpSync(join(root, 'about'), join(out, 'about'), { recursive: true });
let about = readFileSync(join(root, 'about', 'index.html'), 'utf8');
about = about.replace(/<!--FONTS-->[^]*?<!--\/FONTS-->/, '<link rel="stylesheet" href="../vendor/fonts.css">')
  .replaceAll('https://unpkg.com/three@0.160.0/build/three.module.js', '../vendor/three/build/three.module.js')
  .replaceAll('https://unpkg.com/three@0.160.0/examples/jsm/', '../vendor/three/examples/jsm/');
writeFileSync(join(out, 'about', 'index.html'), about);
// the app inside the page's phone: this same app, with its saving swapped for a pretend memory,
// so nobody's real rooms are read or changed there
mkdirSync(join(out, 'about', 'app'), { recursive: true });
writeFileSync(join(out, 'about', 'app', 'index.html'), html.replace('<head>', '<head>\n<base href="../../">\n' + readFileSync(join(root, 'about', 'pretend-memory.html'), 'utf8')));

console.log('www/ ready');
