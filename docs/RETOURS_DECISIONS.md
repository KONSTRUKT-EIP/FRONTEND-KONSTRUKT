# Registre retours → décisions

## Objectif

Ce registre trace comment les retours des utilisateurs influencent les choix du projet (issue #142). Chaque ligne suit la même chaîne : **retour → décision → réponse produit → effet sur la priorisation** (voir [`RICE.md`](./RICE.md)).

## État actuel

Aucune consultation utilisateur n'a encore eu lieu (#131, #140). Les entrées ci-dessous sont donc des **hypothèses** tirées des personas du projet (`KONSTRUKT_DOC/docs/week2/day5/PersonaUses-Cases.pdf`). Chacune doit être confirmée ou infirmée lors des premiers échanges avec des professionnels du BTP. Ce n'est qu'après confirmation qu'une entrée passe en **retour utilisateur**.

## Légende

| Champ | Valeurs |
| --- | --- |
| **Origine** | `Hypothèse (persona)` → remplacée par `Utilisateur : rôle, entreprise, date` une fois confirmée |
| **Validation** | À valider · Confirmé · Infirmé |
| **Réponse produit** | 🟢 Livré · 🟡 Partiel · 🔴 À faire |

## Registre

| ID | Persona | Retour attendu | Décision envisagée | Réponse produit | Issue | Origine | Validation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H-01 | Chef de chantier | « Saisir les présences du jour me prend trop de temps sur le téléphone, surtout avec des gants. » | Saisie groupée des effectifs sur un seul écran, présence pré-cochée et seules les exceptions à saisir | 🟡 Partiel | #78, #95 | Hypothèse (persona) | À valider |
| H-03 | Conducteur de travaux | « Je gère plusieurs chantiers, je veux voir les effectifs de tous en même temps. » | Vue multi-chantiers des effectifs | 🔴 À faire | Issue à créer | Hypothèse (persona) | À valider |
| H-04 | Chef de chantier | « Je veux savoir la veille si la pluie ou le gel va bloquer le coulage béton prévu. » | Alertes météo liées aux tâches du planning | 🟡 Partiel | #124, #80 | Hypothèse (persona) | À valider |
| H-06 | Chef de chantier | « Je ne comprends pas les couleurs de la page main-d'œuvre sans légende claire. » | Légende explicite, avec icône et texte en plus de la couleur | 🔴 À faire | #122 | Hypothèse (persona) | À valider |
| H-07 | Conducteur de travaux | « Le vendredi, je refais mon compte rendu à la main à partir des écrans. » | Rapport hebdomadaire automatique exportable (PDF) | 🟡 Partiel | Issue à créer | Hypothèse (persona) | À valider |
| H-09 | Chef de chantier | « Pour savoir si un plan de ferraillage est arrivé, je dois appeler le bureau d'études. » | Mettre en avant les plans dont l'échéance approche | 🟢 Livré | — | Hypothèse (persona) | À valider |

## Détail des réponses produit

- **H-01 (partiel)** : la modale de saisie des heures existe (`src/Pages/Team/ModalHours.tsx`), mais elle traite un employé à la fois. Les statuts présent, absent, en retard et en congé sont affichés dans `src/Pages/Dashbord/TeamView.tsx`. Il manque la saisie groupée de toute l'équipe.
- **H-03 (à faire)** : la page main-d'œuvre (`src/Pages/Worksites/Manpower.tsx`) reste limitée à un chantier. Aucune vue consolidée n'existe.
- **H-04 (partiel)** : `src/Pages/Weather/WeatherAlerts.tsx` affiche des alertes météo génériques, sans lien avec les tâches planifiées. Ce lien est prévu par #124 (alertes) puis #80 (algorithme de prédiction).
- **H-06 (à faire)** : le graphique de la page main-d'œuvre utilise seulement la légende par défaut de la librairie (`Manpower.tsx`). Suivi par #122.
- **H-07 (partiel)** : un export CSV existe sur le dashboard béton (`src/Pages/Dashbord/DashboardBeton.tsx`). Il n'existe pas de rapport hebdomadaire regroupant avancement, effectifs et incidents.
- **H-09 (livré)** : la page réception des plans affiche le statut « Sous 14 j » et un indicateur « Échéances sous 14 jours » (`src/Pages/Worksites/PlanReception.tsx`). Limite : aucune notification, il faut ouvrir la page.

## Effet sur la priorisation RICE (si confirmé)

| ID | Ligne RICE concernée | Changement attendu |
| --- | --- | --- |
| H-01 | Gestion des effectifs (#78, #88, #95, #96) | Impact 2 → 3 |
| H-03 | Nouvelle ligne : vue multi-chantiers | Ajout au tableau, Reach estimé 40 (conducteurs et direction) |
| H-04 | Alertes météo (#124) | Confidence 80 % → 100 %, Impact 1 → 2 |
| H-06 | Légende page main-d'œuvre (#122) | Reach 30 → 60 |
| H-07 | Nouvelle ligne : rapport hebdomadaire | Ajout au tableau |
| H-09 | — | Aucun (déjà livré). Une notification pourrait être ajoutée si le retour le demande |

Un retour **infirmé** est conservé dans le registre avec sa justification, et la ligne RICE correspondante est revue à la baisse.

## Trame de consultation

Une question par hypothèse, à poser lors des premiers échanges (#131, #140). Noter les réponses telles quelles, avec le rôle de la personne et la date.

| ID | Question |
| --- | --- |
| H-01 | Comment saisissez-vous les présences de votre équipe aujourd'hui ? Combien de temps cela vous prend-il chaque jour ? |
| H-03 | Sur combien de chantiers travaillez-vous en même temps ? Comment avez-vous une vue d'ensemble des effectifs ? |
| H-04 | Vous est-il arrivé de devoir décaler une tâche à cause de la météo au dernier moment ? Comment l'avez-vous su ? |
| H-06 | *(Montrer la page main-d'œuvre)* Que comprenez-vous de ce graphique ? Qu'est-ce qui n'est pas clair ? |
| H-07 | À qui faites-vous des comptes rendus, à quelle fréquence, et comment les préparez-vous ? |
| H-09 | Comment savez-vous qu'un plan est arrivé ou qu'il est en retard ? *(Montrer la page réception des plans)* Cela vous suffirait-il ? |

## Mise à jour

1. Après chaque consultation, remplir **Origine** et **Validation** pour les hypothèses abordées.
2. Ajouter les nouveaux retours spontanés avec un identifiant `R-xx` et leur origine réelle.
3. Reporter les changements dans `RICE.md` et créer les issues manquantes.
4. Mettre à jour **Réponse produit** à chaque PR qui traite un retour, et citer l'identifiant du retour dans la PR.
