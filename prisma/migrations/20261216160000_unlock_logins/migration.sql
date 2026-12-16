-- Débloque les comptes verrouillés par trop d’essais de connexion.
UPDATE `User`
SET `failedLoginCount` = 0, `lockedUntil` = NULL
WHERE `lockedUntil` IS NOT NULL OR `failedLoginCount` > 0;
