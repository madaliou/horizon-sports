-- AlterTable : nom d'utilisateur pour se connecter, en plus de l'e-mail. Nullable, aucun compte existant n'est modifié.
ALTER TABLE `User` ADD COLUMN `username` VARCHAR(40) NULL;

-- CreateIndex : MySQL accepte plusieurs NULL, les comptes sans nom d'utilisateur restent valides.
CREATE UNIQUE INDEX `User_username_key` ON `User`(`username`);
