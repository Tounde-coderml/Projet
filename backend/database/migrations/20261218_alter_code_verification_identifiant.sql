-- Autorise la récupération administrateur avec une adresse e-mail comme identifiant.
ALTER TABLE CodeVerification
  MODIFY COLUMN matricule VARCHAR(150) NOT NULL;
