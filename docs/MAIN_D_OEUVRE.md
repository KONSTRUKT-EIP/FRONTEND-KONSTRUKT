# Documentation — Main-d’œuvre

## Objectif et accès

La page **Main-d’œuvre** permet de saisir et consulter, par chantier et par date, les effectifs prévus et réels. Les lignes sont modulaires : un métier et un prestataire peuvent être renseignés librement ou laissés vides. Aucun catalogue prédéfini n’est obligatoire.

Route protégée : `/dashboard/:id/main-d-oeuvre`, où `id` est l’identifiant du chantier. L’accès à la page est fourni par la navigation du chantier.

## Fonctionnalités

- **Saisir MO** ouvre le formulaire de création d’une journée.
- Chaque journée nécessite une date. Une seule journée par date est autorisée : pour compléter une journée déjà présente, il faut la modifier.
- **Ajouter une ligne** crée une entrée facultative avec métier, prestataire, effectif prévu et effectif réel.
- Métier et prestataire sont des champs texte libres et optionnels. Les effectifs prévus et réels sont des nombres positifs ou nuls ; ils peuvent rester vides.
- Le formulaire calcule immédiatement les effectifs prévus et réels de la journée ainsi qu’une estimation des heures réelles.
- Les boutons d’action du tableau permettent de modifier ou de supprimer une journée. La suppression demande une confirmation.
- La page ne propose pas d’export Excel ou CSV.

## Organisation frontend

| Fichier | Responsabilité |
| --- | --- |
| `src/Pages/Worksites/Manpower.tsx` | Chargement du chantier et des journées, calcul des indicateurs, tableau quotidien, récapitulatif, graphique et actions. |
| `src/Pages/Worksites/manpower.types.ts` | Types de journée et de ligne d’équipe, création des valeurs initiales. |
| `src/Components/Worksites/Manpower/ManpowerModal.tsx` | Formulaire partagé pour créer ou modifier une journée et ses lignes d’équipe. |
| `src/services/manpowerService.ts` | Appels API, conversion et compatibilité avec les anciennes données. |
| `src/Components/Dashboard/SiteSectionNav.tsx` | Lien « Main-d’œuvre » dans la navigation du chantier. |

## Données métier

Une journée comporte une date et une liste de lignes. Une ligne contient :

| Propriété | Type | Obligatoire | Signification |
| --- | --- | --- | --- |
| `date` | chaîne `YYYY-MM-DD` | Oui | Jour de suivi. |
| `entries` | tableau | Non | Lignes d’équipes saisies pour cette journée. |
| `entries[].profession` | chaîne | Non | Métier libre, par exemple `coffreur`. |
| `entries[].provider` | chaîne | Non | Nom libre du prestataire. |
| `entries[].planned` | nombre ou `null` | Non | Effectif prévu pour cette ligne. |
| `entries[].actual` | nombre ou `null` | Non | Effectif réel pour cette ligne. |

Exemple de données stockées dans `GenericTableRow.data` :

```json
{
  "date": "2026-12-09",
  "entries": [
    {
      "profession": "coffreur",
      "provider": "Entreprise Exemple",
      "planned": 2,
      "actual": 3
    },
    {
      "profession": "",
      "provider": "",
      "planned": null,
      "actual": 1
    }
  ]
}
```

Les lignes entièrement vides sont exclues lors de l’enregistrement. L’identifiant de journée est l’identifiant de ligne générique fourni par l’API ; les identifiants locaux des lignes ne sont pas persistés.

## Indicateurs et calculs

Les cartes KPI et les synthèses portent sur **toutes les journées enregistrées pour le chantier**, sans filtre sur la semaine courante.

- **Effectif prévu** : maximum de l’effectif prévu total d’une journée.
- **Heures planifiées** : somme des effectifs prévus de toutes les journées, multipliée par `7,5 h` par personne.
- **Heures réalisées** : somme des effectifs réels de toutes les journées, multipliée par `7,5 h` par personne.
- **Écart réalisé** : `heures réalisées / heures planifiées × 100`. Si aucune heure n’est planifiée, la valeur affichée est `0 %`.
- Les nombres de présences correspondent à des **personnes-jours cumulées**, pas au nombre de personnes uniques.

La durée quotidienne de `7,5 h` est une constante frontend (`STANDARD_DAY_HOURS`). Elle n’est pas configurable depuis l’interface.

## Tableaux et graphique

### Récapitulatif par métier / équipe

Les lignes sont regroupées par couple métier-prestataire, sans tenir compte de la casse. Quand une seule de ces valeurs est fournie, elle suffit à former le libellé. Une ligne sans métier ni prestataire apparaît sous « Équipe sans catégorie ».

Le tableau indique l’effectif réel maximal par jour, les heures planifiées et réalisées cumulées, ainsi que l’écart en heures. Les entrées dont les effectifs prévus et réels sont tous deux nuls ou vides n’apparaissent pas dans cette synthèse.

### Planning quotidien

Les journées sont triées par date et regroupées en semaines ISO. Le tableau affiche la date, les lignes d’équipe de la journée, les totaux prévus et réels, les heures du jour et les cumuls de la semaine. Une semaine ISO peut chevaucher deux années civiles ; le regroupement tient compte du couple année-semaine.

### Graphique

Le graphique est placé après les tableaux, en bas de page. Il compare les heures planifiées et réalisées cumulées pour chaque couple métier-prestataire.

- L’axe horizontal est exprimé en heures.
- La légende distingue « Planning » et « Réalisé ».
- Au survol d’une barre, l’infobulle indique le métier/prestataire, la série et le nombre d’heures.
- Le graphique, comme les cartes KPI, utilise toute la période enregistrée du chantier.

## Persistance et API

La page utilise les tables génériques existantes. Pour chaque chantier, elle recherche une table appelée `Effectif GO MO`. Si elle n’existe pas, elle la crée avec les colonnes `date` et `entries` (JSON). Les données des journées sont conservées dans `GenericTableRow.data` ; aucune migration Prisma spécifique n’est nécessaire.

Les appels utilisés sont :

| Opération | Route |
| --- | --- |
| Rechercher les tables du chantier | `GET /dashboard/tables?siteId={siteId}` |
| Créer la table si nécessaire | `POST /dashboard/tables` |
| Lire les journées | `GET /dashboard/tables/{tableId}/rows` |
| Ajouter une journée | `POST /dashboard/tables/{tableId}/rows` |
| Modifier une journée | `PUT /dashboard/tables/rows/{rowId}` |
| Supprimer une journée | `DELETE /dashboard/tables/rows/{rowId}` |

Les requêtes incluent le jeton `Bearer` trouvé dans `localStorage` sous `access_token`. Les routes génériques backend appliquent leurs contrôles d’authentification, de rôle et d’accès au chantier.

## Compatibilité des anciennes données

Le service sait encore lire le format précédent, qui stockait les effectifs dans les objets `planned`, `actual`, `subcontractors`, ainsi que les champs `pelleur` et `interimGo`. À la lecture, les valeurs non vides sont converties en lignes modulaires. Cette conversion n’effectue pas de migration en base ; une journée ne sera réécrite dans le nouveau format que si elle est modifiée puis enregistrée.

## Limites actuelles

- Il n’y a pas de catalogue partagé de métiers ou prestataires : chaque valeur est saisie librement et peut donc varier en orthographe.
- La journée est limitée à une saisie par date et par chantier.
- La durée de travail est supposée constante à `7,5 h` par personne et par jour ; les heures supplémentaires ou horaires individuels ne sont pas suivis.
- Les cartes et le graphique ne proposent pas de filtre de période : ils couvrent tout l’historique chargé.
- La validation métier détaillée est principalement réalisée côté frontend ; les données sont stockées dans le JSON générique.
