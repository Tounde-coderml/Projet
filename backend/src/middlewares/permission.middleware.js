
const permissions = require('../config/permissions');

// Vérifier si l'utilisateur possède une permission
const verifierPermission = (permissionRequise) => {
    return (req, res, next) => {
        if (!req.utilisateur) {
            return res.status(401).json({
                message: 'Authentification requise.'
            });
        }

        const role = req.utilisateur.role;

        const permissionsRole = permissions[role];

        if (!permissionsRole) {
            return res.status(403).json({
                message: 'Rôle non reconnu.'
            });
        }

        if (
            !permissionsRole.includes('*') &&
            !permissionsRole.includes(permissionRequise)
        ) {
            return res.status(403).json({
                message: 'Vous ne disposez pas des permissions nécessaires.'
            });
        }

        next();
    };
};

module.exports = { verifierPermission };
