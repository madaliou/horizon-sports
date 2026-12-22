-- Commande sur place (QR code de table) ou à distance (payée avant la préparation).
ALTER TABLE `DiningSpot` ADD COLUMN `token` VARCHAR(32) NULL;
UPDATE `DiningSpot` SET `token` = LOWER(SUBSTRING(MD5(CONCAT(`id`, RAND(), UUID())), 1, 24));
ALTER TABLE `DiningSpot` MODIFY `token` VARCHAR(32) NOT NULL;
CREATE UNIQUE INDEX `DiningSpot_token_key` ON `DiningSpot`(`token`);

ALTER TABLE `ServiceTicket`
    ADD COLUMN `remote` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `phone` VARCHAR(30) NULL,
    ADD COLUMN `prepaidAt` DATETIME(3) NULL;
