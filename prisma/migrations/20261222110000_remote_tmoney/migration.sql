-- Commande à distance : payée par T-Money dans l'application avant d'arriver à la caisse.
ALTER TABLE `Payment` ADD COLUMN `serviceTicketId` VARCHAR(191) NULL;

ALTER TABLE `ServiceTicket` MODIFY `status` ENUM('AWAITING_PAYMENT', 'AWAITING_BAR', 'IN_KITCHEN', 'READY', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'AWAITING_BAR';

CREATE INDEX `Payment_serviceTicketId_idx` ON `Payment`(`serviceTicketId`);

ALTER TABLE `Payment` ADD CONSTRAINT `Payment_serviceTicketId_fkey` FOREIGN KEY (`serviceTicketId`) REFERENCES `ServiceTicket`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
