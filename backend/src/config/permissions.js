
const permissions = {
    ETUDIANT: [
        'RECHERCHER_EPREUVE',
        'CONSULTER_EPREUVE',
        'TELECHARGER_EPREUVE',
        'DEPOSER_EPREUVE'
    ],

    REPRESENTANT: [
        'RECHERCHER_EPREUVE',
        'CONSULTER_EPREUVE',
        'TELECHARGER_EPREUVE',
        'DEPOSER_EPREUVE',
        'VALIDER_DEPOT'
    ],

    SUPER_ADMIN: ['*']
};

module.exports = permissions;
