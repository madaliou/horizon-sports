-- Dimensions d’une installation (longueur, largeur, revêtement). Vides tant que l’admin ne les saisit pas.
ALTER TABLE `Facility` ADD COLUMN `lengthMeters` DECIMAL(6, 2) NULL;
ALTER TABLE `Facility` ADD COLUMN `widthMeters` DECIMAL(6, 2) NULL;
ALTER TABLE `Facility` ADD COLUMN `surface` VARCHAR(120) NULL;
ALTER TABLE `Facility` ADD COLUMN `surfaceEn` VARCHAR(120) NULL;

-- Activités publiées sur une fiche (match, entraînement…). Tarif propre, sinon celui du lieu.
CREATE TABLE `FacilityActivity` (
    `id` VARCHAR(191) NOT NULL,
    `facilityId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(40) NULL,
    `name` VARCHAR(160) NOT NULL,
    `nameEn` VARCHAR(160) NULL,
    `description` TEXT NULL,
    `descriptionEn` TEXT NULL,
    `durationMinutes` INTEGER NULL,
    `price` INTEGER NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `FacilityActivity_facilityId_code_key`(`facilityId`, `code`),
    INDEX `FacilityActivity_facilityId_sortOrder_idx`(`facilityId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `FacilityActivity` ADD CONSTRAINT `FacilityActivity_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `Facility`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Activités de départ des terrains. Le montant recopié est le tarif déjà publié (jamais un prix inventé).
INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'MATCH', 'Match', 'Match',
       'Un match sur le grand terrain, au créneau de 1 h 30.',
       'A match on the large pitch, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       0, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'FOOTBALL_LARGE'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'MATCH');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'TRAINING', 'Entraînement', 'Training',
       'Une séance d’entraînement sur le grand terrain, au créneau de 1 h 30.',
       'A training session on the large pitch, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       1, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'FOOTBALL_LARGE'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'TRAINING');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'MATCH', 'Match', 'Match',
       'Un match sur le terrain de foot moins grand, au créneau de 1 h 30.',
       'A match on the smaller football pitch, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       0, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'FOOTBALL_SMALL'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'MATCH');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'TRAINING', 'Entraînement', 'Training',
       'Une séance d’entraînement sur le terrain de foot moins grand, au créneau de 1 h 30.',
       'A training session on the smaller football pitch, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       1, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'FOOTBALL_SMALL'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'TRAINING');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'SINGLES', 'Simple', 'Singles',
       'Un jeu en simple sur le terrain de tennis, au créneau de 1 h 30.',
       'A singles game on the tennis court, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       0, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'TENNIS'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'SINGLES');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'DOUBLES', 'Double', 'Doubles',
       'Un jeu en double sur le terrain de tennis, au créneau de 1 h 30.',
       'A doubles game on the tennis court, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       1, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'TENNIS'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'DOUBLES');

INSERT INTO `FacilityActivity` (`id`, `facilityId`, `code`, `name`, `nameEn`, `description`, `descriptionEn`, `durationMinutes`, `price`, `sortOrder`, `active`, `updatedAt`)
SELECT UUID(), f.`id`, 'MATCH', 'Match', 'Match',
       'Un match sur le terrain de basket-ball, au créneau de 1 h 30.',
       'A match on the basketball court, on a 1 h 30 slot.',
       90,
       (SELECT p.`amount` FROM `PriceRule` p WHERE p.`facilityId` = f.`id` AND p.`active` = true ORDER BY p.`amount` ASC LIMIT 1),
       0, true, CURRENT_TIMESTAMP(3)
FROM `Facility` f
WHERE f.`code` = 'BASKETBALL'
  AND NOT EXISTS (SELECT 1 FROM `FacilityActivity` a WHERE a.`facilityId` = f.`id` AND a.`code` = 'MATCH');
