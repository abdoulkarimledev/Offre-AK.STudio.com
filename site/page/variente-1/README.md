# AL Barka Business — SaaS vitrine premium

Site vitrine + tableau de bord administrateur, 100% HTML/CSS/JS vanilla (aucune librairie externe, hormis Google Fonts).

## Structure

```
/
├── index.html        Structure complète (site public + dashboard + modales)
├── style.css          Variables, composants, animations, thèmes, responsive
├── script.js           Store de données, rendu du site public, panier, animations, routage
├── dashboard.js        Logique du tableau de bord (CRUD produits, commandes, médiathèque…)
├── assets/
│   ├── images/         (dossier prévu pour vos visuels si vous passez à un hébergement réel)
│   └── videos/
└── data/
    ├── config.json     Configuration par défaut (référence, recopiée dans localStorage au 1er chargement)
    ├── products.json   Catalogue par défaut
    ├── orders.json     Vide au départ
    └── media.json       Vide au départ
```

## Lancer le site

Ouvrez simplement `index.html` dans un navigateur (double-clic, ou clic droit → "Ouvrir avec"). Aucun serveur n'est requis.

Pour un déploiement réel : déposez les 4 fichiers + le dossier `assets/` sur n'importe quel hébergement statique (Netlify, Vercel, GitHub Pages, OVH, etc.).

## Accès au tableau de bord

Cliquez sur l'icône 👤 dans l'en-tête (ou "Espace administrateur" en pied de page).

- Mot de passe par défaut : `abakar2026`
- Modifiable depuis l'onglet **Configuration** du tableau de bord.

## Choix technique important : stockage des données

Le cahier des charges demandait à la fois une persistance via fichiers JSON réécrits par le serveur **et** un stockage simulé via `localStorage` avec export/import. Un site 100% statique (sans backend Node/PHP) ne peut pas écrire de vrais fichiers sur le disque du visiteur — c'est une limite du navigateur, pas du code.

J'ai donc retenu l'option explicitement prévue dans les contraintes finales : **toutes les données (configuration, produits, commandes, médiathèque) sont stockées dans `localStorage`**, propre à chaque navigateur/appareil. Les fichiers `data/*.json` sont fournis comme **données de référence/seed** (utiles si vous branchez un vrai backend plus tard) et comme **format d'export**.

Conséquences pratiques à connaître :

- **Les données ne sont pas partagées entre appareils.** Ce que vous configurez sur votre ordinateur n'apparaît pas automatiquement sur votre téléphone. Utilisez **Exporter** (dashboard → barre supérieure) pour télécharger un fichier `.json`, puis **Importer** ce même fichier sur un autre appareil pour synchroniser.
- **Limite de stockage du navigateur (~5-10 Mo).** Les images/vidéos sont converties en base64 et stockées telles quelles. Une poignée de photos compressées passera sans problème ; plusieurs vidéos sature rapidement le quota. Le dashboard affiche un message clair si l'enregistrement échoue plutôt que de planter silencieusement.
- **Si vous videz le cache / changez de navigateur**, les données locales sont perdues — pensez à exporter régulièrement.

**Pour une vraie mise en production multi-appareils**, l'étape naturelle suivante est de remplacer les fonctions du module `Store` (en haut de `script.js`) par des appels `fetch` vers une petite API (Node/Express, PHP, ou un backend-as-a-service type Supabase/Firebase) qui lira/écrira les fichiers JSON ou une base de données côté serveur. La structure du code a été pensée pour que ce remplacement soit localisé : tout le reste de l'application (rendu, panier, dashboard) appelle uniquement les méthodes `Store.getX()` / `Store.setX()`, jamais `localStorage` directement.

## Fonctionnalités livrées

- **Configuration dynamique** : nom, slogan, logo texte, WhatsApp, email, adresse, mot de passe admin, couleurs, textes de la page d'accueil — appliqués en direct sur le site.
- **Catalogue produits** : ajout/édition/suppression, image (upload avec aperçu), prix, stock, catégorie, mise en avant ; filtres par catégorie sur le site public.
- **Panier & commandes** : ajout au panier, tunnel de commande, message WhatsApp pré-rempli envoyé au numéro configuré, historique des commandes avec statut (en attente / livrée), nettoyage des commandes livrées.
- **Médiathèque** : glisser-déposer ou sélecteur de fichier, images (5 Mo max) et vidéos (50 Mo max), galerie séparée, suppression, alimentation automatique de la section "Lookbook" du site public.
- **Thème adaptatif** : détection automatique Boutique de luxe / Beauty Studio / Fashion House selon les catégories de produits saisies, avec possibilité de forcer un thème manuellement et aperçu en direct.
- **Animations cinématiques** : reveal au scroll (IntersectionObserver), parallax (requestAnimationFrame), effet de frappe sur le titre principal, grain overlay permanent, transitions fluides, loader d'entrée.
- **Accessibilité** : labels ARIA sur les contrôles interactifs, navigation au clavier sur les zones de dépôt, focus visible, respect de `prefers-reduced-motion`.
- **Export / Import JSON** : sauvegarde complète téléchargeable, réimportable pour synchroniser un autre appareil ou faire une sauvegarde de sécurité.

## Limites connues / pistes d'évolution

- Pas de vrai backend : voir la section stockage ci-dessus.
- Le numéro WhatsApp et l'email sont des liens directs (`wa.me`, `mailto:`) ; aucun envoi de notification serveur n'est effectué.
- La détection automatique du thème se base sur des libellés de catégorie en français (Tissu, Model Homme/Femme/Enfant, Parfum, Cosmétique, Chaussure, Accessoire) — adaptez `THEME_RULES` dans `script.js` si vous utilisez d'autres intitulés.
