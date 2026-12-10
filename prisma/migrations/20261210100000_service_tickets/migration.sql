-- CreateTable
CREATE TABLE `ServiceTicket` (
    `id` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(16) NOT NULL,
    `guestName` VARCHAR(120) NOT NULL,
    `tableLabel` VARCHAR(40) NULL,
    `note` VARCHAR(255) NULL,
    `status` ENUM('AWAITING_BAR', 'IN_KITCHEN', 'READY', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'AWAITING_BAR',
    `totalAmount` INTEGER NOT NULL,
    `hasFood` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `acceptedAt` DATETIME(3) NULL,
    `readyAt` DATETIME(3) NULL,
    `paidAt` DATETIME(3) NULL,
    `cancelledAt` DATETIME(3) NULL,

    UNIQUE INDEX `ServiceTicket_reference_key`(`reference`),
    INDEX `ServiceTicket_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceTicketItem` (
    `id` VARCHAR(191) NOT NULL,
    `ticketId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `kind` ENUM('DISH', 'DRINK') NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitAmount` INTEGER NOT NULL,
    `lineAmount` INTEGER NOT NULL,

    INDEX `ServiceTicketItem_ticketId_idx`(`ticketId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ServiceTicketItem` ADD CONSTRAINT `ServiceTicketItem_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `ServiceTicket`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
