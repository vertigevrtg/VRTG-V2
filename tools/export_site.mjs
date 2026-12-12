// Only publish the public site; keep working files and legacy implementations local.
import { mkdir, copyFile, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { racine } from '../racine/config.mjs';
import { corrida } from '../corrida/config.mjs';
import { mediaFiles } from './build_creatures.mjs';
import './build_racine.mjs';
const root = resolve(import.meta.dirname, '..');
const corridaFiles = ['streaming-links.mjs', 'encre-corrida.webp', 'preview-40s.mp3', 'portrait.jpg', 'logos/spotify.svg', 'logos/deezer.svg', 'logos/youtubemusic.svg', 'logos/applemusic.svg', 'index.html', 'page.css', 'page.mjs', 'config.mjs', 'pochette-480.webp', 'pochette-960.webp'];
if (corrida.fullTrackFile) {
  if (!/^[\w-]+\.mp3$/i.test(corrida.fullTrackFile)) throw Error('Nom de fichier MP3 CORRIDA invalide');
  corridaFiles.push(corrida.fullTrackFile);
}
if (corrida.excerptFile) {
  if (!/^[\w-]+\.mp3$/i.test(corrida.excerptFile)) throw Error('Nom de fichier MP3 CORRIDA invalide');
  corridaFiles.push(corrida.excerptFile);
}
const racineFiles = ['logos/spotify-official.png', 'logos/amazonmusic.svg', 'logos/spotify.svg', 'logos/deezer.svg', 'logos/youtubemusic.svg', 'logos/applemusic.svg', 'index.html', 'page.css', 'page.mjs', 'config.mjs', 'pochette-480.webp', 'pochette-960.webp'];
racineFiles.push('content.mjs', 'preview-40s.mp3', 'hero-mobile.webp', 'hero-desktop.webp', 'og-racine.jpg',
  'fonts/archivo.woff2', 'fonts/inter.woff2', 'fonts/inter-medium.woff2', 'fonts/cormorant.woff2',
  'fonts/archivo-black-LICENSE.txt', 'fonts/inter-LICENSE.txt', 'fonts/cormorant-garamond-LICENSE.txt');
if (racine.fullTrackFile) {
  if (!/^[\w-]+\.mp3$/i.test(racine.fullTrackFile)) throw Error('Nom de fichier MP3 RACINE invalide');
  racineFiles.push(racine.fullTrackFile);
}
for (const platform of racine.presavePlatforms || []) {
  if (!/^[\w-]+\.svg$/.test(platform.logoFile)) throw Error('Nom de logo RACINE invalide');
  racineFiles.push(platform.logoFile);
}
const files = ['preview-corrida/index.html', 'preview-corrida/page.mjs', 'preview-corrida/Corrida_final.mp3', ...racineFiles.map(file => 'racine/' + file), ...corridaFiles.map(file => 'corrida/' + file), 'creatures/index.html','creatures/exposition.css','creatures/player.js', ...mediaFiles, 'index.html', 'frequences/index.html', 'fragments/index.html', '404.html', 'site.css', 'site.js', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'assets/hero-vrtg.webp', 'assets/fragments-banner.webp', 'assets/cover-fragments.webp', ...['01','02','03'].map(n => `assets/cover-frequence-${n}.webp`), ...['01','02','03'].map(n => `assets/audio/fragment-${n}-final.mp3`), 'assets/audio/frequence-03.mp3'];
files.push('shared/release-measurement.mjs');
await rm(resolve(root, 'dist'), {recursive:true, force:true});
for (const file of files) {
  await mkdir(dirname(resolve(root, 'dist', file)), { recursive: true });
  await copyFile(resolve(root, file), resolve(root, 'dist', file));
}
for (const [source, target] of [['racine/RACINE.mp3','racine-audio.mp3'],['racine/pochette-480.webp','racine-cover.webp'],['corrida/pochette-480.webp','corrida-cover-480.webp'],['corrida/pochette-960.webp','corrida-cover-960.webp'],['corrida/config.mjs','config.mjs']]) await copyFile(resolve(root, source), resolve(root, 'dist/preview-corrida', target));
console.log(`Exported ${files.length} public files to dist.`);
