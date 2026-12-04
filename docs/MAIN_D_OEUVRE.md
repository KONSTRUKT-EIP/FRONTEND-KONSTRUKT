# Suivi de la main-d’œuvre

## Objectif

La page **Main-d’œuvre** suit, pour chaque chantier, l’effectif prévu, les heures planifiées et les heures réalisées par métier et par semaine.

Elle reprend la structure de l’application : navigation latérale du chantier, fil d’Ariane, cartes KPI, graphique comparatif et tableau modifiable.

Route protégée : `/dashboard/:id/main-d-oeuvre`, où `id` est l’UUID du chantier.

## Organisation frontend

| Fichier | Responsabilité |
| --- | --- |
| `src/Pages/Worksites/Manpower.tsx` | Chargement du chantier et des saisies, calcul des KPI, graphique, tableau et actions CRUD. |
| `src/Pages/Worksites/manpower.types.ts` | Types métier, métiers disponibles, semaine ISO et valeurs initiales du formulaire. |
| `src/Components/Worksites/Manpower/ManpowerModal.tsx` | Modale commune pour créer ou modifier une saisie. |
| `src/services/manpowerService.ts` | Persistance des saisies avec l’API Generic Tables. |
| `src/Components/Tools/Input/Input.tsx` | Champ de formulaire réutilisable utilisé dans la modale. |
| `src/Components/Dashboard/SiteSectionNav.tsx` | Ajoute l’accès « Main-d’œuvre » à la navigation du chantier. |

## Données affichées

- **Effectif prévu** : maximum d’effectifs présents dans les saisies du chantier.
- **Heures réalisées** : somme des heures réalisées.
- **Heures planifiées** : somme des heures prévues.
- **Écart réalisé** : pourcentage réalisé / planifié.
- **Graphique** : heures planifiées et réalisées cumulées par métier.
- **Tableau** : une saisie par métier, semaine et année.

Cliquer sur un métier dans le tableau ouvre la modale en modification. Le bouton « Saisir MO » ouvre la modale en création.

## Structure d’une saisie

| Champ | Type | Signification |
| --- | --- | --- |
| `weekNumber` | nombre | Numéro ISO de semaine, de 1 à 53 |
| `year` | nombre | Année concernée |
| `trade` | enum | Métier parmi `MACON`, `CHARPENTIER`, `GRUTIER`, `CARISTE`, `COFFREUR`, `FERAILLEUR`, `AUTRE` |
| `plannedHours` | nombre | Heures prévues |
| `realizedHours` | nombre | Heures réalisées |
| `employees` | nombre | Effectif affecté |

Exemple JSON :

```json
{
  "weekNumber": 49,
  "year": 2026,
  "trade": "MACON",
  "plannedHours": 214,
  "realizedHours": 262.5,
  "employees": 5
}
```

## Persistance

La première version utilise les **tables génériques** existantes, comme la réception des plans.

Le tableau porte le nom `Main-d’œuvre`. S’il n’existe pas pour le chantier, le frontend le crée avec les colonnes suivantes :

```json
{
  "name": "Main-d’œuvre",
  "siteId": "SITE_UUID",
  "columns": {
    "weekNumber": "number",
    "year": "number",
    "trade": "string",
    "plannedHours": "number",
    "realizedHours": "number",
    "employees": "number"
  }
}
```

Les opérations utilisent :

- `GET /dashboard/tables?siteId={siteId}`
- `POST /dashboard/tables`
- `GET /dashboard/tables/{tableId}/rows`
- `POST /dashboard/tables/{tableId}/rows`
- `PUT /dashboard/tables/rows/{rowId}`
- `DELETE /dashboard/tables/rows/{rowId}`

Le backend existant exige un JWT et les rôles adaptés lors des modifications.

## Modale

La modale utilise les composants visuels déjà présents dans le projet :

- `Field` pour les champs texte et numérique ;
- bordures, espacements, boutons orange et gris cohérents avec les autres modales ;
- fermeture par le bouton, le fond et la touche `Escape` ;
- états de chargement et d’erreur ;
- suppression disponible uniquement en modification.

## Limites

- Les données ne sont pas agrégées par semaine côté backend : l’agrégation reste dans le frontend.
- Les heures peuvent dépasser les heures prévues, ce dépassement est volontairement conservé comme écart positif.
- Les tables génériques ne valident pas chaque champ métier avec un DTO dédié.
- Une évolution recommandée serait un modèle Prisma `ManpowerEntry` lié au chantier, au métier et à une semaine ISO.
