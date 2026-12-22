-- Les tables du restaurant portent le nom d’un site touristique du Togo.
ALTER TABLE `ServiceTicket` MODIFY `tableLabel` VARCHAR(80) NULL;

CREATE TABLE `DiningSpot` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `nameEn` VARCHAR(80) NOT NULL DEFAULT '',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `DiningSpot_name_key`(`name`),
    INDEX `DiningSpot_active_sortOrder_idx`(`active`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `DiningSpot` (`id`, `name`, `nameEn`, `sortOrder`, `active`, `createdAt`, `updatedAt`) VALUES
    ('spot_tamberma', 'Tamberma', 'Tamberma', 0, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_tata_somba', 'Tata Somba', 'Tata Somba', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_kpime', 'Cascade de Kpimé', 'Kpime Waterfall', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_wome', 'Cascade de Womé', 'Wome Waterfall', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_agou', 'Mont Agou', 'Mount Agou', 4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_lac_togo', 'Lac Togo', 'Lake Togo', 5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_aneho', 'Aného', 'Aneho', 6, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('spot_fazao', 'Fazao', 'Fazao', 7, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));
