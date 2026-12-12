// Informations propres à RACINE uniquement. Ne jamais réutiliser le lien CORRIDA.
export const racine = {
  // Only add a destination after checking that it is RACINE by VRTG.
  // Empty destinations render as honest, non-interactive pre-release states.
  streamingLinks: {
    spotify: 'https://open.spotify.com/album/6LOdCvS0Vl4waSir7ldgbM',
    apple_music: 'https://geo.music.apple.com/us/album/racine-single/6840430298?app=music&ls=1',
    deezer: 'https://www.deezer.com/album/1157889561',
    amazon_music: 'https://music.amazon.com/albums/B0HT7MF5RL?ref=dm_ff_amazonmusic_3p'
  },
  releaseDate: null,
  isrc: null,
  duration: null, // ISO 8601 duration of the full recording, once confirmed.
  verifiedArtistProfiles: [],
  additionalCredits: [], // {role, name}, only confirmed credits.
  previewFile: 'preview-40s.mp3',
  previewStartSeconds: 0,
  previewSeconds: 40,
  landrUrl: '',
  landrVerifiedTrack: '', // 'racine' après vérification du titre sur LANDR
  fullTrackFile: 'RACINE.mp3', // Nom du MP3 intégral dans ce dossier, jamais un extrait
  librarySaveVerified: false, // Confirmer le bénéfice réel sur LANDR
  // Plateformes dont la pré-sauvegarde a été vérifiée sur cette page LANDR.
  // Chaque entrée : {id:'spotify'|'apple-music'|'deezer'|'youtube-music',
  // logoFile:'spotify-official.svg', officialSource:'https://…'}.
  // Utiliser uniquement un SVG officiel, sans modifier ses proportions ou couleurs.
  presavePlatforms: []
};

// RACINE utilise les pages d'album du single. Seuls les liens configurés
// pour ce titre et cette plateforme peuvent déclencher une conversion.
const albumPatterns = {
  spotify: /^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]{22}$/,
  apple_music: /^https:\/\/geo\.music\.apple\.com\/[a-z]{2}\/album\/[^/]+\/\d+$/,
  deezer: /^https:\/\/www\.deezer\.com\/album\/\d+$/,
  amazon_music: /^https:\/\/music\.amazon\.com\/albums\/[A-Z0-9]{10}$/
};

export function streamingDestination(link) {
  const platform = link.dataset.platform;
  if (!Object.hasOwn(albumPatterns, platform) || link.href !== racine.streamingLinks[platform]) return null;
  let url;
  try { url = new URL(link.href); } catch { return null; }
  if (url.username || url.password || !albumPatterns[platform].test(url.origin + url.pathname)) return null;
  return { platform, url: url.href };
}
