# Hiérarchie RACINE — 7 décembre 2026

Base de production inspectée : 2ddf8d5, après 4de7f34 (mesure/consentement) et 5604318 (refonte). Modification ciblée sur la branche main existante, sans nouveau site.

Spotify : pleine largeur, #1ED760, texte noir, logo officiel noir téléchargé sans modification depuis https://storage.googleapis.com/pr-newsroom-wp/1/2023/05/Spotify_Primary_Logo_RGB_Black.png (source : https://newsroom.spotify.com/media-kit/logo-and-brand-assets/).
Avant-sortie : aucune destination configurée ou inventée, aucun lien de plateforme actif. Mention « Disponible le 12 décembre ». Quand le lien validé sera ajouté, libellé « Écouter sur Spotify » et rappel caché jusqu’à la fin de l’extrait, placement preview_end. Aucune activation automatique à une date sans lien validé.
Apple Music, Deezer, YouTube Music : une ligne monochrome, zones d’au moins 48 px. Lecteur après séparateur, icône Play 44 px, libellé et progression conservés.

Contrôles locaux : 26 groupes unitaires Racine, 11 groupes statiques, 11 scénarios CORRIDA et son contrôle structurel réussis. Tests Chrome à 360/375/390/430/768/1440 px : aucune largeur débordante, rangée secondaire alignée, Spotify pleine largeur, aucun CTA actif, bandeau sans recouvrement. Captures mobile/desktop inspectées. Lecture réelle, pause, refus sans chargement de fournisseurs, aucune erreur JavaScript. Le délai de lecture initial de 2,5 s était insuffisant dans un premier essai ; attente de progression effective réussie.

CORRIDA, contenu SEO/GEO, configuration des liens, propriété G-YKZ3LHVF9N, module de mesure partagé, GTM et Meta sont inchangés. Les tests vérifient la production des événements, la destination GA4 dédiée et la déduplication, pas la réception dans GA4 DebugView/Meta Test Events. Aucun vrai deep link musical ne peut être vérifié avant réception des destinations.
