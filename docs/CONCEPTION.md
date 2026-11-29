# Conception — Horizon Sports

Statut : direction **Club** validée. Le socle et la vitrine sont en place, en français et en anglais. L’administration ouvre sur le tableau de bord, la fiche du complexe, les installations (horaires et tarifs), la liste des clients et les comptes.

Référence fonctionnelle : `PROJECT_SPEC.md` v1.0.  
Schéma : `prisma/schema.prisma`.

Ce document tranche les choix techniques. Il ne tranche pas les règles métier encore ouvertes (section 13). Tant qu’une règle n’est pas confirmée, le code devra échouer de façon explicite plutôt que d’inventer un tarif, un délai ou un taux.

---

## 1. Audit de l’existant

Le dépôt ne contient que `PROJECT_SPEC.md`. Il n’y a ni application, ni schéma, ni dépendances, ni historique de code à préserver.

Conséquence : le socle Next.js peut être créé proprement, sans migration d’un existant. La première ligne de code attend la validation de ce document.

| Constat | Effet |
| --- | --- |
| Dépôt vierge | Pas de dette à contourner |
| MySQL 8 imposé | Pas de contrainte d’exclusion PostgreSQL pour les créneaux |
| Vercel imposé | Pas de processus permanent, pas de fichier local, pas de `setTimeout` métier |
| TMoney sans documentation marchande | Aucun client de paiement inventé |
| Tarifs, horaires et délais non fournis | Paramètres obligatoires, sans valeur par défaut métier |

## 2. Analyse fonctionnelle

Trois espaces, une seule application, un seul service métier par opération.

| Espace | Accès | Rôle |
| --- | --- | --- |
| Public | Anonyme | Vitrine, disponibilités, tarifs publiés, entrée vers l’inscription |
| Client | Compte `CLIENT` | Réservation, abonnement, paiement, historique, bénéficiaires |
| Administration | Rôles personnel | Exploitation, caisse, stocks, RH, paramètres |

Un client créé au guichet peut exister sans compte. Le compte (`User`) est exigé seulement pour réserver ou payer en ligne. Le personnel relie ensuite le compte à la fiche `Customer`.

Les terrains (grand football, petit football, tennis, basketball) partagent un seul moteur de réservation. Leurs calendriers sont indépendants parce que chaque terrain a ses propres lignes. La piscine n’entre pas dans ce moteur : entrées, groupes et événements ont leurs propres tables. La salle de gym non plus : elle vit par les abonnements, les cours et les séances de coach.

Dépendances qui imposent l’ordre de construction :

1. Identité, rôles, paramètres, fiche du complexe.
2. Installations, horaires, fermetures, tarifs.
3. Clients et bénéficiaires.
4. Réservations, avec la maintenance comme source de blocage.
5. Gym, sur les réservations de coach et les cours.
6. Piscine, à part : entrées, groupes, événements.
7. Paiements, puis caisse.
8. Produits, ventes, stocks, achats.
9. Dépenses, RH.
10. Notifications, cron, rapports.

Le reporting lit les modules précédents. Il ne les précède pas.

### Définitions financières

Ces définitions sont des choix de modèle, à confirmer s’ils ne collent pas à la comptabilité voulue.

| Notion | Source | Ce qu’elle n’est pas |
| --- | --- | --- |
| Chiffre d’affaires | `Payment` au statut `SUCCESS`, diminué des `Refund` au statut `COMPLETED` | Le fond de caisse, ni une dépense |
| Encaissement | `CashTransaction` de type entrée, rattaché à un paiement quand il vient d’une vente | Le chiffre d’affaires des ventes TMoney non passées en caisse |
| Dépense | `Expense` au statut `PAID` | Une dépense `APPROVED` mais non encore payée |
| Résultat | Chiffre d’affaires net moins dépenses payées | L’écart de caisse |
| Écart de caisse | `countedAmount - expectedAmount` sur la session | Une recette |

Une vente bar payée en caisse crée un `Payment` et une `CashTransaction`. Le tableau de bord ne somme pas les deux.

## 3. Acteurs

Quatorze rôles, plusieurs rôles possibles par utilisateur. Les permissions s’additionnent.

| Acteur | Espace | Responsabilité principale |
| --- | --- | --- |
| Visiteur | Public | Consulte, puis crée un compte pour réserver |
| CLIENT | Client | Ses réservations, ses bénéficiaires, ses paiements |
| AGENT_ACCUEIL | Admin | Clients, réservations au guichet, contrôle d’accès |
| CAISSIER | Admin | Encaissement et session de caisse |
| RESPONSABLE_GYM | Admin | Abonnements, cours, accès gym |
| RESPONSABLE_PISCINE | Admin | Entrées, groupes, validation des événements |
| RESPONSABLE_TERRAINS | Admin | Calendriers football, tennis, basketball |
| RESPONSABLE_RESTAURANT | Admin | Commandes, tables, ventes bar |
| COACH | Admin | Ses séances et ses cours |
| GESTIONNAIRE_STOCK | Admin | Stocks, fournisseurs, réceptions |
| COMPTABLE | Admin | Dépenses, remboursements, exports |
| RESPONSABLE_RH | Admin | Personnel, présences, congés, salaires |
| MANAGER | Admin | Exploitation et validation opérationnelle |
| ADMIN | Admin | Paramétrage et utilisateurs, hors règle salariale à confirmer |
| SUPER_ADMIN | Admin | Accès complet, y compris les salaires |

Le visiteur n’est pas un rôle en base.

## 4. Cas d’utilisation

### Public et client

| Cas | Acteur | Résultat attendu |
| --- | --- | --- |
| Consulter une installation | Visiteur | Fiche, tarifs, horaires. Disponibilités seulement pour les terrains |
| Créer un compte | Visiteur | `User` + `Customer` liés |
| Réserver un terrain | Client | `Booking` en `HOLD` jusqu’au paiement. La piscine n’a pas ce parcours |
| Payer | Client | Le statut passe à `CONFIRMED` seulement après preuve serveur |
| Annuler | Client | Accepté uniquement si la règle d’annulation configurée le permet |
| Gérer un bénéficiaire | Client | Le bénéficiaire réserve sous le compte payeur |
| Consulter l’historique | Client | Ses réservations, abonnements, paiements, reçus |

### Exploitation

| Cas | Acteur | Résultat attendu |
| --- | --- | --- |
| Réserver au guichet | Accueil | Même service que le parcours en ligne |
| Bloquer un créneau | Responsable | `Booking` de type `ADMIN_BLOCK`, sans paiement |
| Scanner un accès | Accueil, gym | `AccessLog` accordé ou refusé, avec motif |
| Enregistrer une entrée piscine | Accueil, responsable piscine | `PoolEntry` ou `PoolGroupVisit`, sans créneau |
| Valider un événement piscine | Responsable piscine | `PoolEvent` passe de `PENDING` à `APPROVED` ou `REJECTED` |
| Ouvrir et clôturer la caisse | Caissier | Session, fond, écart |
| Vendre au bar | Restaurant, caisse | Stock diminué dans la même transaction que la vente |
| Réceptionner un achat | Stock | Mouvement d’entrée et quantité mise à jour |
| Déclarer une maintenance bloquante | Exploitation | L’installation refuse les nouvelles réservations sur la période |
| Valider une dépense | Comptable, manager | Statut `APPROVED` ou `REJECTED`, puis `PAID` |
| Lire un rapport | Manager, comptable | Agrégats lus en base, jamais des chiffres saisis à la main |

### Parcours critique : réservation et paiement

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant Service
  participant MySQL
  Client->>API: Choisit un créneau
  API->>Service: createHold
  Service->>MySQL: Transaction, verrou du jour, contrôle de chevauchement
  MySQL-->>Service: HOLD créé avec expiration
  Service-->>Client: Créneau bloqué
  Client->>API: Retour navigateur après paiement
  API-->>Client: Lecture du statut seulement
  Note over API, MySQL: La confirmation vient du webhook ou de l'encaissement caisse, jamais du retour navigateur
```

Le contrôle de disponibilité ignore les `HOLD` expirés au moment de la lecture. Le cron ne fait que nettoyer. Un `setTimeout` n’est pas une garantie.

## 5. Architecture technique

Monolithe Next.js sur Vercel. MySQL 8 managé à l’extérieur. Fichiers dans un stockage objet (Vercel Blob).

```text
Navigateur
  -> Server Components et Route Handlers Next.js
    -> validation Zod
    -> contrôle de permission
    -> service métier
      -> repository Prisma
        -> MySQL 8
    -> StorageProvider, PaymentProvider, MailProvider, SmsProvider
Cron Vercel -> les mêmes services
```

| Sujet | Choix |
| --- | --- |
| Framework | Next.js App Router, TypeScript strict, Tailwind. shadcn/ui n’est pas imposé |
| Données | Prisma, MySQL 8 avec clés étrangères et transactions |
| Connexion serverless | `DATABASE_URL` via pool compatible Vercel, `DIRECT_DATABASE_URL` pour les migrations |
| Auth | JWT d’accès court en cookie HttpOnly, refresh JWT avec `jti` en base, rotation et révocation de famille |
| Mots de passe | Argon2id, paramètres OWASP retenus à l’installation selon le binaire compatible Vercel |
| CSRF | Cookie `SameSite=Lax`, contrôle `Origin` sur chaque mutation |
| Sessions | Table `RefreshToken` et `LoginAttempt`. Rien dans `localStorage` |
| Fichiers | `StoredFile` + Blob. Types et tailles contrôlés. Pas de disque Vercel |
| Jobs | Cron Vercel signé par `CRON_SECRET`. Inngest ou Trigger.dev seulement si un flux exige des reprises que le cron ne couvre pas |
| Paiement en ligne | Interface `PaymentProvider`. TMoney branché uniquement avec la doc marchande. Pas de faux succès |
| Argent | Entier XOF (`Int`). Affichage `10 000`, sans virgule. Jamais de flottant |
| Temps | Instants en UTC. Heures d’ouverture en heure murale. Fuseau lu dans `ComplexProfile.timezone` |
| Identifiants | Code, schéma et API en anglais. Interface et messages en français |
| Langues | Vitrine et espace compte en français à la racine (`/installations`) et en anglais sous `/en` (`/en/installations`). Segment `[lang]` et `next/root-params`. Textes d’interface dans `src/i18n/dictionaries`. Textes saisis en base dans des colonnes `…En` à côté du français ; un champ anglais vide reprend le français. Administration en français, avec les deux versions saisies côte à côte |
| Erreurs | Erreurs métier typées, journal structurées, `AuditLog` pour les opérations sensibles |
| Tests | Vitest. Concurrence sur MySQL réel pour les créneaux et le stock |

Prisma 6 correspond à la forme de `datasource` demandée. Si la version installée à l’étape socle exige `prisma.config.ts`, on adaptera le fichier sans changer le modèle.

Fournisseur MySQL : un MySQL 8 qui conserve les clés étrangères et les transactions. Le pool ne doit pas empêcher `SELECT … FOR UPDATE`.

### Sécurité d’accès aux données

Le rôle ne suffit pas.

- Un `CLIENT` ne lit que le `customerId` du jeton. L’identifiant envoyé par le navigateur est ignoré.
- Un `COACH` ne voit que ses séances et ses cours.
- `UserFacilityScope` vide = toutes les installations. Des lignes présentes limitent l’utilisateur à ces installations.
- `Employee.salary` n’est sérialisé qu’avec la permission `employee.salary.view`.

Les montants sont recalculés dans le service à partir de `PriceRule`, `SubscriptionPlan` ou `Product`. Le total affiché par le client n’est pas une source.

## 6. Architecture MySQL

| Sujet | Décision |
| --- | --- |
| Intégrité | Clés étrangères. Suppressions physiques interdites sur les paiements, remboursements, mouvements de stock, journaux d’accès et d’audit |
| Suppression logique | `deletedAt` sur les référentiels : utilisateur, client, bénéficiaire, employé, installation, équipement, produit, fournisseur, table |
| Chevauchement | Pas de contrainte d’exclusion. Verrou de ligne + contrôle dans la transaction |
| Index | Installation + statut + début, client + date, paiement par référence et par statut, stock par produit et date |
| Montants | `INT`, francs CFA entiers. Quantités de stock `DECIMAL(12, 3)` |
| Contraintes SQL complémentaires | À poser dans la première migration : `endsAt > startsAt`, montants positifs, un paiement rattaché à exactement un sujet |

### Concurrence des créneaux

Pour une installation `EXCLUSIVE` :

1. Ouvrir une transaction.
2. Insérer la ligne `FacilityDayLock` du jour local si elle n’existe pas.
3. `SELECT … FOR UPDATE` sur cette ligne.
4. Relire les réservations `HOLD` non expirées, `PENDING_VALIDATION` et `CONFIRMED`, les fermetures, et les maintenances `blocksBooking`.
5. Refuser si les intervalles se chevauchent en tenant compte du délai de transition.
6. Insérer le `Booking`.
7. Valider.

Le délai de transition proposé est un battement **après** la fin : un créneau 15:00–17:00 avec 15 minutes de battement occupe jusqu’à 17:15. La valeur vient de `Facility.transitionMinutes`, elle-même issue du paramétrage, pas d’une constante du code.

`NONE` (salle de gym, piscine, restaurant) ne crée pas de réservation. Le conflit d’un coach passe par `CoachDayLock`. Une fermeture ou une maintenance de la piscine bloque les nouvelles entrées de la journée, sans créer de `Booking`.

Une réservation à cheval sur minuit verrouille les deux dates.

Le même service sert le site et le guichet.

### Stock

`SELECT … FOR UPDATE` sur le produit, insertion d’un `StockMovement`, mise à jour de `Product.quantity` dans la même transaction. La clé unique `(type, referenceType, referenceId, productId)` empêche une vente ou une réception d’être comptée deux fois. `balanceAfter` reste positif.

### Webhook

`PaymentWebhookEvent` est unique sur `(provider, eventId)`. Un second envoi retrouve la ligne et ne confirme pas une deuxième fois. Le statut `REFUNDED` n’est posé que lorsque la somme remboursée égale le montant. Un remboursement partiel laisse le paiement en `SUCCESS`.

## 7. Modèle entité-association

Le détail des champs est le schéma Prisma. Vue du cœur réservation :

```mermaid
erDiagram
  User ||--o| Customer : "compte"
  Customer ||--o{ Beneficiary : "rattache"
  Customer ||--o{ Booking : "reserve"
  Facility ||--o{ Booking : "accueille"
  CoachProfile ||--o{ Booking : "anime"
  Booking ||--o| TrainingSession : "seance"
  Booking ||--o| GroupClass : "occupe un terrain"
  Customer ||--o{ PoolEntry : "entre"
  Customer ||--o{ PoolEvent : "organise"
  PoolEntry ||--o{ Payment : "regle"
  Booking ||--o{ Payment : "regle"
  Payment ||--o{ Refund : "rembourse"
  Payment ||--o| Receipt : "justifie"
  SubscriptionPlan ||--o{ Subscription : "vendue"
  Customer ||--o{ Subscription : "souscrit"
  Product ||--o{ StockMovement : "trace"
  Order ||--o{ OrderItem : "contient"
  Order ||--o{ Payment : "encaisse"
```

### Écarts assumés par rapport à la liste d’entités du cahier

| Entité du cahier | Décision | Raison |
| --- | --- | --- |
| `BookingHold` | Fusionné dans `Booking` au statut `HOLD`, avec `holdExpiresAt` | Une seconde table d’intervalles se désynchronise du calendrier |
| `Availability` | Calculé, pas stocké | Une table de créneaux générés vieillit mal |
| `BookingPrice` | Remplacé par `PriceRule` + montants copiés sur `Booking` | L’historique financier ne doit pas changer quand le tarif change |
| `PoolEntry`, `GroupBooking`, `PoolEvent` | Tables propres : `PoolEntry`, `PoolGroupVisit`, `PoolEvent` | La piscine ne se réserve pas comme un terrain |
| `TrainingSession` | Conservé, lié 1–1 au `Booking` | Le calendrier reste unique, les notes de séance ont leur table |
| `Coach` | `CoachProfile` rattaché à `Employee` | Évite une seconde identité pour la même personne |
| `Session` | `RefreshToken` | Révocation réelle des refresh tokens |
| `Stock` | Quantité courante sur `Product` + journal `StockMovement` | Le journal est la source, la quantité est le cache transactionnel |

`Promotion` est un contenu de vitrine. Il ne modifie pas un prix tant qu’aucune règle métier ne le relie à un tarif. `DiscountCode` est inactif (`active` à faux) tant que la politique de remise n’est pas confirmée.

## 8. Schéma Prisma

Fichier : `prisma/schema.prisma`.

Il couvre l’identité, les clients, le personnel, les installations, les réservations, le gym, la piscine, les paiements, le bar, les stocks, les achats, la caisse, les dépenses, les présences, les congés, les notifications et l’audit.

Invariants portés par les services, pas par le navigateur :

- un paiement référence exactement un sujet : réservation, abonnement, commande, entrée piscine, groupe piscine ou événement piscine ;
- les montants sont des entiers. `10 000` se stocke `10000` et s’affiche avec un séparateur de milliers, sans décimale ;
- un `HOLD` a une expiration ;
- un `CONFIRMED` d’une réservation payante a un paiement `SUCCESS`, sauf blocage administratif qui n’a pas de montant ;
- une inscription refuse le dépassement de `GroupClass.capacity` sous verrou de la ligne du cours ;
- la clé `participantKey` (`c:{customerId}` ou `b:{beneficiaryId}`) empêche le doublon d’inscription, y compris quand le bénéficiaire est vide (MySQL autoriserait plusieurs `NULL` dans un index unique) ;
- le scan d’accès lit `AccessCredential.code`, vérifie l’abonnement, l’installation couverte et écrit `AccessLog`.

Registre de paramètres (`Setting`). Aucune valeur métier n’est préremplie.

| Clé | Usage | Requis avant |
| --- | --- | --- |
| `booking.hold_minutes` | Durée du blocage pendant le paiement | Mise en vente des créneaux |
| `booking.transition_minutes` | Battement par défaut, surchargable par installation | Mise en vente |
| `booking.cancel_before_minutes` | Fenêtre d’annulation client | Annulation en ligne |
| `booking.onsite_pay_later` | Réservation guichet confirmée avant encaissement | Guichet |
| `subscription.expiry_notice_days` | Alerte d’expiration | Cron abonnements |
| `pool.validation_required` | Événements à faire valider | Événements piscine |
| `tax.rate` | Taxe à afficher sur les factures | Facturation |
| `payments.tmoney.enabled` | Interrupteur, faux tant que le marchand n’est pas prêt | Paiement en ligne |
| `payments.bar.methods` | Moyens autorisés au bar | Vente bar |
| `loyalty.enabled` | Fidélisation, faux par défaut | Remises |
| `notify.channels` | Canaux réellement branchés | Notifications externes |

`ComplexProfile.timezone` vide bloque la création de réservation. Le cahier cite `Africa/Lome` ou `Africa/Dakar` : le choix reste ouvert.

## 9. Matrice des rôles et permissions

Les permissions sont des codes stables. Le rôle système est un lot de permissions, modifiable ensuite par un super-admin sans redéploiement. Proposition initiale, à valider.

Permissions sensibles :

| Permission | SUPER_ADMIN | ADMIN | MANAGER | COMPTABLE | RH | Accueil | Caisse | Responsables métier | COACH | CLIENT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `user.manage` | oui | oui | | | | | | | | |
| `settings.manage` | oui | oui | | | | | | | | |
| `employee.salary.view` | oui | | | oui | oui | | | | | |
| `payment.refund` | oui | oui | oui | oui | | | | | | |
| `expense.validate` | oui | oui | oui | oui | | | | | | |
| `audit.view` | oui | oui | | oui | | | | | | |
| `report.export` | oui | oui | oui | oui | | | | | | |

Le reste du catalogue :

| Domaine | Codes |
| --- | --- |
| Clients | `customer.view`, `customer.manage`, `beneficiary.manage` |
| Réservation | `booking.view`, `booking.view.own`, `booking.create`, `booking.update`, `booking.cancel`, `booking.validate`, `booking.block` |
| Gym | `subscription.view`, `subscription.manage`, `subscription.purchase`, `class.manage`, `class.enroll`, `access.scan` |
| Piscine | `pool.entry.create`, `pool.event.validate` |
| Paiement et caisse | `payment.view`, `payment.view.own`, `payment.collect`, `cash.open`, `cash.close`, `cash.view` |
| Bar et stocks | `order.manage`, `product.manage`, `stock.manage`, `supplier.manage` |
| Finance | `expense.create`, `expense.view`, `invoice.manage`, `report.view` |
| RH | `employee.manage`, `employee.view`, `attendance.manage`, `leave.manage`, `leave.request` |
| Technique | `maintenance.manage`, `maintenance.report`, `notification.manage`, `role.manage` |

Affectation proposée :

- **AGENT_ACCUEIL** : clients, bénéficiaires, réservations (hors blocage), lecture paiements, encaissement guichet, scan d’accès, entrées piscine.
- **CAISSIER** : vue clients, vue réservations, encaissement, ouverture et clôture de caisse, commandes. Pas de remboursement.
- **RESPONSABLE_GYM** : clients en lecture, abonnements, cours, scan, rapports en lecture. Périmètre installation gym.
- **RESPONSABLE_PISCINE** : entrées, groupes, validation des événements, rapports en lecture. Pas de calendrier de créneaux.
- **RESPONSABLE_TERRAINS** : réservations, blocages, maintenance des terrains, rapports en lecture.
- **RESPONSABLE_RESTAURANT** : commandes, produits, lecture de stock, rapports en lecture.
- **COACH** : lecture de ses réservations et gestion de ses cours. Le service filtre sur le coach connecté.
- **GESTIONNAIRE_STOCK** : produits, mouvements, fournisseurs, bons de commande.
- **COMPTABLE** : paiements, remboursements, dépenses, factures, caisse en lecture, exports, salaires, fournisseurs.
- **RESPONSABLE_RH** : employés, salaires, présences, congés, plannings. Pas de finance d’exploitation.
- **MANAGER** : exploitation, validation des dépenses et des événements, remboursements, rapports. Pas de gestion des utilisateurs ni des salaires.
- **ADMIN** : tout le catalogue sauf `employee.salary.view`.
- **CLIENT** : `booking.view.own`, `booking.create`, `booking.cancel`, `subscription.purchase`, `class.enroll`, `payment.view.own`.

`ADMIN` sans les salaires est un choix conservateur. Il est dans la liste à confirmer.

## 10. Arborescence

```text
src/
  app/
    (public)/
    (auth)/
    (client)/
    (admin)/
    api/
      auth/
      cron/
      webhooks/payments/
      admin/
    sitemap.ts
    robots.ts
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
    errors/
    logger/
    money/
    time/
  hooks/
  types/
  config/
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
  CONCEPTION.md
```

Chaque module métier expose, quand il a une logique propre : `services/`, `repositories/`, `validations/`, `types/`. Les Route Handlers restent minces : authentifier, valider, autoriser, appeler le service, traduire l’erreur.
## 11. Découpage des modules

| Module | Responsabilité | Dépend de |
| --- | --- | --- |
| `settings` | Fiche du complexe, paramètres, échec explicite si une clé requise manque | socle |
| `auth` / `users` | Inscription, session, rôles, permissions, périmètre d’installation | settings |
| `facilities` | Installations, horaires, fermetures, tarifs, créneaux modèles | settings |
| `customers` | Fiches, bénéficiaires, recherche | auth |
| `bookings` | Disponibilités, holds, confirmation, annulation, blocages, calendrier | facilities, customers, maintenance |
| `subscriptions` / `gym` | Formules, souscriptions, cours, séances coach, QR | bookings, payments |
| `pool` | Entrées, groupes, événements. Aucun créneau | customers, facilities |
| `payments` | Intentions, statuts, webhooks, remboursements, reçus. Fournisseur remplaçable | bookings, subscriptions |
| `cashier` | Sessions, mouvements, écarts | payments, expenses |
| `restaurant` | Tables, commandes, encaissement | payments, inventory, cashier |
| `inventory` | Quantités et mouvements | restaurant, suppliers |
| `suppliers` | Fournisseurs, bons, réceptions | inventory |
| `expenses` | Dépenses et circuit de validation | cashier, suppliers |
| `hr` | Employés, présences, congés, plannings | auth |
| `maintenance` | Incidents et indisponibilité | facilities, bookings |
| `notifications` | Interne d’abord, email et SMS derrière des interfaces | settings |
| `reporting` | Agrégats et exports PDF / Excel | l’ensemble des écritures financières |

`maintenance` est branché dès les réservations, même si ses écrans arrivent plus tard : le service de disponibilité doit déjà lire les blocages.

## Design de la vitrine

shadcn/ui n’est pas retenu pour la vitrine. C’est un kit d’interface d’application : cartes grises, boutons standards, densité de back-office. Une vitrine de complexe sportif a besoin d’une direction propre. Tailwind reste le moteur de style, parce qu’il n’impose pas le dessin.

Direction proposée, nommée **Club** :

- Fond ivoire, texte encre. Le vert pelouse est une accentuation, pas un thème fitness fluo. Le bleu de la piscine vient des photos, pas de l’interface.
- Titres en Fraunces, texte et navigation en Manrope. Les deux sont libres d’usage. On évite Inter et le gris par défaut, qui donnent un rendu de produit SaaS.
- L’accueil est le catalogue des lieux, visible sans action préalable. Le cadre de l’image est fixe. Sans photo, un aplat tient la place. Le texte reste sous l’image, pour qu’une photo la remplace sans rien déplacer.
- Les prix s’affichent `10 000` et `40 000`, avec `F CFA` en retrait. Pas de virgule, pas de décimale.
- La page d’un terrain propose « Réserver ». La page piscine propose les tarifs d’entrée et les événements, sans calendrier de créneau. La gym présente les formules. Le bar présente l’ambiance et la carte.
- Le header est léger, posé sur la photo. Le footer tient les horaires, l’adresse et les pages légales.

Le back-office viendra plus tard, plus dense, toujours en Tailwind. On décidera à ce moment-là s’il faut un kit de tableaux. shadcn reste une option pour cette zone seulement, pas un choix déjà fait.

Cette direction est validée et appliquée aux pages publiques.

## 12. Étapes

On avance une étape à la fois. Chaque étape se regarde avant de passer à la suivante. Pas de découpage en sprints.

| Étape | Travail | On s’arrête quand |
| --- | --- | --- |
| 1. Direction visuelle | Figer la vitrine : typographie, couleurs, structure de l’accueil et d’une fiche | Faite. Direction Club retenue |
| 2. Socle | Next.js, Tailwind, Prisma, MySQL, auth, droits, coquille neutre | Fait. Connexion réelle, route sans droit refusée |
| 3. Vitrine | Pages publiques selon la direction validée, installations lues en base | Faite. Accueil et sept fiches, mobile et grand écran, français et anglais. Tarifs non inventés |
| 4. Clients | Fiches, bénéficiaires, espace client | Un agent crée un client ; le client modifie son profil |
| 5. Terrains | Réservations football, tennis, basketball, séances coach, calendrier | Deux demandes simultanées sur le même créneau : une seule gagne |
| 6. Gym | Formules, souscriptions, cours, scan d’accès | Le cours refuse au-delà de sa capacité |
| 7. Piscine | Entrées, groupes, événements. Hors réservation | Une entrée du jour s’enregistre et se paie sans créneau |
| 8. Paiements et caisse | Fournisseur, caisse, reçus. TMoney seulement avec la doc marchande | Le retour navigateur ne suffit pas à marquer un paiement réussi |
| 9. Bar et achats | Commandes, stock, fournisseurs, réceptions | Deux ventes parallèles ne passent pas le stock sous zéro |
| 10. Charges | Dépenses et maintenance | Une maintenance de terrain bloque le créneau |
| 11. RH | Employés, présences, congés, plannings | Le salaire est absent de la réponse sans permission |
| 12. Pilotage | Notifications, crons, rapports, exports, Vercel, sauvegardes | Les totaux sortent des paiements et des dépenses |

L’étape 1 ne demande aucun tarif. Les tarifs deviennent nécessaires à l’étape 3 pour les afficher, et à l’étape 5 pour vendre un créneau. En attendant, les pages montrent la structure sans inventer de prix.

### Variables d’environnement prévues

`DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `APP_URL`, `CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`.  
Email, SMS et TMoney : variables ajoutées quand le fournisseur est choisi, jamais exposées au navigateur.

### Sauvegardes

Sauvegardes automatiques du MySQL managé, rétention à fixer avec l’hébergeur, restauration testée avant la mise en production. Les fichiers Blob suivent la politique de rétention du stockage objet. Le dépôt Git ne contient pas de dump.

## 13. Points à confirmer

Aucun de ces points n’a reçu de valeur par défaut.

| Sujet | Impact | Avant l’étape |
| --- | --- | --- |
| Direction visuelle | Typographie, couleurs, rythme de l’accueil | 3 |
| Fuseau et adresse réelle du complexe | Jours de verrou et horaires | 5 |
| Horaires d’ouverture par installation | Refus hors plage. Sans horaire, le terrain n’est pas réservable | 5 |
| Tarifs entiers et durées des terrains | `PriceRule`, affichés `10 000` | 3 pour l’affichage, 5 pour la vente |
| Durée du blocage de paiement | `booking.hold_minutes` | 5 |
| Délai de transition | Battement après la fin du créneau | 5 |
| Annulation et remboursement | Fenêtre et montant rendu | 5 et 8 |
| Réservation guichet avant encaissement | Oui ou non | 5 |
| Renouvellement, suspension, séances des abonnements | Cycle de vie `Subscription` | 6 |
| Capacité des cours collectifs | Refus au-delà | 6 |
| Un événement privé ferme-t-il la piscine au public | Fermeture du jour, pas une réservation | 7 |
| Documentation et accès TMoney | Branchement réel | 8 |
| Moyens de paiement du bar | Espèces, TMoney, ou les deux | 9 |
| Taxes applicables et taux | Factures | 8 |
| Qui valide une dépense, et à partir de quel montant | Circuit `Expense` | 10 |
| Qui peut voir les salaires, `ADMIN` inclus ou non | Permission salariale | 11 |
| Canaux de notification souhaités | Email, SMS, WhatsApp | 12 |
| Fidélisation et codes de remise | `DiscountCode` reste inactif | Plus tard |
| Vente bar rattachée à un client ou anonyme | `Order.customerId` | 9 |
| Le restaurant se réserve-t-il comme une installation | Aujourd’hui non : tables et commandes | 9 |
| Politique de no-show | Statut prévu, règle non écrite | 5 |
| Mineurs et bénéficiaires | Champs prévus, règle d’âge absente | 4 |
| Unicité du téléphone client | Index simple, pas de contrainte unique | 4 |

## Décisions techniques proposées

1. `Booking` réservé aux terrains, aux séances coach et aux blocages. La piscine a `PoolEntry`, `PoolGroupVisit` et `PoolEvent`.
2. Verrous `FacilityDayLock` et `CoachDayLock` plutôt qu’une isolation sérialisable globale.
3. `Customer` distinct de `User`, pour le guichet sans compte.
4. Le coach est un profil d’employé.
5. Montants entiers en francs CFA. `10000` s’affiche `10 000`. Le prix est copié sur la pièce au moment de la vente.
6. Vitrine dessinée à la main, direction Club. Tailwind sans shadcn imposé.
7. Site unique (`ComplexProfile`), pas de multi-tenant.
8. Permissions globales, plus un périmètre optionnel par installation.
9. Paramètres en base. Absence d’une clé requise = erreur, pas une valeur inventée.
10. Pas d’implémentation TMoney avant la documentation officielle.
11. Rapports calculés depuis les écritures. Aucune statistique de démonstration présentée comme réelle.

## Hors périmètre tant que ce n’est pas demandé

Application mobile native, multi-complexes, comptabilité générale, paie complète, programme de fidélité, terminal TMoney simulé, serveur Node permanent.
