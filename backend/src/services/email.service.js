const nodemailer = require('nodemailer');

function lireConfigurationSMTP() {
    const host = process.env.EMAIL_SMTP_HOST;
    const expediteur = process.env.PLATFORM_EMAIL_FROM;
    const port = Number(process.env.EMAIL_SMTP_PORT || 587);

    if (!host || !expediteur || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Configuration SMTP ou adresse officielle manquante.');
    }

    const utilisateur = process.env.EMAIL_SMTP_USER;
    const motDePasse = process.env.EMAIL_SMTP_PASSWORD;

    if (Boolean(utilisateur) !== Boolean(motDePasse)) {
        throw new Error('Les deux paramètres d’authentification SMTP doivent être définis ensemble.');
    }

    return {
        host,
        port,
        secure: process.env.EMAIL_SMTP_SECURE === 'true',
        auth: utilisateur ? { user: utilisateur, pass: motDePasse } : undefined,
        expediteur
    };
}

exports.envoyerCode = async (destinataire, code, typeVerification) => {
    const configuration = lireConfigurationSMTP();
    const transport = nodemailer.createTransport({
        host: configuration.host,
        port: configuration.port,
        secure: configuration.secure,
        auth: configuration.auth,
        tls: { minVersion: 'TLSv1.2' }
    });

    const sujet = typeVerification === 'ACTIVATION'
        ? 'Code d’activation de votre compte Academia'
        : 'Code de récupération de votre compte Academia';

    await transport.sendMail({
        from: configuration.expediteur,
        to: destinataire,
        subject: sujet,
        text: `Votre code de vérification Academia est : ${code}. Il est valable 10 minutes et ne peut être utilisé qu’une seule fois. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.`
    });
};
