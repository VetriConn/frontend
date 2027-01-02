import type en from "../../en/app/settings";

const messages: typeof en = {
  showPassword: "Afficher le mot de passe",
  hidePassword: "Masquer le mot de passe",
  cancel: "Annuler",
  close: "Fermer",
  account: {
    title: "Paramètres du compte",
    intro:
      "Gérez les préférences, la sécurité et la confidentialité de votre compte.",
    saveFailedTitle: "Vos modifications n'ont pas été enregistrées",
    saveFailedBody: "Veuillez réessayer dans un instant.",
    selectPlaceholder: "Choisir...",
    info: {
      title: "Renseignements sur le compte",
      subtitle: "Votre courriel de connexion et le lien vers votre profil.",
      email: "Adresse courriel",
      emailHelp:
        "Votre courriel sert à vous connecter et ne peut pas être modifié ici. Joignez le soutien si vous devez le changer.",
      editProfile: "Modifier le profil public",
    },
    language: {
      title: "Langue",
      subtitle: "La langue dans laquelle Vetriconn s'affiche.",
    },
    security: {
      title: "Mot de passe et sécurité",
      subtitle:
        "Protégez votre compte avec un mot de passe robuste et une protection supplémentaire.",
      changeHeading: "Changer votre mot de passe",
      changeBody:
        "Nous vous recommandons de changer votre mot de passe à intervalles de quelques mois, ou si vous croyez que quelqu'un d'autre le connaît.",
      changeButton: "Changer le mot de passe",
      twoStepHeading: "Vérification en deux étapes",
      twoStepOn: "Activée",
      twoStepBody:
        "Associez une application d'authentification comme 1Password ou Google Authenticator. Nous vous demanderons un code à 6 chiffres à chaque connexion.",
      twoStepToggle: "Vérification en deux étapes",
    },
    jobs: {
      title: "Préférences d'emploi",
      subtitle:
        "Aidez-nous à trouver des emplois qui correspondent à ce que vous cherchez.",
      status: "Situation de recherche d'emploi",
      statusHint:
        "Indiquez vos disponibilités aux employeurs. Cet insigne figure sur votre profil.",
      workType: "Mode de travail préféré",
      workTypeHint: "Choisissez la façon dont vous préférez travailler.",
      workTypes: {
        remote: "Télétravail (à la maison)",
        "on-site": "Sur place (en personne)",
        hybrid: "Hybride (les deux)",
        "no-preference": "Aucune préférence",
      },
      location: "Lieu préféré",
      locationHint: "Où accepteriez-vous de travailler ou de vous rendre?",
      locations: {
        "within-10": "À moins de 10 milles de chez moi",
        "within-25": "À moins de 25 milles de chez moi",
        "within-50": "À moins de 50 milles de chez moi",
        anywhere: "Partout, déménagement possible",
      },
      experience: "Niveau d'expérience",
      experienceHint: "Pour vous proposer des postes adaptés.",
      experienceLevels: {
        entry: "Niveau débutant (0 à 2 ans)",
        mid: "Niveau intermédiaire (3 à 7 ans)",
        senior: "Niveau supérieur (vaste expérience)",
        executive: "Cadre de direction",
      },
    },
    notifications: {
      title: "Préférences de notification",
      subtitle:
        "Choisissez les courriels et les alertes que vous souhaitez recevoir.",
      emailTitle: "Notifications par courriel",
      emailBody:
        "Recevez les nouvelles importantes sur votre compte et vos candidatures.",
      emailToggle: "Notifications par courriel",
      jobAlertsTitle: "Alertes d'emploi",
      jobAlertsBody:
        "Recevez une notification quand de nouveaux emplois correspondent à vos préférences.",
      jobAlertsToggle: "Alertes d'emploi",
      decisionsTitle: "Candidature acceptée ou refusée",
      decisionsBody:
        "Recevez une notification quand vos candidatures sont examinées et que leur état change.",
      decisionsToggle: "Décisions sur vos candidatures",
      postsTitle: "Vos offres d'emploi",
      postsBody:
        "Recevez une notification quand une offre que vous avez publiée est approuvée ou refusée.",
      applicantsTitle: "Nouvelles candidatures reçues",
      applicantsBody:
        "Recevez une notification quand quelqu'un postule à une offre que vous avez publiée.",
      messagesTitle: "Messagerie",
      messagesBody:
        "Recevez une notification quand un employeur vous envoie un message.",
      communityTitle: "Nouvelles de la communauté",
      communityBody:
        "Restez au courant des activités et des discussions de la communauté.",
      communityToggle: "Nouvelles de la communauté",
      marketingTitle: "Courriels de marketing",
      marketingBody:
        "Des nouvelles occasionnelles sur Vetriconn et l'embauche au Canada. Vous n'en recevez aucune tant que vous n'activez pas cette option, et la désactivation prend effet immédiatement. Les messages concernant vos candidatures, vos offres et votre compte ne sont pas touchés.",
      marketingToggle: "Courriels de marketing",
    },
    accessibility: {
      title: "Préférences d'accessibilité",
      subtitle:
        "Adaptez l'apparence de la plateforme pour qu'elle soit plus facile à utiliser.",
      textSize: "Taille du texte",
      textSizeHint: "Choisissez une taille de texte confortable à lire.",
      sizes: {
        normal: "Normale",
        large: "Grande",
        "extra-large": "Très grande",
      },
      contrastTitle: "Mode à contraste élevé",
      contrastBody:
        "Facilite la lecture en augmentant le contraste entre le texte et les arrière-plans.",
      contrastToggle: "Mode à contraste élevé",
      tourTitle: "Visite du tableau de bord",
      tourBody:
        "Une courte visite pour savoir où tout se trouve. Vous pouvez la revoir aussi souvent que vous le voulez.",
      tourButton: "Faire la visite",
    },
    privacy: {
      title: "Confidentialité et données",
      subtitle:
        "Décidez qui peut voir votre profil et gérez vos renseignements personnels.",
      visibility: "Visibilité du profil",
      visibilityHint:
        "Choisissez qui peut voir les renseignements de votre profil.",
      visibilityOptions: {
        everyone:
          "Tout le monde : toute personne sur la plateforme peut voir mon profil",
        "employers-only":
          "Employeurs seulement : seuls les employeurs vérifiés peuvent voir mon profil",
        private: "Privé : je suis la seule personne à voir mon profil",
      },
      deactivateHeading: "Désactiver le compte",
      deactivateBody:
        "Si vous ne souhaitez plus utiliser cette plateforme, vous pouvez désactiver votre compte. Vos données seront conservées pendant 30 jours au cas où vous changeriez d'avis.",
      deactivateButton: "Désactiver mon compte",
    },
  },
  password: {
    setTitle: "Définissez votre mot de passe",
    changeTitle: "Changer le mot de passe",
    setSubtitle: "Votre mot de passe temporaire ne sert qu'à cette étape",
    changeSubtitle: "Protégez votre compte",
    updatedTitle: "Mot de passe mis à jour",
    updatedBody: "Votre mot de passe a été changé.",
    current: "Mot de passe actuel",
    currentPlaceholder: "Entrez votre mot de passe actuel",
    next: "Nouveau mot de passe",
    nextPlaceholder: "Entrez votre nouveau mot de passe",
    confirm: "Confirmer le nouveau mot de passe",
    confirmPlaceholder: "Entrez de nouveau votre nouveau mot de passe",
    rules: {
      pwTooShort: "Au moins 8 caractères",
      pwNeedsUpper: "Une lettre majuscule",
      pwNeedsLower: "Une lettre minuscule",
      pwNeedsNumber: "Un chiffre",
    },
    mismatch: "Les mots de passe ne correspondent pas.",
    match: "Les mots de passe correspondent",
    updating: "Mise à jour...",
    submit: "Mettre à jour le mot de passe",
    failed: "Le mot de passe n'a pas été changé. Veuillez réessayer.",
  },
  deactivate: {
    title: "Désactiver le compte",
    subtitle: "Cette action est difficile à annuler",
    warning: "<strong>Attention :</strong> la désactivation de votre compte :",
    removeProfile: "Retire votre profil des recherches des employeurs",
    cancelApplications: "Annule toutes vos candidatures en cours",
    deleteSaved: "Supprime vos emplois et vos recherches enregistrés",
    retention:
      "Vos données seront conservées pendant 30 jours, puis supprimées définitivement.",
    confirmPassword: "Confirmez votre mot de passe",
    passwordPlaceholder: "Entrez votre mot de passe actuel",
    confirmWord: "DÉSACTIVER",
    typeToConfirm: "Tapez <word>{word}</word> pour confirmer",
    working: "Désactivation...",
    submit: "Désactiver le compte",
    failed:
      "Le compte n'a pas été désactivé. Veuillez réessayer ou joindre le soutien.",
  },
  dataExport: {
    heading: "Télécharger vos données",
    body:
      "Une archive complète de votre compte. Elle comprend votre profil, vos candidatures, vos offres, vos messages, vos fichiers téléversés et l'activité de votre compte, avec une page hors ligne pour la consulter. Elle contient les messages et les candidatures d'autres personnes en plus des vôtres, alors gardez-la en lieu sûr.",
    requestedTitle: "Archive demandée",
    requestFailedTitle: "Votre archive n'a pas pu être demandée",
    requestFailedBody: "Une erreur s'est produite. Veuillez réessayer.",
    buildingTitle: "Préparation de votre archive",
    buildingBody:
      "Cela prend habituellement quelques minutes. Nous vous enverrons un courriel quand elle sera prête. Vous n'avez pas à rester sur cette page.",
    readyTitle: "Votre archive est prête",
    availableUntil: "disponible jusqu'au {date}",
    omitted:
      "{count, plural, one {# fichier n'a pas pu être inclus} other {# fichiers n'ont pas pu être inclus}}. Le fichier README de l'archive indique lesquels, et pourquoi.",
    sizes: {
      bytes: "{value} o",
      kilobytes: "{value} ko",
      megabytes: "{value} Mo",
      gigabytes: "{value} Go",
    },
    failedTitle: "Nous n'avons pas pu préparer votre archive",
    failedBody:
      "Vos données sont intactes. Le problème venait de notre côté. Réessayez, et joignez le soutien si cela échoue une deuxième fois.",
    expired:
      "Votre dernière archive a expiré et a été supprimée. Demandez-en une nouvelle quand vous en aurez besoin.",
    download: "Télécharger l'archive",
    requesting: "Demande en cours…",
    requestNew: "En demander une nouvelle",
    tryAgain: "Réessayer",
    request: "Demander votre archive",
  },
  twoStepDisable: {
    title: "Désactiver la vérification en deux étapes?",
    subtitle: "Seul votre mot de passe sera demandé à la connexion.",
    warning:
      "Retirer la vérification en deux étapes réduit la sécurité de votre compte. Ne le faites que si vous comprenez le risque.",
    password: "Confirmez votre mot de passe",
    code: "Code de votre application d'authentification",
    passwordMissing: "Entrez votre mot de passe pour continuer.",
    codeMissing:
      "Entrez le code à 6 chiffres de votre application d'authentification.",
    successTitle: "Vérification en deux étapes désactivée",
    successBody:
      "Pour votre sécurité, on vous demandera de vous reconnecter. Vous pouvez la réactiver à tout moment dans les paramètres.",
    failed: "La vérification en deux étapes n'a pas pu être désactivée.",
    working: "Désactivation…",
    submit: "Désactiver la vérification",
  },
  twoStepSetup: {
    title: "Configurer la vérification en deux étapes",
    stepScan: "Étape 1 sur 3 : balayez le code QR",
    stepVerify: "Étape 2 sur 3 : vérifiez le code",
    stepRecovery: "Étape 3 sur 3 : conservez les codes de récupération",
    preparing: "Préparation…",
    allSet: "C'est fait",
    startFailed: "La configuration n'a pas pu commencer.",
    copyFailed: "La copie dans le presse-papiers a échoué",
    codeMissing:
      "Entrez le code à 6 chiffres de votre application d'authentification.",
    verifyFailed: "La vérification a échoué.",
    successTitle: "Vérification en deux étapes activée",
    successBody: "Un code vous sera demandé à votre prochaine connexion.",
    scanBody:
      "Ouvrez une application d'authentification comme 1Password, Google Authenticator ou Authy et balayez ce code QR.",
    qrAlt: "Code QR de vérification en deux étapes",
    manualKey: "Impossible de balayer? Entrez cette clé à la main",
    copy: "Copier",
    copied: "Copié",
    verifyBody:
      "Entrez le code à 6 chiffres de votre application d'authentification pour confirmer la configuration.",
    refreshHint:
      "Les codes changent toutes les 30 secondes. Si un code ne fonctionne pas, attendez le suivant.",
    saveTitle: "Conservez vos codes de récupération maintenant",
    saveBody:
      "Ces codes vous permettent de vous connecter si vous perdez l'accès à votre application d'authentification. Ils ne sont affichés qu'une fois.",
    copyAll: "Tout copier",
    download: "Télécharger en .txt",
    scanned: "J'ai balayé le code",
    back: "Retour",
    verifying: "Vérification…",
    verify: "Vérifier et continuer",
    storeHint: "Rangez-les en lieu sûr avant de continuer.",
    done: "Terminé",
  },
  emailVerification: {
    verifyingTitle: "Vérification de votre courriel",
    verifyingBody:
      "Veuillez patienter pendant la vérification de votre adresse courriel...",
    failedTitle: "La vérification a échoué",
    failedBody:
      "La vérification a échoué. Le lien est peut-être expiré ou non valide.",
    errored:
      "Une erreur s'est produite pendant la vérification. Veuillez réessayer.",
    noToken:
      "Lien de vérification non valide : il manque le code dans le lien.",
    signUpAgain: "S'inscrire de nouveau",
    goToSignIn: "Aller à la connexion",
  },
  accountReady: {
    titleNamed: "Tout est prêt, {name}!",
    title: "Tout est prêt pour commencer!",
    body: "Votre courriel est vérifié et votre compte est prêt.",
    nextHeading: "Vous pouvez maintenant",
    browse: "Parcourir les postes adaptés à votre expérience",
    message: "Écrire directement aux personnes qui embauchent",
    profile: "Créer un profil qui parle pour vous",
    signIn: "Se connecter à votre compte",
    countdown:
      "Redirection dans {count, plural, one {# seconde} other {# secondes}}…",
  },
  tour: {
    stepOf: "Étape {current} sur {total}",
    announcement: "Étape {current} sur {total}. {title}. {body}",
    skip: "Passer",
    back: "Retour",
    next: "Suivant",
    done: "Terminé",
    waiting: "En attente de votre action",
    steps: {
      welcome: {
        title: "Bienvenue dans votre tableau de bord",
        body:
          "Un seul compte suffit pour tout. Vous pouvez postuler à des emplois et en publier, il n'y a donc rien d'autre à configurer.",
      },
      "open-menu": {
        title: "Ouvrez le menu",
        body:
          "Sur un petit écran, tout se trouve derrière ce bouton. Touchez-le pour continuer, et il restera ouvert pour le reste de la visite.",
      },
      "find-jobs": {
        title: "Trouver un emploi",
        body:
          "Cherchez et parcourez les offres ici. Vous pouvez enregistrer celles qui méritent un second regard, et vos recherches enregistrées sont dans le même menu.",
      },
      postings: {
        title: "Mes offres",
        body:
          "Publiez une offre et voyez qui a postulé. C'est le même compte que pour vos candidatures, vous n'avez donc pas besoin d'un compte d'employeur distinct.",
      },
      inbox: {
        title: "Messagerie",
        body:
          "Les messages des employeurs et des personnes qui postulent à vos offres arrivent tous ici. Vous recevrez une notification à chaque nouveauté.",
      },
      companies: {
        title: "Entreprises",
        body:
          "La page de votre entreprise et les membres de votre équipe. Cette section n'apparaît que si votre compte appartient à une entreprise.",
      },
      account: {
        title: "Votre profil et vos paramètres",
        body:
          "Votre profil aide les employeurs à vous trouver, il vaut donc la peine de le remplir. Les paramètres permettent aussi de changer la taille du texte et de relancer cette visite.",
      },
      "co-companies": {
        title: "Vos entreprises",
        body:
          "Tout ce qui concerne l'entreprise se trouve ici : sa page publique, ses renseignements et les membres de l'équipe.",
      },
      "co-postings": {
        title: "Publier au nom de l'entreprise",
        body:
          "Les offres que vous publiez paraissent sous le nom de l'entreprise une fois celle-ci approuvée. Les brouillons restent privés jusqu'à leur publication.",
      },
      "co-applicants": {
        title: "Qui a postulé",
        body:
          "Les candidatures pour toutes les offres de l'entreprise sont dans ce menu. Les membres de l'équipe ayant le bon rôle peuvent les examiner.",
      },
    },
  },
};

export default messages;
