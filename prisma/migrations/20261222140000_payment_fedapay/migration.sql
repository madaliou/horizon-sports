-- Paiement en ligne des abonnements gym via FedaPay (Mixx by Yas, Moov, carte).
ALTER TABLE `Payment` MODIFY `method` ENUM('TMONEY', 'FEDAPAY', 'CASH', 'BANK_TRANSFER', 'OTHER') NOT NULL;
