# Planning — avancement du gros œuvre

Documentation fonctionnelle et technique de la page actuelle de suivi de l’avancement du gros œuvre.

## 1. Objectif et périmètre

La page permet à l’utilisateur de configurer son propre référentiel d’ouvrages pour un chantier, puis d’enregistrer l’avancement quotidien :

```text
Chantier
└── Catégories créées par l’utilisateur (ex. « Fondation »)
    └── Ouvrages créés par l’utilisateur (ex. « Verticaux SS1 »)
        └── Saisies datées : prévu, réalisé, commentaire
```

Les catégories et les ouvrages ne sont pas préremplis. L’utilisateur peut les créer, modifier et supprimer. L’écran comporte une synthèse par unité, une synthèse par catégorie, un tableau des ouvrages et une modale d’historique par ouvrage.

La vue séparée « Tableau Excel » a été retirée. Le bouton d’export reste disponible : il télécharge un CSV lisible par Excel.

## 2. Route et accès

### Route frontend

```text
/dashboard/:id/planning-gros-oeuvre
```

- `:id` est l’identifiant UUID du chantier.
- La route est déclarée dans [`src/App.tsx`](../src/App.tsx).
- Elle est protégée par le composant `ProtectedRoute`.
- Le lien « Planning gros œuvre » est dans la navigation chantier [`src/Components/Dashboard/SiteSectionNav.tsx`](../src/Components/Dashboard/SiteSectionNav.tsx).
- L’implémentation de la page est [`src/Pages/Worksites/PlanningGrosOeuvre.tsx`](../src/Pages/Worksites/PlanningGrosOeuvre.tsx). Le composant React exporté s’appelle `GrossWorkProgressPage`.

### Authentification et rôles

Les appels au backend incluent le JWT stocké dans `localStorage` sous la clé `access_token`, dans l’en-tête `Authorization: Bearer …`.

L’API des tables génériques accepte les rôles `ADMIN`, `CHEF_PROJET` et `CONDUCTEUR_TRAVAUX`. La lecture/création de table vérifie également l’organisation et l’accès au chantier. Les opérations sur les lignes vérifient que l’utilisateur a accès au chantier auquel appartient la table.

## 3. Parcours utilisateur

### 3.1 Chargement initial

À l’ouverture de la page, trois ressources sont chargées en parallèle :

1. les informations du chantier avec `siteService.getSite(id)` ;
2. le catalogue avec `grossWorkCatalogService.list(id)` ;
3. les saisies avec `grossWorkProgressService.list(id)`.

Les services créent automatiquement leur table générique si elle n’existe pas encore. Le chargement affiche un état d’attente. En cas d’erreur API, une alerte est visible et le bouton « Réessayer » relance le chargement du catalogue et des saisies.

### 3.2 Créer une catégorie

Cliquer sur « Ajouter une catégorie », saisir son nom (par exemple « Fondation »), puis enregistrer. Les noms identiques après suppression des espaces périphériques et comparaison sans distinction de casse sont refusés côté frontend.

Une catégorie sans ouvrage peut être supprimée. La suppression est refusée tant qu’elle contient des ouvrages. Un ouvrage existant peut être déplacé dans une autre catégorie depuis son formulaire de modification.

### 3.3 Créer ou modifier un ouvrage

Un ouvrage appartient à une catégorie et contient :

- un nom, par exemple « Verticaux SS1 » ;
- une unité parmi `ml`, `m²` et `U` ;
- une quantité totale prévue, supérieure ou égale à zéro.

Les noms d’ouvrages sont uniques dans une catégorie, selon une vérification frontend sans distinction de casse. Lors d’une modification, l’ouvrage peut être déplacé vers une autre catégorie. Son identifiant reste inchangé, donc ses saisies d’avancement restent associées.

### 3.4 Saisir le réel

La saisie est accessible depuis l’action en haut de page ou depuis le détail d’un ouvrage. Elle contient :

- la catégorie et l’ouvrage ;
- la date, choisie avec le sélecteur de date natif ;
- la quantité planifiée à cette date ;
- la quantité réalisée, facultative ;
- un commentaire facultatif ;
- l’écart calculé automatiquement lorsque le prévu et le réalisé sont renseignés.

Une seule saisie par ouvrage et par date est autorisée par la vérification frontend. Pour changer la valeur de cette date, il faut modifier la saisie existante. Le backend générique n’impose pas cette unicité.

### 3.5 Consulter le détail

Cliquer sur le nom d’un ouvrage ou sur son chevron ouvre une modale avec :

- le nom de la catégorie et de l’ouvrage ;
- le réalisé cumulé, le total prévu, le reste à faire et le pourcentage d’avancement ;
- l’historique journalier, trié du plus récent au plus ancien ;
- les actions de modification, suppression et ajout d’une saisie.

La suppression d’une saisie demande confirmation.

### 3.6 Supprimer un ouvrage ou une catégorie

La suppression d’un ouvrage demande confirmation. Si des saisies existent, elles sont également supprimées. Les suppressions de ces lignes sont lancées avant la suppression de l’ouvrage. Si une opération échoue, la page affiche l’erreur et tente de recharger les données.

La suppression d’une catégorie est permise uniquement lorsqu’elle ne contient plus d’ouvrages.

## 4. Contenu de la page et calculs

### Indicateurs par unité

Trois cartes regroupent dynamiquement les ouvrages selon leur unité : `ml`, `m²` et `U`. Elles affichent :

- le réalisé cumulé de leurs ouvrages ;
- la somme des quantités totales prévues ;
- le pourcentage réalisé, plafonné à 100 % ;
- le nombre d’ouvrages dans cette unité.

Les quantités de familles d’unités différentes ne sont pas additionnées dans une même carte.

### Synthèse par catégorie

Une carte est produite pour chaque catégorie créée. Elle montre l’ouvrage ayant déjà une réalisation (ou, à défaut, le premier ouvrage de la catégorie), son avancement et le nombre d’ouvrages de la catégorie. Les unités différentes d’une catégorie ne sont pas additionnées.

### Tableau des ouvrages

Les ouvrages sont regroupés sous leur catégorie. Chaque ligne affiche le réalisé cumulé, la quantité totale prévue, la barre de progression, le statut calculé (« À venir », « En cours », « Terminé ») ainsi que les actions de modification et suppression.

Pour un ouvrage donné :

```text
réalisé cumulé = somme des valeurs actual non nulles de ses saisies
pourcentage = min(100, arrondi(réalisé cumulé / quantité totale prévue × 100))
```

Si la quantité prévue est nulle, le pourcentage vaut `0`.

### Historique et écarts

Pour chaque saisie :

```text
écart = quantité réalisée - quantité planifiée
```

Si le réalisé est absent, l’écart est affiché comme `—`. Le réalisé cumulé ignore les valeurs absentes.

### Export

Le bouton « Exporter Excel » génère en réalité un fichier CSV UTF-8 avec BOM et séparateur `;`, que Microsoft Excel peut ouvrir. Le nom est `planning-gros-oeuvre-{siteId}.csv`. Les colonnes sont : catégorie, ouvrage, date, unité, planning, réel, écart et commentaire. Aucun fichier `.xlsx` natif ni feuille Excel ne sont produits.

## 5. Organisation du frontend

| Fichier | Responsabilité |
| --- | --- |
| [`src/Pages/Worksites/PlanningGrosOeuvre.tsx`](../src/Pages/Worksites/PlanningGrosOeuvre.tsx) | Route de page, chargement, état global, orchestration du CRUD et export CSV. |
| [`src/Pages/Worksites/grossWorkProgress.types.ts`](../src/Pages/Worksites/grossWorkProgress.types.ts) | Types partagés des catégories, ouvrages, unités et saisies. |
| [`src/Components/Worksites/GrossWorkProgress/ProgressSummary.tsx`](../src/Components/Worksites/GrossWorkProgress/ProgressSummary.tsx) | Indicateurs dynamiques regroupés par unité. |
| [`src/Components/Worksites/GrossWorkProgress/WorkProgressTable.tsx`](../src/Components/Worksites/GrossWorkProgress/WorkProgressTable.tsx) | Groupement par catégorie, liste des ouvrages et actions CRUD du catalogue. |
| [`src/Components/Worksites/GrossWorkProgress/CatalogEntryModal.tsx`](../src/Components/Worksites/GrossWorkProgress/CatalogEntryModal.tsx) | Création/modification d’une catégorie ou d’un ouvrage. |
| [`src/Components/Worksites/GrossWorkProgress/ProgressEntryModal.tsx`](../src/Components/Worksites/GrossWorkProgress/ProgressEntryModal.tsx) | Création/modification d’une saisie datée. |
| [`src/Components/Worksites/GrossWorkProgress/WorkItemDetailModal.tsx`](../src/Components/Worksites/GrossWorkProgress/WorkItemDetailModal.tsx) | KPI et historique de l’ouvrage sélectionné. |
| [`src/services/grossWorkCatalogService.ts`](../src/services/grossWorkCatalogService.ts) | Accès API au catalogue des catégories et ouvrages. |
| [`src/services/grossWorkProgressService.ts`](../src/services/grossWorkProgressService.ts) | Accès API aux saisies journalières. |
| [`src/services/siteService.ts`](../src/services/siteService.ts) | Informations du chantier, notamment son nom. |
| [`src/Components/Dashboard/SiteSectionNav.tsx`](../src/Components/Dashboard/SiteSectionNav.tsx) | Lien de navigation dans l’espace chantier. |
| [`src/App.tsx`](../src/App.tsx) | Déclaration de la route protégée et chargement différé de la page. |

### Bibliothèques utilisées

- **React** : composants, hooks (`useState`, `useEffect`, `useMemo`) et formulaires.
- **React Router** : route, paramètre `:id`, navigation et liens.
- **Lucide React** : icônes de navigation, ajout, modification, suppression et export.
- **Tailwind CSS** : mise en page, styles, responsive design et couleurs des indicateurs.
- **Fetch API** : appels HTTP directs aux services backend ; aucun client HTTP supplémentaire n’est utilisé par cette page.

## 6. API backend et contrats

La page n’ajoute pas de contrôleur backend spécifique. Elle s’appuie sur le CRUD existant des tables génériques dans [`BACKEND-KONSTRUKT/src/modules/dashboard/generic-table.controller.ts`](../../BACKEND-KONSTRUKT/src/modules/dashboard/generic-table.controller.ts) et [`BACKEND-KONSTRUKT/src/modules/dashboard/generic-table.service.ts`](../../BACKEND-KONSTRUKT/src/modules/dashboard/generic-table.service.ts).

Base URL actuellement déclarée dans les deux services frontend :

```text
http://localhost:3000
```

Tous les appels utilisent le JWT dans `Authorization` et le contenu JSON dans `Content-Type`.

### Routes utilisées

| Usage | Méthode et route | Corps |
| --- | --- | --- |
| Lister les tables du chantier et repérer la table dédiée | `GET /dashboard/tables?siteId={siteId}` | — |
| Créer une table si elle n’existe pas | `POST /dashboard/tables` | `{ name, siteId, columns }` |
| Lister les lignes d’une table | `GET /dashboard/tables/{tableId}/rows` | — |
| Créer une ligne | `POST /dashboard/tables/{tableId}/rows` | `{ data: object }` |
| Modifier une ligne | `PUT /dashboard/tables/rows/{rowId}` | `{ data: object }` |
| Supprimer une ligne | `DELETE /dashboard/tables/rows/{rowId}` | — |

La création de table est protégée par les guards JWT, rôles et accès chantier. Les opérations sur les lignes sont protégées par JWT et rôles ; le service vérifie également l’organisation et l’accès au chantier à partir de la table ou de la ligne concernée.

Les DTO backend génériques valident que `columns` et `data` sont des objets. La structure métier de `data` est interprétée et vérifiée côté frontend par les parseurs des services.

### Table « Gross work catalog »

Une table de ce nom est créée par chantier si elle n’existe pas. Son champ `columns` documente les propriétés `kind`, `name`, `categoryId`, `unit` et `plannedTotal`. Les lignes sont différenciées par `kind` :

```json
{ "kind": "category", "name": "Fondation" }
```

```json
{
  "kind": "workItem",
  "categoryId": "UUID_DE_LA_LIGNE_CATEGORIE",
  "name": "Verticaux SS1",
  "unit": "ml",
  "plannedTotal": 206
}
```

L’identifiant générique de ligne (`row.id`) est l’identifiant de la catégorie ou de l’ouvrage. `categoryId` référence l’identifiant de la ligne catégorie. Cette relation est logique et vérifiée par l’interface ; la table JSON générique ne déclare pas de clé étrangère entre ces lignes.

### Table « Gross work progress »

Une seconde table dédiée au même chantier contient une ligne par ouvrage et par date :

```json
{
  "workItemId": "UUID_DE_LA_LIGNE_OUVRAGE",
  "date": "2026-12-09",
  "planned": 12.4,
  "actual": 14,
  "comment": "Coulage terminé"
}
```

`actual` est nullable. `planned` est requis. La catégorie est récupérée à travers l’ouvrage : la saisie n’enregistre pas de copie du nom de la catégorie ou de l’ouvrage.

### Modèles de persistance

Les deux tables sont des instances de `GenericTable` et leurs entrées sont des `GenericTableRow` dans le modèle Prisma. Les valeurs sont conservées dans le champ JSON `data`. Les lignes sont supprimées en cascade si leur table générique est supprimée.

Aucune migration Prisma spécifique au planning gros œuvre n’est nécessaire. Les tables dédiées sont créées à la première lecture par le frontend.

## 7. Règles de suppression et cohérence

- Une catégorie avec des ouvrages ne peut pas être supprimée. Il faut d’abord supprimer les ouvrages ou les déplacer.
- Supprimer un ouvrage supprime également toutes ses saisies après confirmation.
- Une suppression d’ouvrage contenant plusieurs saisies effectue les suppressions de ces saisies puis celle de l’ouvrage. Ces appels génériques ne constituent pas une transaction backend unique ; la page tente de recharger l’état en cas d’échec.
- Les doublons de catégories et d’ouvrages ainsi que le doublon ouvrage/date sont contrôlés dans l’interface. Ces règles ne sont pas garanties par une contrainte unique backend.
- Les catégories, ouvrages et saisies sont séparés par chantier, au moyen de leurs tables dédiées et du `siteId`.

## 8. Configuration et lancement

### Prérequis

- Frontend Vite accessible par le navigateur.
- Backend NestJS accessible sur `http://localhost:3000` (ou adaptation de `API_BASE` dans les services).
- Utilisateur connecté avec un rôle autorisé et un accès actif au chantier.

### Développement frontend

Depuis la racine du dépôt frontend [`FRONTEND-KONSTRUKT`](../) :

```sh
npm run dev
```

Validation des fichiers concernés :

```sh
npx eslint src/App.tsx src/Pages/Worksites/PlanningGrosOeuvre.tsx src/Pages/Worksites/grossWorkProgress.types.ts src/services/grossWorkCatalogService.ts src/services/grossWorkProgressService.ts src/Components/Worksites/GrossWorkProgress
npm run build
```

Le dépôt frontend n’a pas de configuration TypeScript autonome à sa racine ; la compilation de production est faite par Vite.

## 9. Limites connues

1. Les captures Excel servent de référence visuelle ; leurs données n’ont pas été importées. Catégories et ouvrages démarrent vides et doivent être créés par l’utilisateur.
2. Le planning journalier est saisi manuellement dans la modale. La quantité planifiée n’est pas calculée automatiquement à partir d’un fichier Excel ou d’un calendrier prévisionnel distinct.
3. Seules les unités `ml`, `m²` et `U` sont proposées. Ajouter une unité exige de modifier le type, le formulaire et le parseur du catalogue.
4. La création « get or create » effectue une recherche par nom puis une création. Le backend ne déclare pas de contrainte unique `(siteId, name)` pour les tables génériques ; deux créations simultanées lors d’une toute première ouverture pourraient théoriquement créer des tables homonymes.
5. L’export nommé « Excel » est un CSV, pas un classeur `.xlsx`.
