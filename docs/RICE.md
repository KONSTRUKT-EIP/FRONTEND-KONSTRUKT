# Priorisation RICE des futurs développements

## Objectif

Ce document classe les prochains développements de KONSTRUKT avec la méthode **RICE**. Les décisions de priorité reposent ainsi sur des critères explicites. Il couvre les issues de développement ouvertes sur GitHub (frontend, mobile, backend). Les issues de communication et de suivi (`COM`, `OBJ-TRACK`) n'en font pas partie.

> Les valeurs ci-dessous sont une **première estimation** et doivent être revues en équipe. Il faut les réévaluer à chaque cycle, en particulier après les retours des bêta-testeurs (#134, #142).

## Méthode

**Score RICE = (Reach × Impact × Confidence) / Effort**

| Critère | Question | Échelle utilisée |
| --- | --- | --- |
| **Reach** (portée) | Quelle part des utilisateurs actifs est concernée sur un trimestre ? | % des utilisateurs actifs (0 à 100) |
| **Impact** | Quel gain pour chaque utilisateur concerné ? | 3 = massif, 2 = fort, 1 = moyen, 0,5 = faible, 0,25 = minime |
| **Confidence** (confiance) | À quel point sommes-nous sûrs de nos estimations ? | 100 % = élevée, 80 % = moyenne, 50 % = faible |
| **Effort** | Combien de travail faut-il, toutes équipes comprises ? | Semaines-personne |

Plus le score est élevé, plus la fonctionnalité doit être traitée tôt.

## Tableau de priorisation

| Rang | Fonctionnalité | Issues | Reach | Impact | Confiance | Effort | **Score** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dashboard branché sur le résumé dynamique | #83 | 80 | 2 | 100 % | 1 | **160** |
| 2 | Isolation des données par organisation (multi-tenant) | #82 | 100 | 3 | 100 % | 2 | **150** |
| 3 | Suppression de l'inscription libre sur mobile | #92 | 40 | 1 | 100 % | 0,5 | **80** |
| 4 | Traduction de toutes les pages en français | #50 | 100 | 1 | 100 % | 2 | **50** |
| 5 | CRUD de la page plans | #102, #103, #105 | 50 | 2 | 80 % | 2 | **40** |
| 6 | Gestion des effectifs : heures en base, statut (absent, malade), modales | #78, #88, #95, #96 | 70 | 2 | 80 % | 3 | **37,3** |
| 6 | Alertes météo | #124 | 70 | 1 | 80 % | 1,5 | **37,3** |
| 8 | Commandes et livraisons connectées au backend | #42, #85, #90 | 60 | 2 | 80 % | 3 | **32** |
| 9 | Meilleure légende de la page main-d'œuvre | #122 | 30 | 0,25 | 100 % | 0,25 | **30** |
| 10 | Onboarding public de création d'organisation | #89 | 20 | 3 | 80 % | 2 | **24** |
| 11 | Algorithme de prédiction météo / planning | #80 | 70 | 3 | 50 % | 6 | **17,5** |
| 12 | News de la page d'accueil connectées au backend | #81 | 30 | 0,5 | 80 % | 1 | **12** |
| 13 | Reprise des fonctionnalités de la branche `demo` sans données simulées | #86 | 50 | 1 | 50 % | 3 | **8,3** |

### Justification des estimations

- **#83 et #82** : ces deux chantiers touchent presque tous les utilisateurs. #82 conditionne aussi la sécurité des données entre organisations. Ils sont prioritaires avant toute ouverture à des bêta-testeurs externes.
- **#92** : petit effort, et la fonctionnalité aligne le mobile sur les parcours autorisés par le backend (invitation ou onboarding).
- **#50** : la cible est francophone. L'effort est réparti sur toutes les pages, mais le risque est faible.
- **#95, #96, #78, #88** : regroupées parce qu'elles forment ensemble le suivi quotidien des effectifs. Le livrer en morceaux aurait peu de valeur.
- **#42, #85, #90** : regroupées parce que la page commandes ne sert à rien tant que les données ne sont pas persistées (#85 : la commande disparaît après un rafraîchissement).
- **#89** : impact très fort, mais seulement à la création d'une organisation, d'où un reach faible.
- **#80** : forte valeur métier, mais l'effort est élevé et la faisabilité reste incertaine (confiance 50 %). Il dépend aussi de #124. Il vaut mieux faire un prototype avant d'aller plus loin.
- **#86** : le contenu reste à préciser (inventaire de la branche `demo`), d'où une confiance faible.

## Diagramme valeur / effort

L'axe vertical représente la valeur (Reach × Impact × Confidence, normalisée). L'axe horizontal représente l'effort (normalisé, plafonné à 4,5 semaines-personne).

```mermaid
quadrantChart
    title Valeur vs effort des futurs développements
    x-axis Effort faible --> Effort élevé
    y-axis Valeur faible --> Valeur élevée
    quadrant-1 Grands projets
    quadrant-2 Gains rapides
    quadrant-3 Compléments
    quadrant-4 À reconsidérer
    "82 Multi-tenant": [0.44, 0.97]
    "83 Dashboard dynamique": [0.22, 0.89]
    "96 Effectifs": [0.67, 0.62]
    "80 Prédiction": [0.90, 0.62]
    "50 Traduction FR": [0.40, 0.56]
    "85 Commandes": [0.72, 0.57]
    "103 CRUD plans": [0.47, 0.44]
    "124 Alertes météo": [0.33, 0.31]
    "89 Onboarding": [0.50, 0.27]
    "92 Mobile inscription": [0.11, 0.22]
    "86 Branche demo": [0.64, 0.14]
    "81 News": [0.22, 0.07]
    "122 Légende MO": [0.06, 0.04]
```

Lecture :

- **Gains rapides** (en haut à gauche) : à lancer en premier (#83, #82, #50).
- **Grands projets** (en haut à droite) : à planifier et découper (#96, #85, #80).
- **Compléments** (en bas à gauche) : à glisser entre deux sujets (#92, #122, #124, #81, #103).
- **À reconsidérer** (en bas à droite) : à préciser avant de s'engager (#86).

## Ordre de réalisation proposé

1. **Socle** : #82, #83, #92. Il garantit des données cloisonnées et réelles avant l'arrivée des bêta-testeurs.
2. **Usage terrain** : #103, la gestion des effectifs, puis les commandes. Ce sont les parcours quotidiens du chantier.
3. **Finition** : #50, #122, #81.
4. **Différenciation** : #124, puis un prototype de #80.
5. **Ouverture** : #89, quand le déploiement vers de nouvelles organisations commence (#136).

## Mise à jour

- Revoir les scores à chaque fin de sprint et après chaque consultation communautaire (#138, #140).
- Ajouter toute nouvelle issue de développement au tableau avant de la planifier.
- Les issues d'anciens composants (#9 à #21, #28) et les pages paramètres (#41, #43) ne figurent pas au tableau. Les pages correspondantes existent déjà dans `src/Pages`, il faut vérifier si ces issues peuvent être fermées.
