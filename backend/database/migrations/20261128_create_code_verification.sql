-- Migration à exécuter explicitement après vérification de la base cible.
-- Une ligne par matricule et type permet de conserver les compteurs de limitation.
CREATE TABLE IF NOT EXISTS CodeVerification (
    id_code BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    matricule VARCHAR(30) NOT NULL,
    type_verification ENUM('ACTIVATION', 'RECUPERATION') NOT NULL,
    email_destinataire VARCHAR(150) NULL,
    code_hash CHAR(64) NULL,
    date_creation DATETIME NULL,
    date_expiration DATETIME NULL,
    nombre_tentatives TINYINT UNSIGNED NOT NULL DEFAULT 0,
    nombre_demandes TINYINT UNSIGNED NOT NULL DEFAULT 0,
    date_debut_fenetre DATETIME NULL,
    bloque_jusqua DATETIME NULL,
    utilise_le DATETIME NULL,
    invalide_le DATETIME NULL,
    PRIMARY KEY (id_code),
    UNIQUE KEY uq_codeverification_matricule_type (matricule, type_verification),
    KEY idx_codeverification_expiration (date_expiration),
    KEY idx_codeverification_bloque_jusqua (bloque_jusqua)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
