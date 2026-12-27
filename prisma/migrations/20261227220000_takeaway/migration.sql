-- Le client indique s'il consomme sur place ou s'il emporte la commande.
ALTER TABLE `ServiceTicket` ADD COLUMN `takeaway` BOOLEAN NOT NULL DEFAULT false;
