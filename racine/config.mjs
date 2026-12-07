// Informations propres à RACINE uniquement. Ne jamais réutiliser le lien CORRIDA.
export const racine = {
  // Only add a destination after checking that it is RACINE by VRTG.
  // Empty destinations render as honest, non-interactive pre-release states.
  streamingLinks: {spotify:'', apple_music:'', deezer:'', youtube_music:''},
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
