-- AlterTable : code d'une offre fixe (piscine : ADULT, CHILD, GROUP, EVENT). Nullable, rien n'est modifié.
ALTER TABLE `PriceRule` ADD COLUMN `code` VARCHAR(40) NULL;

-- CreateIndex : MySQL accepte plusieurs NULL, les tarifs libres restent possibles.
CREATE UNIQUE INDEX `PriceRule_facilityId_code_key` ON `PriceRule`(`facilityId`, `code`);

-- Données de départ, posées seulement si elles n'existent pas encore. Aucun tarif existant n'est modifié.
-- Les montants sont modifiables ensuite directement dans la table PriceRule.
-- (Mêmes valeurs que prisma/catalog.ts, utilisé par le seed d'une base neuve.)

-- Terrains réservables sans aucun tarif : 30 000 F CFA le créneau de 1 h 30 (25 000 pour le terrain de foot moins grand).
INSERT INTO `PriceRule` (`id`, `facilityId`, `label`, `labelEn`, `amount`, `currency`, `durationMinutes`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'Créneau de 1 h 30', '1 h 30 slot',
       CASE f.`code` WHEN 'FOOTBALL_SMALL' THEN 25000 ELSE 30000 END,
       'XOF', 90, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`bookingMode` = 'EXCLUSIVE'
  AND f.`deletedAt` IS NULL
  AND NOT EXISTS (SELECT 1 FROM `PriceRule` p WHERE p.`facilityId` = f.`id`);

-- Piscine : les quatre offres, chacune seulement si son code n'existe pas déjà.
INSERT INTO `PriceRule` (`id`, `facilityId`, `code`, `label`, `labelEn`, `amount`, `currency`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'ADULT', 'Entrée adulte', 'Adult entry', 2000, 'XOF', true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'POOL'
  AND NOT EXISTS (SELECT 1 FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`code` = 'ADULT');

INSERT INTO `PriceRule` (`id`, `facilityId`, `code`, `label`, `labelEn`, `amount`, `currency`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'CHILD', 'Entrée enfant', 'Child entry', 1000, 'XOF', true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'POOL'
  AND NOT EXISTS (SELECT 1 FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`code` = 'CHILD');

INSERT INTO `PriceRule` (`id`, `facilityId`, `code`, `label`, `labelEn`, `amount`, `currency`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'GROUP', 'Groupe', 'Group', 15000, 'XOF', true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'POOL'
  AND NOT EXISTS (SELECT 1 FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`code` = 'GROUP');

INSERT INTO `PriceRule` (`id`, `facilityId`, `code`, `label`, `labelEn`, `amount`, `currency`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'EVENT', 'Événement', 'Event', 25000, 'XOF', true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'POOL'
  AND NOT EXISTS (SELECT 1 FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`code` = 'EVENT');
