-- AlterTable
ALTER TABLE `ComplexProfile` ADD COLUMN `descriptionEn` TEXT NULL,
    ADD COLUMN `sloganEn` VARCHAR(200) NULL;

-- AlterTable
ALTER TABLE `Facility` ADD COLUMN `descriptionEn` TEXT NULL,
    ADD COLUMN `nameEn` VARCHAR(160) NULL,
    ADD COLUMN `usageConditionsEn` TEXT NULL;

-- AlterTable
ALTER TABLE `FacilityCategory` ADD COLUMN `nameEn` VARCHAR(120) NULL;

-- AlterTable
ALTER TABLE `FacilityClosure` ADD COLUMN `reasonEn` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `FacilityImage` ADD COLUMN `altEn` VARCHAR(180) NULL;

-- AlterTable
ALTER TABLE `GroupClass` ADD COLUMN `titleEn` VARCHAR(180) NULL;

-- AlterTable
ALTER TABLE `PriceRule` ADD COLUMN `labelEn` VARCHAR(160) NULL;

-- AlterTable
ALTER TABLE `Promotion` ADD COLUMN `descriptionEn` TEXT NULL,
    ADD COLUMN `titleEn` VARCHAR(180) NULL;

-- AlterTable
ALTER TABLE `SubscriptionPlan` ADD COLUMN `descriptionEn` TEXT NULL,
    ADD COLUMN `nameEn` VARCHAR(160) NULL;
