-- AlterTable : l'e-mail devient facultatif (un compte peut n'avoir qu'un nom d'utilisateur).
-- Aucune donnée n'est modifiée : tous les e-mails existants restent en place, l'index unique aussi.
-- MySQL accepte plusieurs NULL dans un index unique.
ALTER TABLE `User` MODIFY `email` VARCHAR(255) NULL;
