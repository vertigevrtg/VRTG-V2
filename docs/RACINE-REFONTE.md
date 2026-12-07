# RACINE — refonte du 6 décembre 2026

Statut : implémentation terminée et contrôles locaux réussis. Publication sur la page existante /racine explicitement demandée par l’utilisateur. Les vérifications navigateur et fournisseurs ci-dessous restent non exécutées. Aucun lien de streaming n’a été inventé.

## Résultat

- Nouveau hero responsive à partir de la pochette existante : source panoramique 21:9, source mobile 9:16, cadrage de présentation indépendant de ces ratios, fondu CSS. Sculpture, écorces et chardons conservés. Aucune image tierce ni nouvelle interprétation générée.
- Palette demandée, Archivo Black / Inter / Cormorant Garamond. Quatre fichiers WOFF2 locaux, environ 90 Ko au total, licences OFL conservées. Pas de requête Google Fonts.
- Plateformes prioritaires en grille 2 × 2, zones de 52 px au minimum. Les quatre destinations sont actuellement absentes de la configuration validée : les tuiles sont donc des états « Bientôt » non cliquables. Les logos de l’implémentation CORRIDA sont réutilisés. Leur provenance officielle n’a pas été vérifiée de nouveau.
- Extrait MP3 autonome de 40 s, issu du début du fichier RACINE.mp3 déjà fourni. Pas de préchargement, pas d’autoplay, lecteur natif sans JavaScript. Choix du passage à confirmer éditorialement si un autre extrait est souhaité.
- Section d’origine claire avec la pochette officielle. Le texte éditorial décrit les images et thèmes des paroles, sans anecdote biographique ou crédit technique inventé.
- Paroles intégrales reçues de l’artiste le 6 décembre, rendues dans le HTML et un volet details accessible. Orthographe et formulations conservées, y compris « e tournoi » ; seuls les espaces de fin de ligne ont été normalisés.
- Carte CORRIDA, crédits factuels, partage natif ou copie du lien, confidentialité et modification des choix.
- Consentement placé dans une ligne dédiée au bas du viewport. Le contenu dispose de son propre espace défilable : les préférences réduisent cet espace sans recouvrir les liens ou le lecteur. Acceptation et refus de même importance visuelle.

## Sources et informations manquantes

Sources : brief de l’artiste, paroles envoyées dans cette conversation, racine/RACINE.mp3, pochette déjà présente, description VRTG de CORRIDA. La collection existante contient aussi un extrait de la dernière ligne de RACINE.

À renseigner uniquement après validation dans racine/config.mjs :

- Liens HTTPS définitifs Spotify, Apple Music, Deezer et YouTube Music.
- Date de sortie, ISRC, durée officielle, profils d’artiste vérifiés et éventuels crédits complémentaires.

Les crédits publics se limitent à VRTG, paroles et interprétation, langue française. Aucun album, compositeur, producteur, mixeur ou date de sortie n’est inventé. Aucun écran LANDR intermédiaire n’est ajouté. Les liens HTTPS natifs des plateformes sont retenus lorsqu’ils seront fournis ; leur ouverture dans l’application dépendra du navigateur, de l’installation et du système. Aucun fonctionnement en application n’a été vérifié.

## Mesure : décision et écart au brief

L’audit conservé dans docs/corrida-v2-gtm-audit.json indique que GTM-P9FQ5WV2 cible G-0HZ6HPJFMT. CORRIDA utilise déjà un adaptateur direct vers G-J7VT42778D et le pixel 1316138754003544, sans charger GTM.

RACINE reprend ce mode direct, les mêmes identifiants et les mêmes mécanismes de consentement. Le conteneur GTM est référencé dans la configuration de mesure, mais n’est pas chargé en parallèle. Charger ce conteneur sans corriger sa destination serait contraire aux exigences de bonne propriété et d’absence de doublons. L’état publié actuel du conteneur n’a pas pu être réaudité : accès réseau et navigateur indisponibles. Réactiver GTM demandera de vérifier/corriger ses balises puis de désactiver la livraison directe correspondante.

Les contrôles et fonctions de consentement de CORRIDA sont repris dans shared/release-measurement.mjs, désormais paramétrables. CORRIDA n’a pas été modifiée pour importer ce module. Le validateur des destinations et les logos sont réellement partagés par import/référence. Un choix de consentement antérieur limité à CORRIDA n’est pas étendu silencieusement à RACINE.

| Interaction | Événement livré | Paramètres principaux |
| --- | --- | --- |
| Clic plateforme | streaming_click | track_name: racine, platform, placement, destination_url, page_path, UTM |
| Démarrage réel de l’extrait | audio_play | listened_seconds, track_name, page_path |
| Écoute cumulée à 25/50/75/100 % | audio_progress | audio_progress, listened_seconds |
| Fin après écoute réelle | audio_complete | listened_seconds |
| Ouverture des paroles | lyrics_expand | track_name, page_path |
| Clic Partager | share_click | method, track_name, page_path |

streaming_click est le nom existant de CORRIDA. Aucun alias platform_click n’est envoyé, pour éviter de comptabiliser une interaction deux fois. La conversion représente un clic sortant, jamais un stream confirmé. L’acceptation d’un fournisseur n’autorise pas l’autre. Les événements précédant l’accord ne sont pas rejoués.

GA4 utilise transport_type: beacon ; Meta utilise sa file native. Les liens restent natifs, s’ouvrent dans un nouvel onglet et ne sont pas retardés artificiellement. Cela constitue une livraison de bonne foi, pas une garantie de réception sous blocage réseau, navigateur ou fermeture d’application.

## SEO et données structurées

HTML généré au build, un H1, langue fr, métadonnées et image Open Graph propres au titre. Canonique demandée : https://vrtgmusic.ca/racine ; sitemap mis à jour pour cette page. Les autres pages conservent leur canonique existante avec www.

Graphe WebPage → MusicRecording → MusicComposition, lié à l’artiste solo Person. Le même identifiant permanent d’artiste que CORRIDA est conservé. CORRIDA utilise encore le type MusicGroup : pas de modification de cette page dans cette intervention. Les valeurs non confirmées sont omises. La durée de l’extrait n’est jamais présentée comme celle du morceau.

À vérifier sur le CDN avant production : réponses HTTP, éventuelle redirection entre domaine nu et www, canonique effectivement servie, sitemap multi-hôte et absence d’en-tête X-Robots-Tag noindex. Si le domaine nu redirige vers www, il faudra aligner canonique et sitemap sur le domaine final ou corriger la configuration d’hébergement. La consigne de canonique exacte a été respectée dans les fichiers, mais le routage du domaine n’a pas été validé en direct.

## Tests réellement exécutés

- node tools/export_site.mjs : construction réussie, 67 fichiers publics exportés.
- node tools/test_racine.mjs : 17 groupes réussis. Mocks/VM : refus, blocage de l’accès aux cookies par le navigateur, consentements séparés, expiration, retrait, synchronisation inter-onglets, absence de replay, déduplication, mesure de lecture réelle, pause/seek/stall, vitesse, fin, partage, paroles, URL invalides et prévisualisation sans fournisseurs.
- python3 tools/check_racine.py : 11 groupes réussis. Les six pages ont un H1, métadonnées de base et liens/ancres/assets valides. RACINE : état avant-sortie, paroles statiques, graphes JSON-LD reliés, sitemap, robots, modules, signatures WOFF2 et budgets de ressources. Six contrastes textuels calculés de 6,19:1 à 15,65:1.
- node tools/test_corrida_v2.mjs : 11 groupes existants réussis.
- python3 tools/check_corrida.py : contrôle existant réussi, y compris huit liens, paroles, audio de repli et données structurées.
- node --check sur les trois modules modifiés/créés : réussi.
- Empreintes SHA-256 de 20 fichiers CORRIDA, accueil et scripts/styles existants : identiques avant/après. Les JS/CSS de CORRIDA correspondent aussi au commit de production 08b24d193d81658b86768e5bb1087cb73342ab65.
- tools/check_content.py, ancien vérificateur général : échec sur le lien existant /corrida, absent de sa table de quatre routes. Ce script attend aussi un ancien inventaire audio. Il n’a pas été modifié ; le nouveau contrôle couvre les six pages et le contrôle propre à CORRIDA passe.

Les tests VM vérifient les appels/queues produits par notre code, pas la réception chez Google/Meta. Les calculs de contraste ne remplacent pas un audit complet d’accessibilité.

## Vérifications non exécutées / blocages

- Rendu réel à 360, 375, 390, 430 px, tablette et desktop : NON EXÉCUTÉ. Le serveur local est bloqué par EPERM et le contrôle du navigateur n’est pas autorisé. Un aperçu autonome multi-largeurs a été construit, sans pouvoir l’ouvrir ou constater ses résultats.
- Lecture/décodage effectif dans le navigateur, clavier, focus, partage système, consentement personnalisé et réduction des mouvements : NON VÉRIFIÉS dans un navigateur. La durée de l’extrait et les formats sont contrôlés séparément.
- Facebook/Instagram intégrés, iOS et Android, navigation depuis une vraie publicité : NON EXÉCUTÉS.
- URL de streaming et ouverture d’application : BLOQUÉES par l’absence de destinations validées ; aucune tuile ne simule un lien.
- Meta Test Events, GTM Preview, GA4 DebugView, réception unique, conversion personnalisée et campagne : NON EXÉCUTÉS, tableaux de bord inaccessibles. À configurer/vérifier : événement streaming_click, paramètre track_name = racine, chemin /racine, même pixel. Vérifier aussi que la conversion CORRIDA n’est pas filtrée uniquement sur /corrida ou track_name = CORRIDA.
- Schema Markup Validator : NON EXÉCUTÉ. JSON valide et références internes contrôlées localement, sans validation externe du vocabulaire Schema.org.
- Core Web Vitals : aucune donnée terrain ni mesure laboratoire. LCP ≤ 2,5 s, CLS ≤ 0,1 et INP ≤ 200 ms restent des objectifs, pas des résultats.

## Reproduction et passage à la sortie

1. Compléter uniquement les destinations et informations vérifiées dans racine/config.mjs. Ne jamais y copier les URL de CORRIDA.
2. node tools/export_site.mjs ; node tools/test_racine.mjs ; python3 tools/check_racine.py ; node tools/test_corrida_v2.mjs ; python3 tools/check_corrida.py.
3. Exécuter les vérifications navigateur et tableaux de bord ci-dessus sur une prévisualisation. Le contrôle statique accepte aussi les destinations vérifiées lorsqu’elles remplacent les états avant-sortie.
4. Valider les redirections de domaine et la cohérence canonique/sitemap, puis publier en production et contrôler les réponses publiques.

Aucune modification de la page CORRIDA, de l’accueil, de leurs données ou de leurs assets.

## Livraison et accès

L’utilisateur a explicitement demandé la mise en ligne en remplacement de la page existante https://vrtgmusic.ca/racine. Les liens de plateformes seront fournis ultérieurement ; l’état avant-sortie est conservé. La publication cible main du dépôt de production existant vertigevrtg/VRTG-V2, avec conservation de tous les autres fichiers du dépôt.

Le fichier preview-local.html autonome reste un outil de relecture local, exclu de l’export public. Il inclut les ressources en données intégrées et désactive la livraison réelle aux fournisseurs. Il ne constitue pas un test navigateur exécuté.
