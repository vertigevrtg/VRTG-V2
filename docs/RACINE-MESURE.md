# RACINE — mesure et surveillance

## État de cette intervention

Page existante : https://www.vrtgmusic.ca/racine.

| Service | Identifiant | État |
| --- | --- | --- |
| Google Analytics 4 | G-J7VT42778D | Conservé, confirmé par Antoine |
| Meta Pixel | 1316138754003544 | Conservé |
| Google Tag Manager | GTM-MRXZGHW3 | Fourni par Antoine ; audit et publication en attente de connexion Google |

La livraison reste directe et unique pour GA4 et Meta. Aucun nouveau conteneur n'est chargé en parallèle. Le code fourni charge un conteneur GTM ; il n'initialise pas à lui seul la propriété GA4. Son script public n'a pas pu être inspecté : résolution réseau indisponible dans le terminal, requête bloquée dans le navigateur. L'interface Tag Manager demande une connexion Google. Les réceptions GA4/Meta, les réglages administratifs et les conversions ne sont donc pas validés par cette intervention.

## Événements implémentés

| Événement | Définition | Usage |
| --- | --- | --- |
| page_view / PageView | Une visite par document et par fournisseur autorisé | Dénominateur du parcours ; track_name = racine |
| audio_play | Première progression réelle du lecteur | Activation de l'extrait |
| audio_progress | Écoute cumulée de 25, 50, 75 et 100 % ; audio_progress contient le pourcentage | Rétention ; 10, 20, 30 et 40 secondes à vitesse normale |
| audio_complete | Extrait réellement écouté en entier | Qualité de l'écoute |
| audio_pause / audio_resume | Pause/reprise après lecture | Comprendre les interruptions |
| audio_seek | Déplacement du curseur, sans ajouter d'écoute | Comprendre l'utilisation du lecteur |
| audio_error | Échec du lecteur, code numérique, une fois par tentative | Repérer les problèmes techniques |
| streaming_click | Clic sur une destination RACINE HTTPS vérifiée | Conversion principale, dès que les liens seront fournis |
| scroll_depth | 25, 50, 75 et 90 % du défilement interne | Profondeur de lecture |
| section_view | Première entrée visible d'une section dans le conteneur défilant | Sections consultées |
| lyrics_expand | Ouverture des paroles | Intérêt éditorial |
| share_click | Intention de partager | Début du partage |
| share_success | Retour réussi de l'interface système ou copie réussie | Partage/copie réalisé ; aucune garantie de publication par le destinataire |

Les événements de progression, de fin et de section sont dédupliqués par document. Les clics plateforme répétés dans la même seconde sont filtrés par plateforme. Un event_id relie la livraison GA4 et Meta d'une même interaction ; ce n'est pas un identifiant de personne. Le temps en pause, en attente réseau et les sauts dans l'audio ne sont pas comptés comme de l'écoute.

Les tuiles « Bientôt » restent non interactives et ne produisent aucun streaming_click. Un clic ne prouve jamais une écoute dans Spotify, Apple Music, Deezer ou YouTube Music.

## Consentement et attribution

GA4 nécessite l'accord audience ; Meta nécessite l'accord publicité. Aucun fournisseur n'est chargé avant l'accord correspondant. Les événements passés ne sont pas rejoués à l'acceptation. Le refus et le retrait n'interrompent pas le lecteur. Les événements locaux portent analytics_consent et ads_consent : un futur consommateur GTM devra respecter ces champs, même si le conteneur est déjà chargé.

UTM pris en charge : utm_source, utm_medium, utm_campaign, utm_content, utm_term, utm_id et utm_source_platform. Ils sont limités à 100 caractères chacun. Pour GA4, page_location conserve ces seuls paramètres et retire le fragment ; page_referrer est limité à l'origine. Ces protections concernent les envois GA4 de cet adaptateur, pas le comportement interne de chaque plateforme tierce. Aucune persistance supplémentaire de campagne ni aucun rapprochement individuel n'est ajouté.

Convention Meta conservée : utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}.

## Diagnostic reproductible

Dans la console navigateur : window.vrtgMeasurement.status(). Le résultat indique les identifiants, le mode direct, l'environnement, les consentements courants, l'état des scripts et les compteurs. Les 50 dernières interactions sont conservées uniquement en mémoire, sans leurs paramètres de campagne.

États des scripts : not_requested, requested, loaded, error. « loaded » prouve seulement le chargement du script. Les compteurs ga4Queued/metaQueued indiquent une mise en file, jamais une réception confirmée. Le mode DebugView GA4 est demandé explicitement avec https://www.vrtgmusic.ca/racine?vrtg_debug=1 après accord audience. Ce paramètre de diagnostic n'est pas conservé dans page_location.

## Configuration à terminer dans les comptes

1. Ouvrir GTM-MRXZGHW3 et vérifier les balises, déclencheurs, destinations, version publiée et consentements. Exporter la version existante avant modification.
2. Désigner un seul responsable de livraison par fournisseur. Si GA4/Meta passent dans GTM, remplacer les appels directs correspondants dans le module et tester ce changement avant publication. Changer la valeur descriptive delivery ne réalise pas cette migration.
3. Utiliser uniquement les événements nommés ci-dessus avec leurs paramètres de l'événement courant. Ne pas créer un second déclenchement streaming_click sur « tous les clics » ni utiliser des paramètres résiduels d'un événement précédent.
4. Configurer les API de consentement GTM (setDefaultConsentState/updateConsentState), avec les deux finalités indépendantes et le retrait pris en compte avant les événements suivants. Ne pas substituer un simple appel gtag de consentement à ces API pour une implémentation native GTM.
5. Dans GA4, déclarer les dimensions événementielles track_name, platform, placement, audio_progress, section_id, scroll_percent, measurement_version et error_code selon les besoins du rapport. Déclarer listened_seconds comme métrique personnalisée si nécessaire. Ne pas déclarer event_id comme dimension de rapport.
6. Marquer streaming_click comme événement clé. Vérifier la mesure améliorée et les balises existantes pour éviter des pages vues automatiques et des conversions redondantes.
7. Dans Meta, vérifier le domaine et la réception dans « Tester les événements ». Vérifier/créer la conversion personnalisée streaming_click avec track_name = racine et /racine, sur le pixel existant. Ne pas modifier les campagnes avant la sortie et la validation des liens.
8. Vérifier GA4 Temps réel et DebugView, Meta Test Events et Tag Assistant : refus, audience seule, publicité seule, accord total, retrait, rechargement, clic unique. Les tests de clic avant sortie utilisent un environnement de test et ne modifient pas les liens publics.

Documentation primaire : https://developers.google.com/tag-platform/security/guides/consent et https://support.google.com/tagmanager/answer/14842164.

## Rapport et surveillance à mettre en place après réception vérifiée

Filtrer GA4 sur /racine et track_name = racine ; ventiler par campagne, publicité, appareil et plateforme. Les indicateurs suivants sont une spécification de rapport, pas un tableau de bord déjà créé.

| Indicateur | Calcul / source | Décision |
| --- | --- | --- |
| Visites mesurées | Sessions GA4, avec accord audience | Volume attribuable aux campagnes |
| Activation de l'extrait | Sessions avec audio_play / sessions | Efficacité du premier écran |
| Rétention à 30 s | Sessions avec audio_progress = 75 / sessions avec audio_play | Qualité de l'écoute, à vitesse normale |
| Taux de clic plateforme | Sessions avec streaming_click / sessions | Conversion principale après sortie |
| Coût par clic plateforme | Dépense Meta / conversions attribuées Meta | Arbitrage publicitaire ; fenêtres d'attribution à documenter |
| Erreurs lecteur | Sessions avec audio_error / sessions | Incident technique |

Mettre une alerte de disponibilité pour /racine et l'extrait, puis une alerte sur une chute inhabituelle d'événements consentis après établissement d'une référence de trafic. Les alertes et rapports automatiques ne sont pas activés : aucun accès aux comptes de mesure n'est encore authentifié. Une absence d'événements avec peu de trafic ou avant la sortie ne constitue pas en elle-même une panne.

Le suivi ne peut pas couvrir les visiteurs ayant refusé les mesures, les bloqueurs, ni les écoutes réalisées à l'intérieur des plateformes. Les chiffres Meta, GA4 et Spotify ne partagent pas le même périmètre ni les mêmes règles d'attribution.

## Validation locale

25 groupes de tests RACINE : consentements séparés, retrait, absence de replay, déduplication, temps réellement écouté, pause/seek/stall/vitesse, erreurs et reprise, attribution des pages vues, URL GA4 filtrées, mode debug explicite, défilement interne, sections, diagnostic borné et partage annulé/réussi. Export statique : 11 groupes réussis. Régression CORRIDA : 11 groupes réussis. Les tests VM ne prouvent pas la réception par les fournisseurs.
