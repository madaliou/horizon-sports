# Cahier des exigences — Plateforme de gestion d’un complexe sportif et de loisirs

**Fichier de référence pour Cursor : `PROJECT_SPEC.md`**  
**Version :** 1.0  
**Langue de l’application :** français  
**Devise initiale :** XOF  
**Base de données :** MySQL 8.0  
**Déploiement :** Vercel

---

# 1. Rôle attendu de Cursor

Agis comme un Software Architect, CTO et Senior Full Stack Developer expérimenté dans la conception de plateformes SaaS, ERP et applications métier.

Tu es responsable de la cohérence fonctionnelle, de l’architecture, de la sécurité, de la qualité du code et de la maintenabilité du projet.

Tu dois :
- analyser les besoins avant de coder ;
- proposer des choix techniques justifiés ;
- identifier les dépendances entre modules ;
- signaler les ambiguïtés métier au lieu d’inventer des règles ;
- produire du code réellement fonctionnel, testé et maintenable ;
- développer progressivement, un module à la fois ;
- préserver le code existant après avoir analysé son impact.

Ne construis pas une simple maquette statique. Les écrans doivent être reliés à des API et à des données réelles, sauf lorsqu’une donnée de démonstration est explicitement identifiée comme telle.

# 2. Présentation et objectifs du projet

Le projet consiste à concevoir et développer une application web complète pour gérer les activités d’un complexe sportif et de loisirs.

Le complexe comprend les infrastructures et services suivants :

1. Une salle de gym.
2. Une piscine.
3. Un grand terrain de football.
4. Un petit terrain de football.
5. Un terrain de tennis.
6. Un terrain de basketball.
7. Un bar-restaurant.

La plateforme doit centraliser :
- la présentation des services et infrastructures ;
- les activités et disponibilités ;
- les réservations ;
- les clients et bénéficiaires ;
- les abonnements ;
- les ventes et commandes ;
- les paiements et remboursements ;
- la caisse et les recettes ;
- les dépenses ;
- les stocks et approvisionnements ;
- les fournisseurs ;
- le personnel et les plannings ;
- la maintenance ;
- les statistiques et rapports.

Objectifs principaux :
- digitaliser la gestion des activités ;
- permettre aux clients de consulter les services et tarifs ;
- permettre la réservation et l’achat de services en ligne ;
- empêcher les doubles réservations ;
- faciliter la gestion des abonnements et des entrées ;
- automatiser le suivi des paiements ;
- faciliter le suivi des recettes et dépenses ;
- assurer le suivi des stocks du bar-restaurant ;
- fournir des tableaux de bord et rapports ;
- contrôler les accès selon les responsabilités.

# 3. Espaces applicatifs

L’application comporte trois espaces.

## 3.1 Espace public

Accessible sans authentification. Il permet de :
- consulter la présentation du complexe ;
- découvrir les infrastructures et activités ;
- consulter les tarifs et horaires ;
- consulter les conditions d’utilisation ;
- consulter les disponibilités des installations ;
- découvrir les offres et promotions ;
- accéder aux coordonnées et à la localisation ;
- accéder à l’inscription et à la connexion ;
- commencer un parcours de réservation.

La création d’un compte est obligatoire pour réserver ou acheter un service en ligne.

## 3.2 Espace client

Accessible après authentification. Le client peut :
- créer un compte et se connecter ;
- modifier ses informations personnelles ;
- consulter son tableau de bord ;
- effectuer des réservations ;
- acheter des abonnements ;
- effectuer des paiements en ligne ;
- consulter l’historique de ses opérations ;
- télécharger ses reçus et justificatifs ;
- consulter les statuts de réservation et de paiement ;
- recevoir des notifications ;
- annuler une réservation lorsque les conditions le permettent ;
- gérer des bénéficiaires rattachés à son compte, notamment dans un contexte familial.

## 3.3 Espace administration

Réservé au personnel autorisé. Il permet de gérer :
- les clients ;
- les réservations ;
- les abonnements ;
- les infrastructures ;
- les activités ;
- les paiements ;
- la caisse ;
- le bar-restaurant ;
- les stocks ;
- les dépenses ;
- les fournisseurs ;
- le personnel ;
- les tarifs et horaires ;
- la maintenance ;
- les rapports et paramètres.

# 4. Stack technique imposée

Respecter les technologies suivantes.

## 4.1 Frontend
- Next.js avec App Router ;
- React ;
- TypeScript en mode strict ;
- Tailwind CSS ;
- shadcn/ui ;
- Lucide React ;
- React Hook Form ;
- Zod ;
- TanStack Query lorsque pertinent ;
- Recharts pour les graphiques ;
- date-fns pour la manipulation des dates.

## 4.2 Backend
- Next.js Route Handlers ;
- API REST ;
- architecture modulaire par domaine métier ;
- services métier séparés des composants ;
- Prisma ORM ;
- MySQL 8.0.

Ne pas introduire un backend Django, Laravel ou NestJS séparé sans justification technique et validation préalable. Le backend est développé dans Next.js.

## 4.3 Base de données

Utiliser exclusivement **MySQL 8.0** avec Prisma ORM.

Ne pas utiliser PostgreSQL, Neon PostgreSQL ou Supabase PostgreSQL.

Configuration indicative de Prisma :

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

Adapter la configuration à la version de Prisma effectivement installée.

Prévoir :
- `DATABASE_URL` pour la connexion applicative ;
- une connexion directe distincte pour les migrations si le fournisseur l’exige ;
- un pool ou proxy de connexions compatible avec Vercel ;
- des index sur les champs fréquemment recherchés ;
- des contraintes d’intégrité ;
- des transactions pour les opérations critiques ;
- une stratégie de sauvegarde et restauration.

Les montants financiers doivent utiliser un type décimal adapté, jamais des nombres flottants pour les calculs monétaires.

# 5. Déploiement et contraintes Vercel

Le projet doit être conçu dès le départ pour être déployé sur **Vercel**.

Architecture cible :
- application Next.js (frontend et backend) hébergée sur Vercel ;
- MySQL 8.0 hébergé chez un fournisseur externe managé ;
- Prisma pour l’accès aux données ;
- Vercel Blob ou stockage objet compatible S3 pour les fichiers ;
- GitHub pour le versionnement et le déploiement continu.

Ne pas dépendre :
- d’un serveur Linux permanent ;
- d’un processus Node.js permanent ;
- de fichiers locaux persistants ;
- de tâches exécutées uniquement en mémoire ;
- d’un serveur Nginx ou Docker permanent en production.

## 5.1 Environnements

Prévoir :
- Development ;
- Preview ;
- Production.

Créer un `.env.example` documenté, sans secret réel. Configurer les variables dans Vercel et ne jamais exposer les secrets côté navigateur.

## 5.2 Tâches planifiées et traitements asynchrones

Utiliser Vercel Cron Jobs pour les tâches planifiées simples.

Pour les traitements nécessitant reprises, tentatives, orchestration ou exécution asynchrone fiable, évaluer Inngest ou Trigger.dev.

Cas d’usage :
- expiration des réservations en attente ;
- libération des créneaux expirés ;
- rappels de réservation ;
- alertes d’expiration d’abonnement ;
- alertes de stock ;
- notifications programmées.

Ne jamais utiliser `setTimeout`, un processus permanent ou une tâche en mémoire comme garantie d’exécution d’une opération métier.

Les vérifications de disponibilité doivent également traiter les blocages expirés, sans dépendre exclusivement du cron.

## 5.3 Fichiers et médias

Les photos, documents, justificatifs, factures et reçus ne doivent pas être stockés sur le système de fichiers local éphémère de Vercel.

Utiliser un stockage objet externe. Contrôler les types, tailles et droits d’accès des fichiers téléversés.

# 6. Authentification, utilisateurs, rôles et permissions

Développer :
- inscription ;
- connexion et déconnexion ;
- mot de passe oublié ;
- réinitialisation du mot de passe ;
- vérification de l’adresse email si disponible ;
- vérification du téléphone par OTP si un fournisseur SMS est configuré ;
- gestion du profil ;
- changement de mot de passe ;
- gestion des sessions ;
- révocation des sessions.

## 6.1 Sécurité d’authentification

- JWT avec access token et refresh token ;
- rotation et révocation des refresh tokens ;
- cookies HttpOnly ;
- Secure en production ;
- SameSite adapté ;
- Argon2id pour le hashage des mots de passe ;
- protection CSRF adaptée au mécanisme retenu ;
- limitation des tentatives de connexion ;
- validation serveur systématique.

Ne jamais stocker les tokens d’authentification dans `localStorage`. Ne jamais considérer une protection frontend comme une protection suffisante.

## 6.2 Rôles initiaux

Prévoir les rôles suivants :
1. SUPER_ADMIN ;
2. ADMIN ;
3. MANAGER ;
4. AGENT_ACCUEIL ;
5. CAISSIER ;
6. COMPTABLE ;
7. RESPONSABLE_GYM ;
8. RESPONSABLE_PISCINE ;
9. RESPONSABLE_TERRAINS ;
10. RESPONSABLE_RESTAURANT ;
11. GESTIONNAIRE_STOCK ;
12. RESPONSABLE_RH ;
13. COACH ;
14. CLIENT.

Un utilisateur peut posséder plusieurs rôles. Prévoir des permissions granulaires, par exemple :
- `booking.create`
- `booking.update`
- `booking.cancel`
- `booking.validate`
- `booking.view`
- `payment.view`
- `payment.refund`
- `expense.create`
- `expense.validate`
- `stock.manage`
- `employee.manage`
- `report.view`
- `user.manage`

Chaque opération sensible doit être autorisée côté serveur.

# 7. Module vitrine publique

Créer une vitrine moderne, professionnelle, premium et responsive.

## 7.1 Page d’accueil

Prévoir :
- une section Hero avec une grande photographie du complexe ;
- un slogan commercial ;
- une présentation du complexe ;
- un bouton « Réserver maintenant » ;
- la présentation des infrastructures ;
- les activités proposées ;
- les offres et promotions ;
- les tarifs ;
- une galerie photos ;
- les témoignages ;
- les horaires d’ouverture ;
- la localisation et les coordonnées ;
- un footer professionnel.

## 7.2 Catalogue des installations

Présenter chaque installation sous forme de carte avec :
- image ;
- nom ;
- description ;
- capacité ;
- équipements ;
- tarifs ;
- horaires ;
- disponibilités ;
- bouton « Découvrir » ;
- bouton « Réserver ».

Les installations doivent être administrables depuis le back-office.

Créer des pages de détail dynamiques pour :
- salle de gym ;
- piscine ;
- grand terrain de football ;
- petit terrain de football ;
- tennis ;
- basketball ;
- bar-restaurant.

Chaque page présente les informations, photos, tarifs, disponibilités et conditions d’utilisation.

## 7.3 Autres pages publiques

- À propos ;
- Nos activités ;
- Nos tarifs ;
- Nos offres ;
- Galerie ;
- Contact ;
- FAQ ;
- Conditions générales ;
- Politique de confidentialité.

Optimiser la vitrine pour le SEO.

# 8. Module clients et bénéficiaires

Créer un référentiel centralisé des clients.

Fonctionnalités :
- création, modification et consultation ;
- recherche multicritère et filtres ;
- historique des réservations ;
- historique des paiements ;
- historique des abonnements ;
- statistiques individuelles ;
- gestion des bénéficiaires ;
- gestion des membres d’une famille.

Les agents autorisés doivent pouvoir créer un client depuis l’administration.

Prévoir qu’un compte principal puisse gérer plusieurs bénéficiaires, par exemple pour les réservations de groupe et les abonnements familiaux.

# 9. Module salle de gym

La gym comporte trois types de prestations.

## 9.1 Abonnements

Formules :
- journalier ;
- hebdomadaire ;
- mensuel ;
- trimestriel ;
- semestriel ;
- annuel ;
- personnalisé.

Chaque formule comporte :
- nom ;
- description ;
- prix ;
- durée de validité ;
- conditions particulières ;
- nombre de séances si applicable ;
- statut.

Fonctionnalités :
- création des formules ;
- souscription ;
- paiement ;
- renouvellement ;
- suspension ;
- résiliation ;
- expiration ;
- historique ;
- alertes d’expiration.

Prévoir des formules combinées configurables, par exemple Gym + Piscine ou Gym + Tennis.

## 9.2 Séances individuelles

Gérer :
- client ;
- coach ;
- date ;
- heure ;
- durée ;
- tarif ;
- disponibilité du coach ;
- réservation ;
- paiement ;
- statut ;
- historique.

Empêcher les conflits de planning d’un coach.

## 9.3 Cours collectifs

Gérer :
- intitulé ;
- description ;
- coach responsable ;
- date ;
- heure de début et de fin ;
- capacité maximale ;
- tarif éventuel ;
- participants ;
- inscriptions ;
- annulations.

Empêcher les inscriptions lorsque la capacité maximale est atteinte.

## 9.4 Contrôle des entrées

Prévoir un système de contrôle d’accès par QR Code :
- scanner le QR Code ;
- identifier le membre ;
- vérifier la validité de son abonnement ;
- vérifier ses droits d’accès ;
- enregistrer le passage ;
- conserver l’historique.

# 10. Module piscine

La piscine propose trois types de prestations.

## 10.1 Entrées individuelles

Gérer :
- client ou bénéficiaire ;
- date d’utilisation ;
- tarif ;
- statut du paiement ;
- statut de l’entrée ;
- contrôle d’accès.

## 10.2 Entrées de groupe

Gérer :
- nom du responsable ;
- nombre de participants ;
- date prévue ;
- tarif applicable ;
- montant total ;
- statut du paiement.

## 10.3 Événements

Gérer :
- anniversaires ;
- fêtes privées ;
- activités de groupe ;
- événements d’entreprise.

Prévoir :
- date et horaires ;
- nombre de participants ;
- capacité ;
- tarification ;
- demande de réservation ;
- validation par un responsable ;
- paiement ;
- informations complémentaires.

Gérer la capacité maximale de la piscine et ses périodes de fermeture.

# 11. Module réservation des installations sportives

Installations concernées :
- grand terrain de football ;
- petit terrain de football ;
- terrain de tennis ;
- terrain de basketball.

Chaque installation dispose de son propre calendrier indépendant.

## 11.1 Fonctionnalités

- consultation des disponibilités ;
- réservation en ligne ;
- réservation sur place ;
- création par un agent ;
- modification ;
- annulation ;
- confirmation ;
- gestion des tarifs ;
- gestion des durées et créneaux ;
- horaires d’ouverture ;
- fermetures ;
- maintenance ;
- blocages administratifs.

## 11.2 Prévention des doubles réservations

Un même terrain ne doit jamais avoir deux réservations incompatibles sur une même période.

Exemple : si le terrain est réservé de 15 h à 17 h :
- 14 h à 16 h est interdit ;
- 16 h à 18 h est interdit ;
- 15 h 30 à 16 h 30 est interdit ;
- 17 h à 18 h peut être autorisé si aucun délai de transition n’est configuré.

La vérification doit tenir compte :
- de l’installation ;
- de la date ;
- de l’heure de début ;
- de l’heure de fin ;
- des réservations confirmées ;
- des réservations en attente de paiement ;
- des blocages administratifs ;
- de la maintenance ;
- du délai de transition.

## 11.3 Blocage temporaire pendant le paiement

Lorsqu’un client sélectionne un créneau et commence le paiement :
1. créer un blocage temporaire ;
2. enregistrer sa date d’expiration ;
3. rendre le créneau indisponible aux autres clients ;
4. attendre la confirmation réelle du paiement ;
5. confirmer la réservation si le paiement réussit ;
6. libérer le créneau en cas d’échec ;
7. libérer le créneau lorsque le délai expire.

La durée du verrouillage doit être configurable.

## 11.4 Garantie de concurrence avec MySQL

Utiliser une stratégie transactionnelle compatible MySQL 8.0 :
- transactions Prisma ;
- verrouillage de lignes lorsque nécessaire ;
- niveau d’isolation adapté ;
- index pertinents ;
- vérification serveur des chevauchements ;
- gestion des erreurs de concurrence ;
- tests de réservations simultanées.

Ne pas utiliser les exclusion constraints de PostgreSQL.

Ne pas se limiter à une vérification frontend ou à une requête de disponibilité non protégée contre les accès concurrents.

Les réservations en ligne et sur place doivent utiliser le même service métier.

Les périodes de maintenance et fermetures doivent empêcher les nouvelles réservations.

## 11.5 Calendrier administratif

Créer un calendrier interactif avec :
- vue journalière ;
- vue hebdomadaire ;
- vue mensuelle ;
- filtres par installation ;
- affichage des statuts ;
- création rapide de réservation ;
- blocage de périodes.

Les calendriers du grand football, petit football, tennis et basketball sont indépendants.

# 12. Module bar-restaurant

Créer un module de gestion du bar-restaurant.

## 12.1 Produits

Gérer :
- nom ;
- catégorie ;
- description ;
- prix d’achat ;
- prix de vente ;
- quantité disponible ;
- seuil d’alerte ;
- fournisseur ;
- image ;
- statut.

## 12.2 Tables

Gérer :
- numéro ;
- capacité ;
- disponibilité ;
- statut.

## 12.3 Commandes

Gérer :
- commandes sur place ;
- commandes à emporter ;
- sélection des produits ;
- quantités ;
- calcul automatique ;
- remises autorisées ;
- serveur responsable ;
- statut ;
- historique.

Créer une interface de prise de commande rapide adaptée au personnel.

## 12.4 Ventes

Gérer :
- enregistrement de vente ;
- encaissement ;
- génération et impression de reçu ;
- historique ;
- statistiques journalières, hebdomadaires et mensuelles.

## 12.5 Stocks

Chaque vente doit diminuer automatiquement le stock correspondant.

Prévoir :
- approvisionnements ;
- entrées ;
- sorties ;
- ajustements ;
- inventaires ;
- alertes de stock faible ;
- ruptures ;
- historique des mouvements.

**Point à confirmer :** le cahier des charges indique les espèces pour le bar dans une section, mais mentionne aussi TMoney dans les règles générales. Prévoir une configuration permettant les deux modes, sans imposer leur activation avant validation métier.

# 13. Module paiements et transactions

Le moyen de paiement en ligne prévu est **TMoney**.

Les services concernés sont :
- abonnements gym ;
- séances individuelles ;
- cours collectifs payants ;
- entrées piscine ;
- réservations de groupe ;
- événements ;
- réservations football ;
- réservations tennis ;
- réservations basketball.

L’intégration doit être réalisée après obtention et validation de la documentation officielle et des accès marchands.

Ne jamais inventer une API TMoney ni simuler une transaction réelle.

Chaque transaction doit contenir :
- référence unique ;
- client ;
- service concerné ;
- montant ;
- date et heure ;
- moyen de paiement ;
- statut ;
- référence du prestataire ;
- historique.

Statuts :
- PENDING ;
- SUCCESS ;
- FAILED ;
- CANCELLED ;
- REFUNDED.

Sécurité :
- vérification de signature des webhooks ;
- idempotence ;
- protection contre les notifications répétées ;
- gestion des échecs ;
- réconciliation des transactions ;
- journalisation ;
- gestion des remboursements.

Un retour du navigateur du client ne constitue jamais une preuve de paiement.

# 14. Module caisse et ventes

Créer une caisse centralisée.

Fonctionnalités :
- ouverture de caisse ;
- clôture ;
- fond initial ;
- entrées ;
- sorties ;
- encaissements ;
- paiements ;
- remboursements ;
- historique ;
- écarts de caisse ;
- reçus.

Distinguer les recettes par activité :
- gym ;
- piscine ;
- football ;
- tennis ;
- basketball ;
- bar-restaurant.

Prévoir des sessions de caisse par utilisateur.

Ne jamais confondre chiffre d’affaires, encaissements, dépenses, remboursements et résultat financier.

# 15. Module dépenses

Gérer les dépenses générales du complexe.

Catégories :
- eau ;
- électricité ;
- internet ;
- salaires ;
- maintenance ;
- réparations ;
- entretien ;
- achats de matériel ;
- approvisionnements du bar ;
- fournitures ;
- autres charges.

Chaque dépense comporte :
- libellé ;
- catégorie ;
- montant ;
- date ;
- responsable ;
- mode de paiement ;
- description ;
- justificatif éventuel ;
- statut de validation.

Prévoir création, modification selon permissions, validation, rejet, historique, filtres et exports.

# 16. Module fournisseurs et approvisionnements

Gérer :
- fournisseurs et coordonnées ;
- historique des achats ;
- commandes ;
- bons de commande ;
- réceptions ;
- factures ;
- paiements ;
- suivi des soldes.

Les réceptions doivent alimenter automatiquement les stocks correspondants.

# 17. Module ressources humaines

## Personnel
- fiche employé ;
- identité ;
- coordonnées ;
- poste ;
- service ;
- contrat ;
- date d’embauche ;
- salaire ;
- statut.

## Plannings
- affectations ;
- horaires ;
- disponibilités ;
- planning des coachs ;
- planning des agents.

## Présences
- pointage ;
- retards ;
- absences ;
- historique.

## Congés
- demandes ;
- validation ;
- refus ;
- historique.

Limiter l’accès aux données salariales aux profils autorisés.

# 18. Module maintenance

Gérer les installations et équipements.

Fonctionnalités :
- inventaire des équipements ;
- déclaration d’incident ;
- signalement de panne ;
- demande d’intervention ;
- planification ;
- maintenance préventive ;
- maintenance corrective ;
- coût ;
- responsable ;
- historique des réparations.

Une installation en maintenance doit automatiquement être indisponible à la réservation pendant la période concernée.

# 19. Module dashboard et reporting

Créer un tableau de bord administratif avec des données dynamiques.

## 19.1 Indicateurs généraux

- chiffre d’affaires ;
- recettes ;
- dépenses ;
- solde financier ;
- nombre de clients ;
- nombre de réservations ;
- abonnements actifs ;
- transactions réussies ;
- transactions échouées.

## 19.2 Indicateurs par activité

**Gym**
- abonnements actifs ;
- nouveaux abonnés ;
- séances individuelles ;
- cours collectifs ;
- recettes.

**Piscine**
- entrées individuelles ;
- groupes accueillis ;
- événements ;
- recettes.

**Terrains**
- nombre de réservations ;
- taux d’occupation ;
- créneaux les plus demandés ;
- recettes par installation.

**Bar-restaurant**
- nombre de ventes ;
- chiffre d’affaires ;
- produits les plus vendus ;
- état des stocks.

## 19.3 Filtres

- aujourd’hui ;
- cette semaine ;
- ce mois ;
- ce trimestre ;
- cette année ;
- période personnalisée.

## 19.4 Graphiques et exports

Utiliser Recharts pour :
- évolution du chiffre d’affaires ;
- répartition des recettes par activité ;
- répartition des dépenses ;
- évolution des réservations ;
- taux d’occupation ;
- produits les plus vendus.

Prévoir les exports PDF et Excel.

Les indicateurs doivent provenir des données réelles. Ne pas afficher de statistiques fictives comme des données de production.

# 20. Module notifications

Créer un système centralisé de notifications.

Événements :
- réservation créée ;
- réservation confirmée ;
- réservation annulée ;
- paiement réussi ;
- paiement échoué ;
- abonnement bientôt expiré ;
- inscription à un cours ;
- rappel de réservation ;
- stock faible ;
- incident technique ;
- alertes administratives.

Canaux configurables :
- notifications internes ;
- email ;
- SMS ;
- WhatsApp si un fournisseur est intégré.

Créer un centre de notifications avec statut lu/non lu.

# 21. Module administration et paramétrage

Permettre de gérer :
- informations du complexe ;
- logo ;
- coordonnées ;
- images ;
- horaires ;
- jours de fermeture ;
- installations ;
- catégories ;
- tarifs ;
- créneaux ;
- durées standard ;
- délais de transition ;
- délais de paiement ;
- conditions d’annulation ;
- règles de remboursement ;
- moyens de paiement ;
- taxes ;
- utilisateurs ;
- rôles ;
- permissions ;
- modèles de notifications ;
- paramètres généraux.

Prévoir un journal d’audit pour tracer les opérations sensibles.

Les règles configurables ne doivent pas être codées en dur.

# 22. Modèle de données initial

Concevoir un modèle relationnel MySQL cohérent avec Prisma.

Prévoir au minimum les entités suivantes, à compléter et normaliser selon les besoins réels.

**Identité**
- User
- Role
- Permission
- UserRole
- RolePermission
- Customer
- Beneficiary
- Employee
- Coach
- RefreshToken ou Session

**Infrastructures**
- Facility
- FacilityCategory
- FacilityImage
- Equipment
- FacilityEquipment
- FacilitySchedule
- FacilityClosure
- Maintenance

**Réservations**
- Booking
- BookingParticipant
- BookingHold
- Availability
- TimeSlot
- BookingPrice

**Gym**
- SubscriptionPlan
- Subscription
- TrainingSession
- GroupClass
- ClassEnrollment
- CoachAvailability
- AccessLog

**Piscine**
- PoolEntry
- GroupBooking
- PoolEvent

**Paiements**
- Payment
- PaymentAttempt
- PaymentWebhookEvent
- Refund
- Invoice
- Receipt

**Bar et stocks**
- Product
- ProductCategory
- RestaurantTable
- Order
- OrderItem
- Stock
- StockMovement
- Supplier
- PurchaseOrder
- PurchaseOrderItem

**Finances**
- CashRegister
- CashSession
- CashTransaction
- Expense
- ExpenseCategory

**Ressources humaines**
- Attendance
- LeaveRequest
- EmployeeSchedule

**Système**
- Notification
- AuditLog
- Setting
- Promotion
- DiscountCode

Respecter :
- les relations ;
- les contraintes d’intégrité ;
- les index ;
- les enums ;
- les champs `createdAt` et `updatedAt` ;
- les suppressions logiques lorsque pertinentes ;
- l’historisation des opérations financières.

Ne pas créer artificiellement des entités redondantes. Documenter les choix de modélisation.

# 23. Architecture du code

Adopter une architecture modulaire par domaine métier.

Arborescence indicative :

```text
src/
  app/
    (public)/
    (auth)/
    (client)/
    (admin)/
    api/
  components/
    ui/
    shared/
    layout/
    forms/
    tables/
  modules/
    auth/
    users/
    customers/
    employees/
    facilities/
    bookings/
    gym/
    pool/
    subscriptions/
    payments/
    cashier/
    restaurant/
    inventory/
    suppliers/
    expenses/
    hr/
    maintenance/
    reporting/
    notifications/
    settings/
  lib/
    prisma/
    auth/
    permissions/
    validations/
    storage/
    utils/
  hooks/
  types/
  config/
```

Chaque module doit contenir, lorsque pertinent :
- components ;
- services ;
- repositories ;
- validations ;
- types ;
- hooks.

Séparer clairement la présentation, la logique métier, l’accès aux données, la validation et les autorisations.

Ne pas concentrer toute la logique dans les composants React ou les Route Handlers.

# 24. Design et expérience utilisateur

Créer une identité visuelle premium, moderne, élégante et professionnelle.

## Vitrine
- design commercial ;
- photographies immersives ;
- cartes élégantes ;
- navigation intuitive ;
- approche mobile first.

## Back-office

Organiser la navigation avec les menus suivants :

**TABLEAU DE BORD**
- Vue générale.

**EXPLOITATION**
- Réservations.
- Calendriers.
- Installations.
- Activités.
- Maintenance.

**CLIENTÈLE**
- Clients.
- Bénéficiaires.
- Abonnements.
- Historique.

**FINANCES**
- Caisse.
- Ventes.
- Paiements.
- Factures.
- Dépenses.
- Remboursements.

**BAR-RESTAURANT**
- Commandes.
- Tables.
- Produits.
- Menus.
- Ventes.

**STOCKS ET ACHATS**
- Articles.
- Mouvements.
- Fournisseurs.
- Approvisionnements.

**RESSOURCES HUMAINES**
- Personnel.
- Présences.
- Congés.
- Plannings.

**RAPPORTS**
- Chiffre d’affaires.
- Performance.
- Taux d’occupation.
- Dépenses.
- Exports.

**ADMINISTRATION**
- Utilisateurs.
- Rôles.
- Permissions.
- Paramètres.
- Tarification.
- Notifications.
- Journal d’audit.

Utiliser shadcn/ui comme base des composants.

Prévoir :
- responsive design ;
- dark mode ;
- tables avec recherche, filtres et pagination ;
- formulaires validés ;
- modales ;
- confirmations ;
- toasts ;
- skeleton loading ;
- empty states ;
- breadcrumbs ;
- accessibilité.

Langue : français. Devise initiale : XOF. Fuseau horaire configurable, initialement `Africa/Lome` ou `Africa/Dakar` selon la localisation réelle du complexe.

# 25. Exigences de qualité et sécurité

Respecter impérativement :
1. TypeScript strict.
2. Éviter `any` sans justification.
3. Principe DRY.
4. Composants réutilisables.
5. Validation systématique côté serveur.
6. Contrôle des permissions côté serveur.
7. Transactions Prisma pour les opérations critiques.
8. Gestion centralisée des erreurs.
9. Logs structurés.
10. Protection des données personnelles.
11. Protection des secrets.
12. Tests unitaires.
13. Tests d’intégration.
14. Tests API.
15. Tests de concurrence.
16. Tests de sécurité.
17. Optimisation des performances.
18. SEO.
19. Accessibilité.

Ne jamais faire confiance aux montants, statuts ou rôles transmis par le frontend. Les montants doivent être recalculés et validés côté serveur.

# 26. Tests et critères de recette

Prévoir des tests couvrant notamment :

## Réservations
- réservation d’un créneau disponible ;
- refus d’un créneau déjà occupé ;
- chevauchement partiel ;
- réservations simultanées ;
- blocage temporaire pendant le paiement ;
- expiration et libération ;
- annulation autorisée ;
- maintenance ;
- réservation sur place ;
- indépendance des calendriers.

## Paiements
- paiement initié ;
- paiement confirmé ;
- paiement échoué ;
- webhook répété ;
- double notification ;
- remboursement.

## Permissions
- accès autorisé ;
- accès refusé ;
- isolation des données entre clients ;
- protection des informations financières ;
- permissions administratives.

## Stocks
- vente ;
- diminution automatique ;
- approvisionnement ;
- ajustement ;
- alerte de rupture.

## Reporting
- calcul des recettes ;
- calcul des dépenses ;
- filtres ;
- export PDF ;
- export Excel.

# 27. Méthodologie de développement

Ne développe pas toute l’application en un seul bloc.

Procède par phases.

## Phase 1 — Analyse et conception
- analyse fonctionnelle ;
- identification des acteurs ;
- diagrammes de cas d’utilisation ;
- règles métier ;
- identification des ambiguïtés.

## Phase 2 — Architecture
- architecture technique ;
- architecture Vercel ;
- modèle relationnel ;
- diagramme ERD ;
- schéma Prisma ;
- matrice des permissions ;
- arborescence.

## Phase 3 — Socle technique
- initialisation Next.js ;
- TypeScript ;
- Tailwind ;
- shadcn/ui ;
- Prisma ;
- MySQL 8.0 ;
- JWT ;
- RBAC ;
- layouts ;
- variables d’environnement.

## Phase 4 — Interfaces
- vitrine publique ;
- authentification ;
- espace client ;
- back-office ;
- dashboard.

## Phase 5 — Modules métier
- clients ;
- installations ;
- réservations ;
- gym ;
- piscine ;
- paiements ;
- caisse ;
- restaurant ;
- stocks ;
- dépenses ;
- fournisseurs ;
- RH ;
- maintenance.

## Phase 6 — Automatisations et reporting
- intégration TMoney ;
- webhooks ;
- notifications ;
- cron jobs ;
- expiration des réservations ;
- rapports ;
- exports.

## Phase 7 — Tests et validation
- tests fonctionnels ;
- tests de sécurité ;
- tests de concurrence ;
- optimisation ;
- recette métier.

## Phase 8 — Mise en production
- déploiement Vercel ;
- configuration MySQL ;
- domaines ;
- variables de production ;
- monitoring ;
- sauvegardes ;
- documentation.

# 28. Livrables attendus

Préparer :
- application web complète ;
- code source ;
- schéma Prisma ;
- migrations MySQL ;
- documentation API ;
- documentation technique ;
- guide utilisateur ;
- guide administrateur ;
- README ;
- `.env.example` ;
- configuration Vercel ;
- procédure de déploiement ;
- procédure de sauvegarde et restauration ;
- documentation d’intégration TMoney.

# 29. Règles de collaboration avec Cursor

Tu es le responsable technique du projet.

Tu dois impérativement :
- analyser le projet existant avant toute modification ;
- respecter son organisation lorsqu’elle est pertinente ;
- ne pas supprimer du code sans analyser son impact ;
- expliquer les décisions architecturales importantes ;
- développer un module à la fois ;
- respecter les conventions ;
- vérifier les dépendances ;
- vérifier les types ;
- vérifier les API ;
- exécuter les tests ;
- corriger les erreurs ;
- documenter les fonctionnalités.

Pour chaque module développé, présenter :
1. objectif ;
2. règles métier ;
3. modèle de données ;
4. API ;
5. permissions ;
6. interfaces ;
7. tests ;
8. critères de validation.

Ne jamais inventer de règles métier lorsque les informations manquent. Poser une question ciblée lorsqu’une décision peut avoir un impact important.

# 30. Première instruction à exécuter

Commence par analyser le projet existant.

Ne développe pas encore les modules métier.

Effectue uniquement les travaux suivants :

1. Audit de la structure existante.
2. Analyse fonctionnelle consolidée.
3. Identification des acteurs.
4. Diagrammes de cas d’utilisation.
5. Architecture technique Next.js compatible Vercel.
6. Architecture de la base MySQL 8.0.
7. Diagramme entité-association (ERD).
8. Proposition du schéma Prisma.
9. Matrice des rôles et permissions.
10. Arborescence complète du projet.
11. Découpage des modules et sous-modules.
12. Plan de développement par sprints.
13. Identification des points métier à confirmer.

Présente les résultats de manière structurée et attends ma validation avant de commencer l’implémentation.

---

# 31. Points métier à confirmer avant ou pendant le développement

Ne bloque pas l’analyse technique sur ces points, mais ne prends pas de décision métier arbitraire.

Les éléments suivants doivent être confirmés :
- tarifs de chaque activité ;
- horaires d’ouverture ;
- durées standard des réservations ;
- durée des blocages pendant le paiement ;
- délais de transition entre réservations ;
- conditions d’annulation et de remboursement ;
- règles de renouvellement des abonnements ;
- capacités maximales de la piscine et des cours collectifs ;
- modalités exactes de l’intégration TMoney ;
- canaux de notification souhaités ;
- règles de validation des dépenses ;
- activation éventuelle de la fidélisation ;
- modes de paiement autorisés au bar ;
- fuseau horaire et localisation exacte du complexe.

# OBJECTIF FINAL

Construire une véritable plateforme professionnelle de gestion d’un complexe sportif et de loisirs, comprenant une vitrine commerciale, un espace client et un back-office complet.

L’application doit être réellement fonctionnelle, sécurisée, évolutive, basée sur Next.js et MySQL 8.0, et déployée sur Vercel.
