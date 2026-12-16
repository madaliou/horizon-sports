-- CreateTable
CREATE TABLE `MenuSection` (
    `id` VARCHAR(191) NOT NULL,
    `part` ENUM('RESTAURANT', 'BAR') NOT NULL,
    `block` ENUM('FAMILY', 'SIDES', 'DRINKS') NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `house` VARCHAR(40) NULL,
    `houseTitleFr` VARCHAR(120) NOT NULL DEFAULT '',
    `houseTitleEn` VARCHAR(120) NOT NULL DEFAULT '',
    `houseTextFr` VARCHAR(255) NOT NULL DEFAULT '',
    `houseTextEn` VARCHAR(255) NOT NULL DEFAULT '',
    `titleFr` VARCHAR(120) NOT NULL,
    `titleEn` VARCHAR(120) NOT NULL,
    `textFr` VARCHAR(255) NOT NULL DEFAULT '',
    `textEn` VARCHAR(255) NOT NULL DEFAULT '',
    `cover` VARCHAR(180) NOT NULL DEFAULT '',
    `wide` BOOLEAN NOT NULL DEFAULT false,
    `heading` BOOLEAN NOT NULL DEFAULT true,
    `split` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MenuSection_code_key`(`code`),
    INDEX `MenuSection_part_sortOrder_idx`(`part`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MenuItem` (
    `id` VARCHAR(191) NOT NULL,
    `sectionId` VARCHAR(191) NOT NULL,
    `nameFr` VARCHAR(180) NOT NULL,
    `nameEn` VARCHAR(180) NOT NULL,
    `detailFr` VARCHAR(255) NOT NULL DEFAULT '',
    `detailEn` VARCHAR(255) NOT NULL DEFAULT '',
    `price` INTEGER NOT NULL,
    `image` VARCHAR(180) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MenuItem_sectionId_sortOrder_idx`(`sectionId`, `sortOrder`),
    INDEX `MenuItem_nameFr_idx`(`nameFr`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MenuItem` ADD CONSTRAINT `MenuItem_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `MenuSection`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
