// Generate indexable HTML; no client rendering is required for content or links.
import {writeFile} from 'node:fs/promises';
import {racine} from '../racine/config.mjs';
import {lyrics, excerpt} from '../racine/content.mjs';
import {streamingDestination} from '../corrida/streaming-links.mjs';
export const platforms = [
  ['spotify','Spotify','spotify.svg'],['apple_music','Apple Music','applemusic.svg'],
  ['deezer','Deezer','deezer.svg'],['youtube_music','YouTube Music','youtubemusic.svg']
];
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const canonical = 'https://vrtgmusic.ca/racine';
// Retain CORRIDA's permanent artist identity even though this page uses bare domain.
const artistId = 'https://www.vrtgmusic.ca/#artist';
const title = 'RACINE – VRTG | Paroles et écoute | Rap alternatif';
const description = 'Découvrez RACINE de VRTG, un morceau de rap alternatif francophone explorant la colère et le deuil. Écoutez le titre, découvrez ses paroles et son univers artistique.';
const available = platforms.filter(([id]) => racine.streamingLinks[id]);
for (const [id] of available) {
  if (!streamingDestination({dataset:{platform:id},href:racine.streamingLinks[id]})) throw Error(`Lien ${id} invalide`);
  if (racine.streamingLinks[id].includes('5kDvLDSBbMkZurIQkcBvCD')) throw Error('Lien CORRIDA interdit pour RACINE');
}
const platformHTML = platforms.map(([id,name,logo]) => {
  const primary = id === 'spotify';
  const label = primary && racine.streamingLinks[id] ? 'Écouter RACINE sur Spotify' : name;
  const inner = `<img src="${primary?'/racine/logos/spotify-official.png':'/corrida/logos/'+logo}" width="${primary?28:20}" height="${primary?28:20}" alt=""><span>${label}</span>`;
  if (!racine.streamingLinks[id]) {
    const status = primary ? 'Disponible le 12 décembre' : 'Bientôt';
    return `<button type="button" class="${primary?'spotify-primary':'platform-secondary'} platform-unavailable" data-service="${id}" disabled>${inner}<span class="platform-status">${status}</span></button>`;
  }
  return `<a class="${primary?'spotify-primary':'platform-secondary'}" href="${escape(racine.streamingLinks[id])}" data-platform="${id}" data-placement="main" target="_blank" rel="noopener">${inner}<span class="sr-only"> — RACINE, nouvel onglet</span></a>`;
}).join('\n');
const streaming = `
            <nav class="streaming" aria-labelledby="platform-title">
              <h2 id="platform-title"${racine.streamingLinks.spotify ? ' class="sr-only"' : ''}>${racine.streamingLinks.spotify ? 'Écouter RACINE sur' : 'RACINE — bientôt sur'}</h2>
              <div class="platforms">${platformHTML}</div>
            </nav>`;
const endCTA = racine.streamingLinks.spotify
  ? `<a id="end-spotify" class="spotify-primary" hidden href="${escape(racine.streamingLinks.spotify)}" data-platform="spotify" data-placement="preview_end" target="_blank" rel="noopener"><img src="/racine/logos/spotify-official.png" width="28" height="28" alt=""><span>Écouter sur Spotify</span><span class="sr-only"> — RACINE, nouvel onglet</span></a>` : '';
const schema = {'@context':'https://schema.org','@graph':[
  {'@type':'WebPage','@id':canonical+'#webpage',url:canonical,name:title,description,inLanguage:'fr',mainEntity:{'@id':canonical+'#recording'},about:{'@id':artistId}},
  {'@type':'Person','@id':artistId,name:'VRTG',alternateName:'Vertige',url:'https://www.vrtgmusic.ca/',description:'VRTG (Vertige) est un artiste de rap alternatif francophone, nourri par la colère et la rage.',...(racine.verifiedArtistProfiles.length ? {sameAs:racine.verifiedArtistProfiles} : {})},
  {'@type':'MusicRecording','@id':canonical+'#recording',name:'RACINE',url:canonical,image:canonical+'/pochette-960.webp',byArtist:{'@id':artistId},recordingOf:{'@id':canonical+'#composition'},inLanguage:'fr',genre:'Rap alternatif francophone',...(available.length?{sameAs:available.map(([id])=>racine.streamingLinks[id])}:{}),...(racine.releaseDate?{datePublished:racine.releaseDate}:{}),...(racine.duration?{duration:racine.duration}:{}),...(racine.isrc?{isrcCode:racine.isrc}:{})},
  {'@type':'MusicComposition','@id':canonical+'#composition',name:'RACINE',inLanguage:'fr',lyricist:{'@id':artistId},lyrics:{'@type':'CreativeWork',inLanguage:'fr',text:lyrics}}
]};
const spotifyReminder = placement => {
  const label = '<img src="/racine/logos/spotify-official.png" width="28" height="28" alt=""><span>Écouter sur Spotify</span>';
  return racine.streamingLinks.spotify
    ? `<a class="spotify-primary spotify-reminder" href="${escape(racine.streamingLinks.spotify)}" data-platform="spotify" data-placement="${placement}" target="_blank" rel="noopener">${label}<span class="sr-only"> — RACINE, nouvel onglet</span></a>`
    : `<button type="button" class="spotify-primary spotify-reminder" disabled>${label}<span class="platform-status">Disponible le 12 décembre</span></button>`;
};
const lyricReminders = new Map([
  ['La foudre se fout de tout.', 'lyrics_after_foudre'],
  ['pour purifier les multiples reliques pourries.', 'lyrics_after_reliques']
]);
const stanzaHTML = lyrics.split('\n\n').map(stanza => {
  const reminder = [...lyricReminders].find(([line]) => stanza.endsWith(line));
  return `<p>${escape(stanza).replaceAll('\n','<br>')}</p>${reminder ? spotifyReminder(reminder[1]) : ''}`;
}).join('\n');
const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#0D0D0D">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:type" content="music.song">
  <meta property="og:title" content="RACINE — VRTG">
  <meta property="og:description" content="La colère prend racine. Écoute, paroles officielles et univers du morceau.">
  <meta property="og:url" content="${canonical}">
  <meta property="og:locale" content="fr_CA">
  <meta property="og:image" content="${canonical}/og-racine.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="La sculpture végétale de la pochette officielle de RACINE, par VRTG">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="RACINE — VRTG">
  <meta name="twitter:description" content="La colère prend racine. Écoute et paroles officielles.">
  <meta name="twitter:image" content="${canonical}/og-racine.jpg">
  <link rel="icon" href="/favicon.svg">
  <link rel="preload" href="/racine/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/racine/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/racine/page.css?v=7">
  <script type="module" src="/racine/page.mjs?v=5"></script>
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
</head>
<body>
  <div class="site-content" id="page-scroll">
    <a class="skip" href="#platform-title">Aller à l’écoute</a>
    <header class="site-header container"><a class="brand" href="/" aria-label="VRTG, accueil">VRTG</a><span class="genre">RAP ALTERNATIF</span></header>
    <main id="main">
      <section class="hero" aria-labelledby="title">
        <picture class="hero-image" aria-hidden="true">
          <source media="(min-width:768px)" srcset="/racine/hero-desktop.webp" type="image/webp" width="2240" height="960">
          <img src="/racine/hero-mobile.webp" width="720" height="1280" fetchpriority="high" alt="">
        </picture>
        <div class="hero-layout container">
          <div class="hero-copy">
            <p class="eyebrow"><span class="dash" aria-hidden="true"></span> LE DEUIL — II</p>
            <h1 id="title">RACINE</h1>
            <p class="subtitle">La colère prend racine.</p>
${streaming}
            <div class="player" id="excerpt-player" tabindex="-1" aria-label="Extrait de RACINE">
              <img class="player-cover" src="/racine/pochette-480.webp" width="480" height="480" alt="Pochette de RACINE" loading="lazy">
              <div class="player-body">
                <div id="controls" hidden>
                  <button id="play" type="button"><span class="play-icon" aria-hidden="true"></span><span id="play-label">Écouter l’extrait</span><span class="excerpt-duration">0:40</span></button>
                  <label class="sr-only" for="progress">Position dans l’extrait de RACINE</label>
                  <input id="progress" type="range" min="0" max="40" step="0.1" value="0" disabled>
                  <div class="times"><span id="elapsed">0:00</span><span>RACINE · VRTG</span></div>
                </div>
                <audio id="audio" controls preload="none" playsinline src="/racine/${racine.previewFile}" aria-label="Extrait de RACINE, 40 secondes"></audio>
                <p id="status" role="status" aria-live="polite"></p>
              </div>
            </div>
${endCTA}
          </div>
          <p class="hero-caption" aria-hidden="true">VRTG / RACINE<br><span>LE DEUIL — II</span></p>
        </div>
      </section>
      <section class="origin" aria-labelledby="origin-title">
        <div class="origin-layout container">
          <div><p class="eyebrow">01 — L’ORIGINE</p><h2 id="origin-title">La colère.<br>Jusqu’aux racines.</h2></div>
          <div class="origin-copy">
            <p class="lead">As-tu envie d'entendre à quoi ressemble la deuxième étape du deuil, celle de la colère ?</p>
            <p>En vieillissant, tu vas perdre des gens que tu aimes. Des amis, des proches, tes parents. Et ces pertes te font réaliser à quel point tu as besoin de t'enraciner dans ce qui reste : ta famille, tes amis, ceux que tu aimes. Sans eux, tu n'es qu'un esprit qui ne s'incarne pas sur Terre.</p>
            <p>RACINE, c'est ça. C'est une tempête, un deuil et l'insoutenable nécessité de retrouver, au plus profond de tes souvenirs, les racines qui ont fait de toi ce que tu es aujourd'hui.</p>
            <p>Si toi aussi, tu as déjà ressenti cette colère de ne rien pouvoir changer, cette rage face à l'absence de quelqu'un que tu aimes, alors on a probablement quelque chose en commun. C'est aussi pour toi que j'ai écrit ce morceau.</p>
            ${spotifyReminder('origin')}
          </div>
        </div>
      </section>
      <section class="lyrics-section container" aria-labelledby="lyrics-title"><div class="section-heading"><p class="eyebrow">02 — LES PAROLES</p><h2 id="lyrics-title">Au cœur<br>de RACINE.</h2></div>
        <div class="lyrics-body"><blockquote>« ${escape(excerpt)} »</blockquote><details class="lyrics" id="lyrics"><summary><span>Lire les paroles intégrales</span><span class="expand-icon" aria-hidden="true"></span></summary><div class="lyrics-text">${stanzaHTML}</div></details></div>
      </section>
      <section class="discover container" aria-labelledby="discover-title"><div><p class="eyebrow">03 — PROLONGER L’EXPÉRIENCE</p><h2 id="discover-title">La même tension.<br>Une autre forme.</h2><p>Retrouve la chimère qui traverse les dernières lignes de RACINE.</p></div><a class="track-card" href="/corrida"><img src="/corrida/pochette-480.webp" width="480" height="480" loading="lazy" alt="Pochette officielle de CORRIDA"><div><span class="eyebrow">VRTG — SINGLE</span><h3>CORRIDA</h3><span class="text-link">Découvrir le morceau <span aria-hidden="true">↗</span></span></div></a></section>
      <section class="credits container" id="credits" aria-labelledby="credits-title"><div><p class="eyebrow">LE MORCEAU</p><h2 id="credits-title">Crédits.</h2></div><dl><div><dt>Artiste</dt><dd>VRTG (Vertige)</dd></div><div><dt>Paroles et interprétation</dt><dd>VRTG</dd></div><div><dt>Langue</dt><dd>Français</dd></div>${racine.additionalCredits.map(c=>`<div><dt>${escape(c.role)}</dt><dd>${escape(c.name)}</dd></div>`).join('')}</dl></section>
    </main>
    <footer class="container"><a class="brand" href="/" aria-label="VRTG, accueil">VRTG</a><nav aria-label="Informations"><a href="#credits">Crédits</a><button type="button" id="share" hidden>Partager <span aria-hidden="true">↗</span></button><a href="#privacy">Confidentialité</a><button id="cookies" type="button" hidden>Cookies</button></nav><p id="share-status" role="status"></p></footer>
    <details id="privacy" class="container"><summary>Confidentialité de cette page</summary><p>Le lecteur et les liens fonctionnent sans cookies de mesure. Ton choix est conservé dans ce navigateur pendant 180 jours, pour RACINE.</p><p>Avec ton accord pour la mesure d’audience, Google Analytics reçoit la page visitée, les paramètres de campagne et les interactions. Avec ton accord publicitaire, Meta reçoit la visite et ces interactions pour mesurer les publicités VRTG. Les événements précédant ton accord ne sont jamais envoyés rétroactivement. Un clic vers une plateforme ne constitue pas un stream confirmé.</p><p>Le bouton « Cookies » permet de modifier ou de retirer tes accords sans interrompre l’écoute. Les polices sont hébergées sur ce site. Les plateformes musicales appliquent leurs propres règles quand tu les visites.</p><p><a href="https://policies.google.com/privacy">Confidentialité Google</a> · <a href="https://www.facebook.com/privacy/policy/">Confidentialité Meta</a></p></details>
  </div>
  <aside id="consent" aria-label="Préférences de confidentialité" hidden><div class="consent-main"><p>Des cookies pour mesurer l’audience et les publicités, avec ton accord. L’écoute reste libre.</p><div class="choices"><button type="button" id="reject">Tout refuser</button><button type="button" id="accept">Tout accepter</button><button type="button" id="customize" aria-expanded="false" aria-controls="preferences">Personnaliser</button></div></div><div id="preferences" hidden><label><input type="checkbox" id="analytics-choice"> Mesure d’audience (Google Analytics)</label><label><input type="checkbox" id="ads-choice"> Mesure publicitaire (Meta)</label><p>Aucun suivi sans ton accord. Tu peux changer ton choix depuis « Cookies ».</p><button type="button" id="save-consent">Enregistrer mes choix</button> <a href="#privacy">En savoir plus</a></div></aside>
</body>
</html>`;
await writeFile(new URL('../racine/index.html',import.meta.url), html);
console.log(`RACINE: HTML generated, ${available.length} verified platform links, ${lyrics.split('\n').length} lines of official lyrics.`);
