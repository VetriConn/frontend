import type { Messages } from "./en";

/**
 * French message catalogue, Canadian French.
 *
 * Typed as `Messages`, so a key added to messages/en.ts and forgotten here
 * fails `tsc --noEmit`. That is the point of the type: a half-translated
 * catalogue should not be able to reach production and fall back to English
 * one string at a time.
 *
 * Conventions used throughout, for anyone adding copy:
 *
 *  - Canadian French, not European. "courriel" rather than "e-mail",
 *    "téléverser" rather than "uploader", "candidature" for applying to a
 *    job, and "témoins" for cookies, which is the term Canadian privacy
 *    policies use.
 *  - The reader is addressed as "vous" everywhere. The audience is retirees
 *    and veterans, and "tu" would be wrong in register as well as in
 *    convention.
 *  - "retraités" and "vétérans" in the plural cover a mixed audience, which
 *    is standard for general copy. Where a role name would force a gender,
 *    the sentence is turned to avoid it rather than doubled.
 *  - No em or en dashes, the same rule as English
 *    (__tests__/copy/noDashes.test.ts covers this file). Where the English
 *    uses " - " as an aside, French takes a comma, a colon or a full stop,
 *    which reads better in French anyway.
 *  - Punctuation spacing follows Canadian practice: a space before a colon,
 *    and none before "?" or "!". This differs from France, which spaces all
 *    four, and getting it wrong is one of the first things a Québécois
 *    reader notices.
 *  - Times use the 24-hour clock with "h" as the separator ("9 h à 18 h"),
 *    which is the Canadian French convention; "AM" and "PM" are not used.
 */

import admin from "./fr/admin";
import app from "./fr/app";
import shared from "./fr/shared";

const fr: Messages = {
  Common: {
    skipToContent: "Passer au contenu principal",
    getStarted: "Commencer",
    browseJobs: "Voir les emplois",
    createAccount: "Créer un compte",
    signIn: "Se connecter",
    contactUs: "Nous joindre",
    learnMore: "En savoir plus",
    loading: "Chargement...",
    partTime: "Temps partiel",
    fullTime: "Temps plein",
    volunteer: "Bénévolat",
    remoteAndOnSite: "À distance et sur place",
  },

  /*
    The Translation Bureau's forms, which are the ones Canadian government
    copy uses. The accents are part of the names, not decoration: Quebec
    without its acute is a different string to a French reader, and so is
    Ile-du-Prince-Edouard.
  */
  Provinces: {
    AB: "Alberta",
    BC: "Colombie-Britannique",
    MB: "Manitoba",
    NB: "Nouveau-Brunswick",
    NL: "Terre-Neuve-et-Labrador",
    NS: "Nouvelle-Écosse",
    NT: "Territoires du Nord-Ouest",
    NU: "Nunavut",
    ON: "Ontario",
    PE: "Île-du-Prince-Édouard",
    QC: "Québec",
    SK: "Saskatchewan",
    YT: "Yukon",
    // The US states whose names differ in French. The rest are written alike.
    US_CA: "Californie",
    US_DC: "District de Columbia",
    US_FL: "Floride",
    US_GA: "Géorgie",
    US_HI: "Hawaï",
    US_LA: "Louisiane",
    US_NC: "Caroline du Nord",
    US_ND: "Dakota du Nord",
    US_NM: "Nouveau-Mexique",
    US_PA: "Pennsylvanie",
    US_SC: "Caroline du Sud",
    US_SD: "Dakota du Sud",
    US_VA: "Virginie",
    US_WV: "Virginie-Occidentale",
  },

  /*
    The job vocabularies. The words are the ones Job Bank (Guichet-Emplois)
    and the federal government use, because those are the ones a Canadian job
    seeker has already met on every other posting: "temps plein" and not
    "plein temps", "télétravail" and not "à distance" for a work arrangement,
    "fin de semaine" and not "week-end", "baccalauréat" for a bachelor's
    degree, "cote de fiabilité" and "Très secret" for the federal clearances.

    Sentence case throughout, which is the French convention for a label: the
    English "Skilled Trades" is "Métiers spécialisés".

    Where the English uses " - " or " / " to join two halves of a label, the
    French takes a colon, "ou" or "et", as the conventions at the top of this
    file say.

    Two sections are adjectives and so carry a gender. The physical demands
    agree with "exigences physiques" and "Non requise" with "cote de
    sécurité", both feminine, so a label that names either field on a page
    has to use that noun or another feminine one.
  */
  JobFields: {
    jobType: {
      "full-time": "Temps plein",
      "part-time": "Temps partiel",
      contract: "Contrat",
      temporary: "Temporaire",
      internship: "Stage",
      casual: "Occasionnel",
      seasonal: "Saisonnier",
    },
    workArrangement: {
      onsite: "Sur place",
      remote: "Télétravail",
      hybrid: "Hybride",
    },
    experienceLevel: {
      entry: "Niveau débutant",
      mid: "Niveau intermédiaire",
      senior: "Niveau supérieur",
      lead: "Chef d'équipe",
      executive: "Cadre de direction",
    },
    physicalDemands: {
      none: "Aucune exigence physique",
      light: "Légères : surtout en position assise ou debout",
      moderate: "Modérées : levage ou déplacements occasionnels",
      heavy: "Élevées : activité physique régulière",
    },
    workSchedule: {
      "standard-hours": "Heures normales de bureau",
      flexible: "Horaire flexible",
      "shift-based": "Travail par quarts",
      weekdays: "En semaine",
      weekends: "Fin de semaine",
    },
    securityClearance: {
      none: "Non requise",
      reliability: "Cote de fiabilité",
      secret: "Secret (niveau II)",
      "top-secret": "Très secret (niveau III)",
    },
    minQualification: {
      none: "Aucun diplôme exigé",
      "high-school": "Études secondaires",
      apprenticeship: "Apprentissage enregistré ou certificat de métier",
      college: "Diplôme d'un collège ou d'un cégep",
      bachelor: "Baccalauréat",
      postgrad: "Maîtrise ou doctorat",
    },
    language: {
      english: "Anglais",
      french: "Français",
      spanish: "Espagnol",
      mandarin: "Mandarin",
      cantonese: "Cantonais",
      punjabi: "Pendjabi",
      arabic: "Arabe",
      tagalog: "Tagalog",
      other: "Autre",
    },
    industry: {
      "skilled-trades": "Métiers spécialisés",
      healthcare: "Soins de santé",
      "driving-logistics": "Transport et logistique",
      retail: "Commerce de détail",
      "food-service": "Restauration",
      security: "Sécurité",
      administration: "Administration",
      education: "Éducation",
      hospitality: "Hôtellerie",
      "cleaning-maintenance": "Nettoyage et entretien",
      agriculture: "Agriculture",
      manufacturing: "Fabrication",
      technology: "Technologie",
      finance: "Finance",
      construction: "Construction",
      "customer-service": "Service à la clientèle",
      childcare: "Garde d'enfants",
      "creative-design": "Création et design",
    },
    benefit: {
      health: "Soins de santé",
      dental: "Soins dentaires",
      vision: "Soins de la vue",
      "life-insurance": "Assurance vie",
      disability: "Assurance invalidité",
      pension: "REER ou régime de retraite avec cotisation de l'employeur",
      vacation: "Vacances payées",
      "sick-leave": "Congés de maladie payés",
      "paid-overtime": "Heures supplémentaires payées",
      bonus: "Prime de rendement",
      "flexible-hours": "Horaire flexible",
      travel: "Frais de déplacement et kilométrage",
      discount: "Rabais pour le personnel",
      wellness: "Mieux-être et conditionnement physique",
      training: "Formation et perfectionnement",
      relocation: "Aide à la réinstallation",
    },
  },

  Nav: {
    homeAriaLabel: "Accueil Vetriconn",
    toggleMenu: "Afficher ou masquer le menu",
    home: "Accueil",
    jobs: "Emplois",
    community: "Communauté",
    about: "À propos",
    faq: "FAQ",
    contact: "Nous joindre",
    dashboard: "Tableau de bord",
    footerPoliciesHeading: "Confidentialité et politiques",
    footerCompanyHeading: "Entreprise",
    terms: "Conditions d'utilisation",
    privacy: "Politique de confidentialité",
    cookies: "Politique sur les témoins",
    copyright: "Vetriconn {year}. Tous droits réservés.",
    badgeAlt:
      "Engagement envers des pratiques de confidentialité conformes à la LPRPDE",
    facebook: "Vetriconn sur Facebook",
    linkedin: "Vetriconn sur LinkedIn",
    needHelp: "Besoin d'aide?",
    contactSupport: "Joindre le soutien",
    termsOfService: "Conditions d'utilisation",
    goToHomepage: "Aller à la page d'accueil",
  },

  LanguageSwitcher: {
    settingHelp:
      "Votre choix est enregistré dans votre compte et vous suit sur vos autres appareils.",
    saveFailedTitle: "Langue non enregistrée",
    saveFailedDescription:
      "Cet appareil a changé de langue, mais pas votre compte. Veuillez réessayer.",
    label: "Langue",
    switchTo: "Consulter cette page en {language}",
  },

  Metadata: {
    homeTitle: "Emplois pour retraités et vétérans au Canada",
    homeDescription:
      "Trouvez des emplois qui ont du sens pour les retraités et les vétérans au Canada. Postes à temps partiel, à temps plein et bénévolat pour les aînés.",
    jobsTitle: "Parcourir les emplois pour retraités et vétérans",
    jobsDescription:
      "Cherchez des emplois flexibles pour les retraités, les vétérans et les aînés partout au Canada. Postes à temps partiel et télétravail offerts.",
    aboutTitle: "À propos de nous, relier l'expérience aux occasions",
    aboutDescription:
      "Découvrez la mission de Vetriconn : renforcer la main-d'oeuvre canadienne en reliant les retraités et les vétérans à des emplois et à du bénévolat qui ont du sens.",
    faqTitle: "Foire aux questions",
    faqDescription:
      "Trouvez des réponses aux questions courantes sur Vetriconn, la plateforme qui relie les retraités et les vétérans canadiens à des emplois, à du bénévolat et à une communauté.",
    signinTitle: "Se connecter",
    signinDescription:
      "Connectez-vous à votre compte Vetriconn pour parcourir les emplois conçus pour les retraités et les vétérans au Canada et y postuler.",
    signupTitle: "Joindre Vetriconn",
    signupDescription:
      "Créez votre compte gratuit pour accéder aux emplois pour retraités et vétérans au Canada. Entrez en contact avec des employeurs qui cherchent des professionnels d'expérience.",
    forgotPasswordTitle: "Réinitialiser votre mot de passe",
    forgotPasswordDescription:
      "Demandez un lien pour réinitialiser le mot de passe de votre compte Vetriconn.",
    resetPasswordTitle: "Choisir un nouveau mot de passe",
    resetPasswordDescription:
      "Définissez un nouveau mot de passe pour votre compte Vetriconn.",
    privacyTitle: "Politique de confidentialité",
    privacyDescription:
      "Ce que Vetriconn recueille, pourquoi, qui y a accès, combien de temps c'est conservé et les droits que vous avez en vertu des lois canadiennes sur la protection des renseignements personnels.",
    termsTitle: "Conditions d'utilisation",
    termsDescription:
      "Les conditions que vous acceptez en utilisant Vetriconn, pour les chercheurs d'emploi, les employeurs, les diffuseurs et tous les utilisateurs, ainsi que la politique de remboursement.",
    cookiesTitle: "Politique sur les témoins",
    cookiesDescription:
      "Comment Vetriconn utilise les témoins, pourquoi, combien de temps ils durent et comment les désactiver.",
    jobFallbackDescription:
      "Postulez au poste de {role} chez {company}. Trouvez des emplois pour retraités et vétérans au Canada sur Vetriconn.",
    eventsTitle: "Activités pour les retraités et les vétérans au Canada",
    eventsDescription:
      "Salons de l'emploi, ateliers, commémorations et journées de bénévolat pour les retraités et les vétérans canadiens. Voyez ce qui se passe près de chez vous, sur place ou en ligne.",
    newsTitle: "Actualités pour les retraités et les vétérans au Canada",
    newsDescription:
      "Les manchettes d'Anciens Combattants Canada, de la Défense nationale et du gouvernement du Canada, chacune renvoyant au communiqué du ministère.",
    communityTitle: "Communauté pour les retraités et les vétérans au Canada",
    communityDescription:
      "Des activités, des actualités et un lieu d'échange pour les retraités et les vétérans canadiens. Les parties de Vetriconn qui ne consistent pas à postuler.",
  },

  Home: {
    heroHeadline: {
      // French reorders this freely, which is why the headline is keyed in
      // pieces: "Relier les retraités et les vétérans à un travail qui a du
      // sens". The emphasised words stay the emphasised words.
      lead: "Relier les",
      retirees: "retraités",
      and: "et les",
      veterans: "vétérans",
      through: "à",
      purposefulWork: "un travail qui a du sens",
    },
    heroBody:
      "De la carrière à la cause qui vous tient à coeur, nous vous mettons en lien avec des occasions utiles, rapidement, simplement et selon vos conditions.",
    heroEmployerCta: "Vous recrutez? Publiez une offre",
    carouselLabel: "Photos de personnes au travail",
    carouselPause: "Interrompre le défilement des images",
    carouselResume: "Reprendre le défilement des images",
    carouselAlt1: "Vétéran qui entreprend une nouvelle carrière",
    carouselAlt2: "Personne retraitée au travail",
    carouselAlt3: "Collaboration entre professionnels",

    aboutEyebrow: "À qui ça s'adresse",
    aboutHeadlinePrefix: "Des décennies d'expérience",
    aboutHeadlineHighlight: "qui gardent toute leur valeur",
    aboutBody:
      "Que vous preniez votre retraite, que vous soyez déjà retraité ou que vous quittiez les forces, ce que vous avez appris sert encore. Trouvez des employeurs canadiens qui le recherchent, selon l'horaire que vous choisissez.",
    aboutImageAlt:
      "Personne d'expérience de retour à l'atelier, occupée à un travail spécialisé",

    benefitsEyebrow: "Pourquoi Vetriconn",
    benefitsHeadlinePrefix: "Un travail qui s'accorde à",
    benefitsHeadlineHighlight: "votre vie",
    benefitsBody:
      "Cherchez parmi des postes retenus pour les Canadiens d'expérience, postulez sans avoir à réécrire votre parcours, et recevez une réponse de gens qui voulaient justement votre expérience.",
    benefit1Title: "Un seul profil, toutes vos candidatures",
    benefit1Body:
      "Remplissez vos renseignements une seule fois. Postulez à n'importe quel poste avec le même profil, sans tout recommencer chaque fois.",
    benefit1ImageAlt: "Recherche d'emploi simple et pratique",
    benefit2Title: "Des postes qui viennent à vous",
    benefit2Body:
      "Dites-nous le type de travail et les heures qui vous conviennent. Nous vous enverrons par courriel les nouveaux emplois correspondants.",
    benefit2ImageAlt: "Professionnels en lien qui collaborent",
    benefit3Title: "Emplois rémunérés et bénévolat",
    benefit3Body:
      "Postes à temps plein, à temps partiel et bénévoles offerts par des organisations canadiennes qui recherchent des gens d'expérience.",
    benefit3ImageAlt: "Bâtir ensemble des communautés plus fortes",

    stepsEyebrow: "Pour commencer",
    stepsHeadlinePrefix: "Trois étapes vers votre",
    stepsHeadlineHighlight: "prochain poste",
    step1Title: "Créez votre compte gratuit",
    step1Body:
      "Inscrivez-vous en quelques secondes pour accéder à des emplois adaptés à vos compétences et à votre expérience.",
    step2Title: "Téléversez vos documents",
    step2Body:
      "Téléversez facilement votre curriculum vitae et les attestations requises pour compléter votre profil.",
    step3Title: "Recevez vos correspondances",
    step3Body:
      "Enregistrez une recherche et nous vous enverrons par courriel les nouveaux emplois correspondants, sans que vous ayez à revenir vérifier.",

    advertLabel: "Invitation à participer à notre recherche",
    advertLead: "Nous construisons Vetriconn à livre ouvert.",
    advertBody: "Dites-nous ce que vous attendez d'un site d'emploi.",
    advertCta: "Répondre au sondage",

    faqEyebrow: "FAQ",
    faqHeadlinePrefix: "Vos questions,",
    faqHeadlineHighlight: "nos réponses",
    faqSeeAll: "Voir toutes les questions",

    contactEyebrow: "Nous joindre",
    contactHeadlinePrefix: "Parlez à une",
    contactHeadlineHighlight: "vraie personne",
    contactBody:
      "Une question sur une offre, un coup de main avec votre compte, ou l'envie de nous dire ce qui manque : nous lisons chaque message.",
    contactEmailLabel: "Courriel",
    contactPhoneLabel: "Téléphone",
    contactPhoneEnglish: "Anglais",
    contactPhoneFrench: "Français",
    contactHours: "Du lundi au vendredi, de 9 h à 18 h (HE)",
    contactOfficeLabel: "Bureau",
    contactOffice: "Ottawa (Ontario)",
    contactNameLabel: "Nom complet",
    contactNamePlaceholder: "Entrez votre nom complet",
    contactEmailFieldLabel: "Courriel",
    contactEmailPlaceholder: "Entrez votre adresse courriel",
    contactMessageLabel: "Comment pouvons-nous vous aider?",
    contactMessagePlaceholder: "Entrez votre message",
    contactSubmit: "Envoyer le message",
    contactSubmitting: "Envoi en cours...",
    contactErrorEmpty: "Veuillez remplir tous les champs.",
    contactErrorEmail: "Veuillez entrer une adresse courriel valide.",
    contactSuccess: "Merci! Votre message a bien été envoyé.",
    contactToastSuccessTitle: "Message envoyé",
    contactToastSuccessBody:
      "Merci de nous avoir écrit. Nous vous répondrons sous peu.",
    contactErrorGeneric: "L'envoi du message a échoué. Veuillez réessayer.",
    contactToastErrorTitle: "Impossible d'envoyer votre message",
  },

  About: {
    headingPrefix: "À propos de",
    headingBrand: "Vetriconn",
    intro:
      "Renforcer la main-d'oeuvre canadienne en reliant les retraités et les vétérans à des emplois flexibles, à du bénévolat et à des postes en télétravail.",
    heroAlt1: "Vétéran qui entreprend une nouvelle carrière",
    heroAlt2: "Personne retraitée au travail",
    heroAlt3: "Collaboration entre professionnels",

    missionEyebrow: "Notre mission",
    missionHeadlinePrefix: "Relier l'expérience",
    missionHeadlineHighlight: "aux occasions",
    missionBody:
      "Chez Vetriconn, notre mission est de renforcer la main-d'oeuvre et l'économie canadiennes en reliant les retraités et les vétérans du pays à des emplois flexibles, à du bénévolat et à des postes en télétravail. Nous croyons qu'il faut offrir un but renouvelé, de l'engagement et une communauté aux personnes qui passent du service à temps plein à la retraite.",
    missionImageAlt: "Communauté de vétérans et de retraités",

    commitmentEyebrow: "Notre engagement",
    commitmentHeadlinePrefix: "Rendre le retour au travail",
    commitmentHeadlineHighlight: "simple et gratifiant",
    commitmentImageAlt: "Des emplois qui ont du sens",
    commitment1:
      "Mettre en avant des offres d'emploi conçues expressément pour les retraités et les vétérans.",
    commitment2:
      "Automatiser les correspondances d'emploi selon l'expérience et les intérêts de chaque personne.",
    commitment3:
      "Promouvoir les occasions d'engagement communautaire et de bénévolat.",
    commitmentClosing:
      "En aidant les retraités et les vétérans à trouver un but, un revenu et des liens, Vetriconn contribue à combler les pénuries de main-d'oeuvre et à bâtir une main-d'oeuvre canadienne plus forte et plus inclusive.",

    benefitsEyebrow: "Pourquoi Vetriconn",
    benefitsHeadlinePrefix: "Ce que vous obtenez avec",
    benefitsHeadlineHighlight: "Vetriconn",
    benefitsBody:
      "Voyez comment notre plateforme rend la recherche d'occasions utiles plus simple, plus personnalisée et plus porteuse.",

    ctaHeadlinePrefix: "Prêt à",
    ctaHeadlineHighlight: "commencer",
    ctaBody:
      "Conçu pour les retraités et les vétérans canadiens qui cherchent un but, un revenu et des liens, selon leurs propres conditions.",
    ctaButton: "Créer votre compte gratuit",
  },

  Faq: {
    eyebrow: "FAQ",
    headingPrefix: "Foire aux",
    headingHighlight: "questions",
    intro:
      "Quelque chose vous bloque? Nous sommes là pour vous aider : toutes les questions et leurs réponses au même endroit.",
    stillHaveQuestions: "D'autres questions?",
    stillHaveQuestionsBody:
      "Notre équipe de soutien est toujours heureuse d'aider. Écrivez-nous ou appelez-nous et nous vous répondrons dès que possible.",
    createAccount: "Créer un compte",

    q1: "Qu'est-ce que Vetriconn?",
    a1: "Vetriconn est un site d'emploi canadien qui relie les retraités et les vétérans à des emplois rémunérés et à du bénévolat.",
    q2: "Qui peut utiliser Vetriconn?",
    a2: "Tout le monde. Vetriconn est conçu pour les vétérans, les retraités et les adultes plus âgés qui retournent au travail, mais il n'y a aucune exigence d'âge : si les postes offerts ici vous conviennent, vous êtes bienvenu.",
    q3: "Est-ce qu'il y a des frais pour utiliser Vetriconn?",
    a3: "Non. La recherche, les candidatures et la publication d'offres sont gratuites.",
    q4: "Quels types d'occasions trouve-t-on ici?",
    a4: "Des emplois à temps partiel, à temps plein, contractuels et saisonniers, ainsi que du bénévolat, à distance, en mode hybride ou sur place.",
    q5: "Je n'ai pas travaillé depuis des années. Puis-je quand même postuler?",
    a5: "Tout à fait. Beaucoup d'employeurs sur Vetriconn apprécient votre expérience, votre leadership et votre fiabilité, peu importe l'interruption.",
    q6: "Comment fonctionnent les correspondances d'emploi?",
    a6: "Votre tableau de bord recommande des emplois d'après le titre de poste, le secteur et le lieu indiqués dans votre profil, et vous pouvez enregistrer une recherche pour recevoir par courriel les nouveaux emplois correspondants.",
    q7: "Je ne suis pas à l'aise avec la technologie. Puis-je quand même utiliser Vetriconn?",
    a7: "Vetriconn est conçu pour être simple et facile à lire. Si vous restez bloqué, écrivez-nous par le formulaire de contact et une personne vous aidera.",
    q8: "Puis-je naviguer de façon anonyme ou masquer mon profil?",
    a8: "Oui. Dans vos paramètres de confidentialité, vous pouvez rendre votre profil visible à tous, aux employeurs seulement, ou à personne. Naviguer n'exige jamais un profil visible.",
  },

  Privacy: {
    title: "Politique de confidentialité",
    lastUpdated: "Dernière mise à jour : {date}",
    intro:
      "Vetriconn met en lien les retraités et les vétérans du Canada avec des emplois rémunérés et du bénévolat. Cette page explique ce que nous recueillons, pourquoi, qui peut y accéder, combien de temps nous le conservons et ce que vous pouvez nous demander d'en faire.",

    collectHeading: "Ce que nous recueillons",
    givenHeading: "Ce que vous nous fournissez",
    given1:
      "Votre nom, votre adresse courriel et votre mot de passe à la création de votre compte. Les mots de passe sont conservés uniquement sous forme d'empreinte et nous ne pouvons pas les lire.",
    given2:
      "Votre profil : numéro de téléphone, lieu, titre de poste, secteur, années d'expérience et compétences.",
    given3:
      "Les fichiers que vous téléversez, comme un curriculum vitae ou des attestations.",
    given4:
      "Les candidatures que vous envoyez, les brouillons que vous enregistrez, les emplois et les recherches que vous enregistrez, ainsi que les entrées de votre suivi de candidatures.",
    given5:
      "Les messages que vous échangez avec les employeurs par la plateforme.",
    given6:
      "Tout ce que vous publiez dans les espaces communautaires, ainsi que tout signalement que vous déposez.",
    given7:
      "Les demandes de soutien que vous ouvrez, et si vous avez consenti aux courriels de marketing.",

    automaticHeading: "Ce qui est enregistré automatiquement",
    automatic1:
      "Les événements de sécurité liés à votre compte : connexions, tentatives de connexion échouées, déconnexions, changements de mot de passe et d'adresse courriel, chacun avec l'adresse IP et le navigateur utilisés. Ils existent pour que vous et nous puissions savoir si quelqu'un d'autre a accédé à votre compte.",
    automatic2:
      "Si vous acceptez les statistiques, le site d'où vous arrivez, toute étiquette de campagne présente dans le lien, et les pages que vous ouvrez. La <cookies>politique sur les témoins</cookies> en donne la liste complète. Si vous refusez, rien de tout cela n'est enregistré.",

    whyHeading: "Pourquoi nous le recueillons",
    why1:
      "Pour offrir le service que vous avez demandé : vous proposer des postes, vous permettre de postuler et permettre aux employeurs de vous répondre.",
    why2:
      "Pour protéger les comptes et enquêter sur les usages abusifs.",
    why3: "Pour répondre à vos demandes de soutien.",
    why4:
      "Pour vous envoyer les courriels que vous avez demandés. Les courriels de marketing sont distincts et facultatifs, et les refuser n'a aucune incidence sur votre compte.",
    why5:
      "Pour comprendre où les gens nous découvrent, afin de joindre davantage de personnes à qui ce service est destiné. C'est la seule finalité qui dépend de votre consentement.",

    whoHeading: "Qui peut y accéder",
    who1:
      "Les employeurs voient ce que vous choisissez de leur envoyer. Lorsque vous postulez, cela signifie votre candidature et les renseignements de profil qui y sont joints. Vos paramètres de confidentialité déterminent la visibilité de votre profil le reste du temps.",
    who2:
      "Notre personnel de soutien et de modération peut voir les détails de votre compte et le nombre de vos activités, par exemple combien de candidatures vous avez envoyées. Il ne peut pas lire vos messages ni vos publications communautaires depuis la console d'administration. Lire une conversation exige une action de modération, qui est consignée au nom de la personne qui l'a effectuée.",
    who3:
      "Les rapports statistiques sont uniquement agrégés et ne sont accessibles qu'aux administrateurs principaux. Aucun rapport ne renvoie une ligne individuelle.",
    who4:
      "Nous ne vendons pas vos renseignements et nous ne les communiquons pas à des annonceurs.",

    retentionHeading: "Combien de temps nous le conservons",
    retention1:
      "Les renseignements de votre compte : jusqu'à ce que vous supprimiez votre compte.",
    retention2:
      "Les événements de sécurité : 180 jours, puis suppression automatique.",
    retention3: "Les statistiques : 90 jours, puis suppression automatique.",
    retention4:
      "Les brouillons de candidature que vous n'envoyez jamais : 90 jours.",
    retention5:
      "Les archives d'exportation de données que vous demandez : elles expirent après un court délai et le lien de téléchargement ne sert qu'une fois.",

    rightsHeading: "Vos droits",
    rightsIntro:
      "En vertu de la loi fédérale canadienne (la LPRPDE) et des lois provinciales sur la protection des renseignements personnels, dont la Loi 25 du Québec, vous pouvez demander à consulter ce que nous détenons à votre sujet, à le corriger ou à le faire supprimer.",
    rights1:
      "<b>Le consulter.</b> Les paramètres de votre compte comprennent une exportation de données, qui produit une archive de tout ce que nous détenons à votre sujet et vous en envoie le lien par courriel.",
    rights2:
      "<b>Le corriger.</b> La plus grande partie est modifiable directement dans votre profil et vos paramètres.",
    rights3:
      "<b>Le supprimer.</b> Vous pouvez désactiver votre compte depuis vos paramètres. Écrivez-nous si vous souhaitez qu'il soit entièrement supprimé plutôt que désactivé.",
    rights4:
      "<b>Retirer votre consentement.</b> Effacer les données du site dans votre navigateur réinitialise votre choix sur les statistiques et le site vous posera la question de nouveau. Les courriels de marketing ont leur propre paramètre et un lien de désabonnement dans chaque message.",

    straightHeading: "Ce que nous voulons dire clairement",
    straight1:
      "<b>Les statistiques utilisent un identifiant rotatif.</b> Pour pouvoir compter le nombre de personnes distinctes qui ont visité le site plutôt que le nombre de pages consultées, chaque visite porte un code court dérivé de votre compte ou de votre adresse réseau. Il change chaque jour, il ne peut donc pas servir à vous suivre d'un jour à l'autre, et il n'est pas conservé avec votre nom. Savoir si ce code constitue un renseignement personnel au sens de la loi canadienne est une question que nous avons soumise à un examen qualifié plutôt que d'y répondre nous-mêmes.",
    straight2:
      "<b>La journalisation de sécurité n'est pas facultative.</b> Les événements de connexion sont enregistrés que vous acceptiez les statistiques ou non, parce qu'ils servent à protéger votre compte et non à mesurer l'achalandage.",
    straight3:
      "<b>Où vos données résident.</b> Nos serveurs et notre base de données sont hébergés chez des fournisseurs à l'extérieur du Canada, ce qui signifie que vos renseignements peuvent être conservés ou traités à l'étranger et assujettis aux lois de ces pays.",

    changesHeading: "Modifications",
    changes1:
      "Si nous changeons ce que nous recueillons ou pourquoi, nous mettrons cette page et sa date à jour. Si le changement exige votre consentement, nous vous le demanderons de nouveau plutôt que de le présumer.",

    contactHeading: "Nous joindre",
    contact1:
      "Pour toute demande concernant vos renseignements, ou pour vous plaindre de la façon dont nous les avons traités, écrivez-nous par le <contact>formulaire de contact</contact>. Si notre réponse ne vous satisfait pas, vous pouvez porter plainte au Commissariat à la protection de la vie privée du Canada, ou à la Commission d'accès à l'information si vous êtes au Québec.",
  },

  Cookies: {
    title: "Politique sur les témoins",
    lastUpdated: "Dernière mise à jour : {date}",
    intro:
      "Cette politique explique comment Vetriconn utilise les témoins (aussi appelés cookies) et les technologies semblables lorsque vous visitez notre site, pourquoi nous les utilisons et comment vous pouvez les contrôler. Elle fait partie de notre <privacy>politique de confidentialité</privacy>. Veuillez la lire avec ce document.",

    whatHeading: "Qu'est-ce qu'un témoin?",
    what1:
      "Un témoin est un petit fichier texte qu'un site enregistre sur votre ordinateur ou votre téléphone lors de votre visite. Il permet au site de retenir certaines choses à votre sujet, comme le fait que vous êtes connecté ou la façon dont vous préférez voir la page, pour que vous n'ayez pas à les régler de nouveau à chaque page.",
    what2:
      "Les sites utilisent aussi des technologies semblables qui fonctionnent de la même manière mais conservent l'information dans votre navigateur plutôt que dans un témoin. Lorsque cette politique dit témoins, elle désigne les deux.",

    consentHeading: "Votre consentement",
    consent1:
      "À votre première visite, nous vous demandons si vous acceptez les témoins de statistiques. Rien de facultatif n'est conservé avant votre réponse. Si vous acceptez, nous déposons les témoins décrits sous Témoins de statistiques ci-dessous. Si vous refusez, nous ne le faisons pas, et le site fonctionne normalement sans eux.",
    consent2:
      "Un petit nombre de témoins sont nécessaires au fonctionnement même du site, et ceux-là sont déposés quelle que soit votre réponse. Ils sont décrits sous Témoins nécessaires ci-dessous. Nous ne pouvons pas offrir le service sans eux, ils ne font donc pas partie du choix.",

    withdrawHeading: "Retirer votre consentement",
    withdraw1:
      "Vous pouvez changer d'avis à tout moment en effaçant les témoins et les données de ce site dans les paramètres de votre navigateur. Cela supprime votre réponse enregistrée avec tout le reste, et nous vous poserons la question de nouveau à votre prochaine visite.",

    whyHeading: "Pourquoi nous utilisons des témoins",
    whyIntro: "Nous utilisons des témoins pour :",
    why1: "Vous garder connecté lorsque vous passez d'une page à l'autre",
    why2:
      "Retenir la façon dont vous préférez lire le site, par exemple un texte plus grand ou un contraste plus élevé",
    why3:
      "Retenir votre réponse à cette question sur les témoins pour ne pas vous la poser sans cesse",
    why4:
      "Comprendre de quels sites les gens arrivent, pour savoir où joindre davantage de vétérans et de retraités",
    whyClosing:
      "Nous n'utilisons pas de témoins pour la publicité. Nous ne vendons pas ce qu'ils enregistrent et nous ne permettons à aucune autre entreprise de déposer des témoins par notre site.",

    setHeading: "Les témoins que nous déposons",
    necessaryHeading: "Témoins nécessaires",
    necessary1:
      "<b>La connexion.</b> Lorsque vous vous connectez, nous déposons un témoin qui vous garde connecté pendant que vous naviguez sur le site. Il est lisible uniquement par nos serveurs, jamais par les scripts qui s'exécutent dans la page, et il se termine à son expiration ou à votre déconnexion.",
    necessary2:
      "<b>Vos réglages de lecture.</b> Si vous modifiez la taille du texte ou le contraste, nous enregistrons ce choix pour que le site ait la même apparence la prochaine fois. Il demeure jusqu'à ce que vous l'effaciez.",
    necessary3:
      "<b>Votre choix sur les témoins.</b> Nous enregistrons votre réponse à la question ci-dessus pour ne pas la reposer à chaque page. Elle demeure jusqu'à ce que vous l'effaciez.",

    analyticsHeading: "Témoins de statistiques",
    analytics1:
      "Ceux-ci ne sont déposés que si vous les acceptez. Ils nous permettent d'enregistrer de quel site vous venez, toute étiquette de campagne présente dans le lien que vous avez suivi, et les pages que vous ouvrez, afin de savoir lesquels de nos efforts joignent réellement des gens. L'un d'eux indique simplement que votre visite a déjà été comptée, pour qu'une même visite ne soit pas enregistrée deux fois, et il se termine à la fermeture de l'onglet.",
    analytics2:
      "Ce qu'ils enregistrent est conservé 90 jours, puis supprimé automatiquement. Nous ne conservons pas votre adresse IP ni la chaîne d'identification de votre navigateur, et lorsqu'une adresse Web est enregistrée, nous ne gardons que le domaine, pas la page complète.",

    disablingHeading: "Désactiver les témoins",
    disabling1:
      "Vous pouvez bloquer ou supprimer les témoins dans les paramètres de votre navigateur. Chaque navigateur est différent, consultez donc son menu d'aide pour savoir comment faire. Bloquer tous les témoins touche la plupart des sites que vous visitez, pas seulement celui-ci, et sur ce site cela vous empêchera de vous connecter et fera perdre vos réglages de lecture.",
    disabling2:
      "Si vous voulez seulement bloquer les témoins facultatifs, il suffit de refuser quand nous posons la question, ou d'effacer les données de ce site et de refuser la prochaine fois.",

    changesHeading: "Modifications de cette politique",
    changes1:
      "Si nous commençons à utiliser des témoins pour une raison qui n'est pas décrite ici, nous mettrons cette page et sa date à jour, et nous demanderons votre consentement de nouveau là où la loi l'exige.",

    contactHeading: "Nous joindre",
    contact1:
      "Si vous avez une question sur cette politique ou sur ce que nous détenons à votre sujet, écrivez-nous par le <contact>formulaire de contact</contact>. Notre <privacy>politique de confidentialité</privacy> couvre les renseignements que vous nous fournissez directement, comme votre profil et vos candidatures.",
  },

  Jobs: {
    heroHeadlineLead: "Trouvez le",
    heroHeadlineUnderline: "poste qui vous convient",
    heroHeadlineFor: "pour",
    heroHeadlineHighlight: "l'expérience que vous apportez",
    heroBody:
      "Parcourez des offres d'emploi vérifiées pour les vétérans et les retraités du Canada, des postes flexibles qui correspondent à votre expérience, à vos compétences et à votre mode de vie.",
    heroAlt1: "Professionnel au travail à son bureau",
    heroAlt2: "Professionnel d'expérience en collaboration",
    heroAlt3: "Vétéran dans un cadre professionnel",

    openRolesEyebrow: "Postes à pourvoir",
    resultsFor: 'Résultats pour "{query}"',
    recentlyPosted: "Publiés récemment",
    loadFailedShort: "Impossible de charger les emplois pour le moment.",
    opportunityCount:
      "{count, plural, =0 {Aucune occasion offerte} one {# occasion offerte} other {# occasions offertes}}",

    searchPlaceholder: "Chercher par poste, entreprise ou mot-clé",
    searchAriaLabel: "Chercher des emplois",
    searchSubmit: "Chercher",
    /** Pay filter on the board, and the badge unpaid listings carry. */
    payFilterAriaLabel: "Filtrer par rémunération",
    payFilterAll: "Tous les postes",
    payFilterPaid: "Postes rémunérés",
    payFilterVolunteer: "Bénévolat",
    volunteerBadge: "Bénévolat, non rémunéré",
    /*
      The dollar sign follows the figure in French, after a space that must
      not break across lines, hence the \u00a0. "45 k$" is the abbreviation
      the Office québécois de la langue française gives for thousands of
      dollars.
    */
    pay: {
      amount: "{value}\u00a0$",
      amountThousands: "{value}\u00a0k$",
      amountWithCurrency: "{value}\u00a0$ {currency}",
      range: "{min} à {max}",
      from: "À partir de {amount}",
      upTo: "Jusqu'à {amount}",
      perHour: "{pay} l'heure",
      perYear: "{pay} par année",
      hourly: "{pay} l'heure",
    },
    searchingMore:
      "Nous consultons d'autres sources pour cette recherche. Les nouvelles offres apparaîtront quand vous actualiserez la page, ou relancez la recherche dans un moment.",

    listAriaLabel: "Offres d'emploi",
    loadingJobs: "Chargement des emplois",
    cardAriaLabel: "{role} chez {company}",
    locationFallback: "Canada",

    emptyLoadFailed: "Impossible de charger les emplois en ce moment",
    emptyLoadFailedBody:
      "Un problème est survenu de notre côté. Veuillez réessayer dans un moment.",
    emptyNoMatch: 'Aucun emploi ne correspond à "{query}"',
    emptyNoMatchBody:
      "Essayez un autre mot, ou parcourez tout ce qui est offert.",
    emptyNone: "Aucun emploi offert en ce moment",
    emptyNoneBody:
      "Revenez bientôt, de nouvelles occasions sont publiées régulièrement.",
    browseAll: "Voir tous les emplois",

    paginationAriaLabel: "Pages de la liste d'emplois",
    previous: "Précédent",
    next: "Suivant",
    pageOf: "Page {page} sur {total}",

    ctaHeading: "Prêt à passer à l'étape suivante?",
    ctaBody:
      "Créez votre compte Vetriconn gratuit pour voir tous les détails des postes, enregistrer des offres et postuler en un seul clic.",
    alreadyHaveAccount: "Vous avez déjà un compte?",
  },

  JobDetail: {
    notFoundTitle: "Emploi introuvable",
    notFoundBody:
      "Cette offre n'est plus disponible. Les offres sont retirées lorsqu'un poste est pourvu ou qu'il expire.",
    backToJobs: "Voir les emplois offerts",
    metaNotFoundTitle: "Emploi introuvable",
    metaNotFoundDescription:
      "L'emploi que vous cherchez n'existe pas ou a été retiré.",

    /*
      The body of the page, components/ui/JobDescriptor.tsx.

      "Poste" for the role and "offre" for the listing, as on the board.
      "Exigences physiques" and "Cote de sécurité" are feminine on purpose:
      the values printed under them come from JobFields and agree with those
      two nouns ("Légères", "Non requise"). Renaming either label to a
      masculine noun breaks the agreement on every job that states one.
    */
    breadcrumbLabel: "Fil d'Ariane",
    breadcrumbJobs: "Emplois",
    categoryFallback: "Général",

    /*
      Not "Offre provenant de {source}": the name is whatever the board calls
      itself, and "de" before a vowel would need an elision the catalogue
      cannot make. A colon takes any name.
    */
    listedVia: "Source : {source}",
    listedViaExternal: "Offre provenant d'un site d'emploi externe",
    trustedEmployer: "Employeur de confiance",
    /*
      "Publiée" pour l'offre d'un employeur, "Affichée" pour une offre reprise
      d'un autre site : la date est alors celle où elle est apparue ici, pas
      celle de sa publication d'origine. Au féminin, comme "l'offre".
    */
    postedOn: "Publiée le {date}",
    listedOn: "Affichée le {date}",

    aboutHeading: "À propos de ce poste",
    responsibilitiesHeading: "Ce que vous ferez",
    requirementsHeading: "Ce que nous recherchons",
    experienceRequirement: "Expérience : {level}",
    benefitsHeading: "Avantages sociaux",
    hiringProcessHeading: "Processus d'embauche",
    screeningNote:
      "{count, plural, one {Ce poste comporte # courte question de présélection à laquelle vous répondrez au moment de postuler.} other {Ce poste comporte # courtes questions de présélection auxquelles vous répondrez au moment de postuler.}}",
    faqHeading: "Foire aux questions",

    fitHeading: "Cet emploi est-il fait pour vous?",
    fitMet: "Répond à ce critère",
    fitNotStated: "Non précisé pour cet emploi",
    fitVeteranTitle: "Ouvert aux vétérans",
    fitVeteranBody:
      "Cet employeur accueille et valorise l'expérience militaire dans son recrutement.",
    fitReturnersTitle: "Ouvert au retour au travail",
    fitReturnersBody:
      "Un bon choix si vous revenez sur le marché du travail après une interruption de carrière.",
    fitAccessibleTitle: "Accessible et adapté",
    fitAccessibleBody:
      "Offre des mesures d'adaptation et un milieu de travail physiquement accessible.",
    fitBenefitsTitle: "Avantages offerts",
    fitBenefitsBody:
      "Comprend des avantages sociaux en plus de la rémunération de base.",

    summaryHeading: "Sommaire du poste",
    summaryTitle: "Titre du poste",
    summaryCompany: "Entreprise",
    summaryLocation: "Lieu",
    summaryJobType: "Type d'emploi",
    summaryWorkArrangement: "Mode de travail",
    summaryWorkSchedule: "Horaire de travail",
    summaryPhysicalDemands: "Exigences physiques",
    summaryMinEducation: "Scolarité minimale",
    summarySecurityClearance: "Cote de sécurité",
    summaryLanguages: "Langues",
    summaryDriversLicence: "Permis de conduire",
    driversLicenceRequired: "Requis",
    summaryOpenings: "Postes à pourvoir",
    summaryDeadline: "Date limite de candidature",
    summaryStartDate: "Entrée en fonction prévue",
    /*
      "Salaire", as Guichet-Emplois labels it, which reads correctly over a
      range, a single figure and an hourly rate alike. An unpaid role is not a
      salary, so its row takes the wider word.
    */
    summaryPayRange: "Salaire",
    summaryPay: "Rémunération",

    externalApplyNote:
      "Vous terminerez votre candidature sur le site Web de l'employeur.",
    /*
      Kept short on purpose. The buttons in the summary card have about 240px
      for their words and an arrow, and a longer sentence wraps onto a second
      line there. "Se connecter" is also what the header's own button says.
    */
    signInToApply: "Se connecter pour postuler",
    ownListing: "Vous avez publié cette offre",
    applyNow: "Postuler maintenant",
    alreadyApplied: "Candidature déjà envoyée",
    continueDraft: "Reprendre le brouillon",
    applyForJob: "Postuler à cet emploi",
    saving: "Enregistrement...",
    jobSaved: "Offre enregistrée",
    saveJob: "Enregistrer l'offre",
    saveFailedTitle: "Impossible d'enregistrer cette offre",
    saveFailedBody: "Veuillez réessayer dans un moment.",
    /* Turned to avoid "embauché", which would force a gender on the reader. */
    profileTip:
      "Remplissez votre profil pour augmenter vos chances de décrocher un emploi",
  },

  JobApply: {
    redirectingToSignIn: "Redirection vers la page de connexion...",
    externalHeading: "Postulez sur le site Web de l'employeur",
    externalBody:
      "Ce poste passe par le processus de candidature de l'employeur. Nous vous y conduisons pour terminer votre candidature.",
    externalContinue: "Poursuivre la candidature",
    backToJob: "Retour aux détails de l'offre",
    unavailableHeading: "Cette offre n'est plus disponible",
    unavailableBody:
      "Le poste a été pourvu ou l'offre a été retirée. Si vous aviez un brouillon ici, nous l'avons supprimé.",
  },

  /*
    Le formulaire de candidature.

    Words kept from the rest of this file: "candidature" for the application,
    "curriculum vitae" for the resume (as Home and Privacy have it, never
    "CV" or "résumé", which in French is a summary), "brouillon" for a draft,
    "téléverser" for uploading, "courriel", "poste" for the role, "questions
    de présélection" as on the job page. The cover letter is "lettre de
    présentation", the term the Office québécois de la langue française gives
    and the one Canadian job boards use; "lettre de motivation" is France.

    Headings are in sentence case: French does not capitalise every word of a
    title the way the English form does.
  */
  JobApplyForm: {
    heading: "Envoyez votre candidature",
    intro:
      "Prenez le temps de remplir chaque section. Nous avons déjà inscrit certains renseignements de votre profil pour vous faire gagner du temps.",

    contactTitle: "Renseignements personnels",
    contactSubtitle: "Veuillez vérifier que vos coordonnées sont exactes.",
    fullNameLabel: "Nom complet",
    fullNameHelp:
      "Tel qu'il figure sur votre pièce d'identité, pour que l'employeur puisse le faire correspondre à vos références.",
    fullNamePlaceholder: "Votre nom complet",
    emailLabel: "Adresse courriel",
    emailHelp: "C'est là que l'employeur vous répondra. Vérifiez-la bien.",
    emailPlaceholder: "votrenom@exemple.com",
    phoneLabel: "Numéro de téléphone",
    phoneHelp:
      "Nous l'utilisons seulement pour vous joindre au sujet de cette candidature.",
    phoneCountryLabel: "Pays du numéro de téléphone",
    websiteLabel: "Site Web personnel",
    websiteHelp:
      "Votre page d'accueil, votre blogue ou le site de votre entreprise.",
    websitePlaceholder: "exemple.com",
    portfolioLabel: "Adresse du portfolio",
    portfolioHelp: "Transmise uniquement à cet employeur.",
    portfolioPlaceholder: "dribbble.com/votrenom",
    /*
      Drawn beside "Nom complet" and beside "Adresse courriel", a masculine
      label and a feminine one, so it is worded without a participle that
      would have to agree with one of them.
    */
    fromProfile: "Depuis votre profil",
    /* The same word after "le champ" and after "la question". */
    requiredMark: "(obligatoire)",

    experienceTitle: "Expérience de travail et compétences",
    experienceSubtitle:
      "Parlez-nous de votre expérience et de vos compétences pertinentes.",
    experienceLabel: "Décrivez votre expérience pertinente",
    experiencePlaceholder: "Décrivez votre expérience en lien avec ce poste...",
    experienceHelp:
      "Ce que vous avez fait, et où. La lettre ci-dessous sert à dire pourquoi ce poste vous intéresse.",
    /*
      "J'ai de 3 à 5 ans d'expérience comme ...". "Comme" takes the job title
      with no article, so a title of either gender, or one typed in English,
      still reads as a sentence. The last span is "plus de 20 ans" in lower
      case, which is why the spans are spelled out here and not borrowed from
      the sign-up dropdown.
    */
    experienceOpener:
      "J'ai {span, select, experience0to2 {de 0 à 2 ans} experience3to5 {de 3 à 5 ans} experience6to10 {de 6 à 10 ans} experience11to15 {de 11 à 15 ans} experience16to20 {de 16 à 20 ans} experience20plus {plus de 20 ans} other {{years}}} d'expérience comme {role}.",
    coverLetterLabel: "Lettre de présentation",
    coverLetterPlaceholder: "Pourquoi ce poste, et pourquoi vous…",
    /* Feminine, agreeing with "la lettre". */
    coverLetterHelp:
      "Facultative, et c'est ce que la plupart des employeurs lisent en premier. Un court paragraphe suffit.",
    skillsLabel: "Sélectionnez vos compétences",
    skillsHintEmployer:
      "Voici les compétences indiquées par l'employeur : choisissez celles que vous possédez.",
    skillsHintGeneric: "Choisissez les compétences qui s'appliquent à vous.",
    addSkillLabel: "Ajouter une compétence qui ne figure pas dans la liste",
    /*
      Much shorter than the label above on purpose. A placeholder does not
      wrap, and on a phone with the text size turned up the box is down to
      its 13rem minimum, which leaves about 11.4rem for the words once the
      padding is out. "Ajoutez une autre compétence" needs 12.5rem in the
      site's font and lost its last letters there. This needs 7.5rem. The
      label keeps the full sentence for a screen reader.
    */
    addSkillPlaceholder: "Autre compétence",
    addSkillButton: "Ajouter",

    availabilityTitle: "Disponibilité et préférences",
    availabilitySubtitle:
      "Indiquez-nous quand vous pouvez commencer et l'horaire que vous préférez.",
    /* "Entrée en fonction", as the job page says for its expected start. */
    startDateLabel: "Date d'entrée en fonction au plus tôt",
    startDateHint: "À partir de quand pourriez-vous commencer à travailler?",
    startDatePlaceholder: "Sélectionnez une date...",
    scheduleLabel: "Horaire souhaité",
    /* "Mode de travail", as the job page calls on-site, remote and hybrid. */
    workLocationLabel: "Mode de travail souhaité",
    noPreferenceSelected: "Sélectionnez votre préférence...",

    resumeTitle: "Téléversez votre curriculum vitae",
    resumeSubtitle:
      "Joignez votre curriculum vitae pour nous aider à mieux connaître votre parcours.",
    resumeFromProfile: "Utiliser un curriculum vitae de votre profil",
    resumeAdded: "Ajouté le {date}",
    resumeUploadInstead: "Téléverser plutôt un autre fichier",
    resumeRemove: "Retirer le fichier",
    resumeChooseDifferent: "Choisir un autre fichier",
    resumeDropTitle: "Glissez et déposez votre curriculum vitae ici",
    resumeDropBrowse: "ou cliquez pour parcourir vos fichiers",
    /* "Mo", mégaoctet, with a space before the unit as French sets it. */
    resumeMaxSize: "Maximum {megabytes, number} Mo",
    resumeWrongType:
      "Veuillez téléverser un document PDF ou Word (.pdf, .doc, .docx)",
    resumeTooLarge: "Le fichier doit faire moins de {megabytes, number} Mo",
    /* Octets: "o", "ko" and "Mo" are the symbols the OQLF gives. */
    fileSizeBytes: "{size} o",
    fileSizeKilobytes: "{size} ko",
    fileSizeMegabytes: "{size} Mo",

    screeningTitle: "Questions de présélection",
    screeningSubtitle: "Quelques courtes questions de l'employeur.",
    screeningAnswerPlaceholder: "Écrivez votre réponse...",
    screeningYes: "oui",
    screeningNo: "non",

    extraTitle: "Renseignements supplémentaires",
    extraSubtitle:
      "Facultatif : ajoutez tout ce que vous aimeriez nous faire savoir.",
    extraLabel: "Souhaitez-vous nous faire part d'autre chose?",
    extraPlaceholder: "Écrivez votre réponse ici...",
    extraHint:
      "Par exemple des contraintes de disponibilité, des besoins d'adaptation ou des qualifications supplémentaires.",

    reviewNoticeTitle: "Veuillez vérifier vos renseignements",
    reviewNoticeBody:
      "Avant d'envoyer votre candidature, prenez un moment pour relire vos réponses. Une fois qu'elle est envoyée, vous ne pourrez peut-être plus la modifier.",
    reviewAndSubmit: "Vérifier et envoyer",
    submitting: "Envoi en cours...",
    submit: "Envoyer la candidature",
    backToEditing: "Retour à la modification",
    saveDraft: "Enregistrer et terminer plus tard",

    applyingForRole: "Vous postulez à ce poste.",
    progressHeading: "Progression de la candidature",
    /*
      Counted on {completed}, not on {total} as in English: it is the
      completed sections the participle agrees with, and French treats zero
      as singular ("0 section sur 4 terminée").
    */
    progressCount:
      "{completed, plural, one {# section sur {total, number} terminée} other {# sections sur {total, number} terminées}}",

    reviewContactTitle: "Renseignements personnels",
    reviewExperienceTitle: "Expérience et compétences",
    reviewAvailabilityTitle: "Disponibilité",
    reviewResumeTitle: "Curriculum vitae",
    reviewScreeningTitle: "Questions de présélection",
    reviewExtraTitle: "Renseignements supplémentaires",
    reviewFullName: "Nom complet",
    reviewEmail: "Adresse courriel",
    reviewPhone: "Numéro de téléphone",
    reviewWebsite: "Site Web personnel",
    reviewPortfolio: "Adresse du portfolio",
    reviewExperience: "Expérience pertinente",
    reviewCoverLetter: "Lettre de présentation",
    reviewSkills: "Compétences",
    reviewStartDate: "Entrée en fonction au plus tôt",
    reviewSchedule: "Horaire souhaité",
    reviewWorkLocation: "Mode de travail",
    reviewAttached: "Fichier joint",
    reviewExtra: "Autre chose à ajouter",
    reviewNoAnswer: "Aucune réponse",
    reviewEdit: "Modifier<hidden> la section {section}</hidden>",

    toastScreeningTitle: "Répondez aux questions obligatoires",
    toastScreeningBody:
      "Vous devez répondre à certaines questions de présélection avant de postuler.",
    toastContactTitle: "Ajoutez vos coordonnées",
    toastContactBody:
      "Votre nom, votre courriel et votre numéro de téléphone sont nécessaires pour que l'employeur puisse vous joindre.",
    toastSubmitFailedTitle: "Votre candidature n'a pas été envoyée",
    toastSubmitFailedBody: "Une erreur est survenue. Veuillez réessayer.",
    toastDraftSavedTitle: "Brouillon enregistré",
    toastDraftSavedBody: "Vous pourrez reprendre cette candidature plus tard.",
    toastDraftFailedTitle: "Échec de l'enregistrement",
    toastDraftFailedBody:
      "Impossible d'enregistrer le brouillon. Veuillez réessayer.",

    /*
      "Votre candidature pour le poste", then the title on its own line, then
      "chez ...". No "de" before the title: it would need an elision in front
      of a vowel, and the catalogue cannot make one.
    */
    successHeading: "Candidature envoyée",
    successFor: "Votre candidature pour le poste",
    successAtCompany: "chez {company}",
    /* "transmise" and "l'examinera" both refer to "la candidature". */
    successBody:
      "Nous l'avons transmise à l'employeur. Il l'examinera et communiquera avec vous si votre profil correspond. Cela prend habituellement de 3 à 5 jours ouvrables.",
    successBrowse: "Voir d'autres emplois",
    successApplied: "Voir mes candidatures",
    successTip:
      "<b>Conseil :</b> vérifiez votre boîte de réception pour y trouver une confirmation. Pensez aussi à regarder dans votre dossier de courrier indésirable.",

    /* The first two are the words JobFields.jobType uses for the same thing. */
    schedule: {
      "full-time": "Temps plein",
      "part-time": "Temps partiel",
      flexible: "Horaire flexible",
      "shift-work": "Travail par quarts",
      weekdays: "En semaine seulement",
      weekends: "Disponible la fin de semaine",
    },
    /* As JobFields.workArrangement names them. */
    workLocation: {
      "on-site": "Sur place",
      remote: "Télétravail",
      hybrid: "Hybride",
      "no-preference": "Aucune préférence",
    },
    /*
      "Microsoft Office" is a product name and "Leadership" is the word used
      in Canadian French too, so both are listed as shared by design in
      __tests__/copy/messageCatalogues.test.ts.
    */
    fallbackSkills: {
      customerService: "Service à la clientèle",
      phoneCommunication: "Communication téléphonique",
      problemSolving: "Résolution de problèmes",
      dataEntry: "Saisie de données",
      microsoftOffice: "Microsoft Office",
      teamCollaboration: "Travail d'équipe",
      leadership: "Leadership",
      projectManagement: "Gestion de projet",
      timeManagement: "Gestion du temps",
      technicalWriting: "Rédaction technique",
      publicSpeaking: "Prise de parole en public",
      analyticalThinking: "Esprit d'analyse",
    },
  },

  /*
    "Activité" rather than "événement" throughout.

    Both are correct French, and "activité" is the word Canadian public bodies
    use for a programme of career fairs, workshops and commemorations, which
    is what this list is. "Événement" in Québécois usage leans towards the
    one-off and the newsworthy, so a monthly networking morning announced as
    an "événement" reads a little grand for what it is.
  */
  Events: {
    heroEyebrow: "À l'horaire",
    heroHeadlineLead: "Des activités pour celles et ceux qui ont",
    heroHeadlineUnderline: "servi et travaillé",
    heroBody:
      "Salons de l'emploi, ateliers, commémorations et journées de bénévolat partout au Canada. Certaines se tiennent dans une salle près de chez vous, d'autres se suivent depuis la table de cuisine.",

    upcomingHeading: "À venir",
    pastHeading: "Déjà passées",
    eventCount:
      "{count, plural, =0 {Aucune activité} one {# activité} other {# activités}}",
    loadFailedShort: "Les activités n'ont pas pu être chargées",
    loadingEvents: "Chargement des activités",
    listAriaLabel: "Activités",

    filterWhen: "Afficher",
    filterCategory: "Catégorie",
    filterFormat: "Format",
    filterProvince: "Province",
    filterAny: "Toutes",
    filtersToggle: "Filtres",
    filtersApplied:
      "{count, plural, one {# filtre appliqué} other {# filtres appliqués}}",
    clearFilters: "Effacer tous les filtres",
    cityPlaceholder: "Chercher par ville",
    cityAriaLabel: "Chercher des activités par ville",
    searchSubmit: "Chercher",
    filtersNeedScript:
      "Les filtres nécessitent JavaScript, qui est désactivé dans votre navigateur. La recherche par ville fonctionne quand même.",

    whenUpcoming: "Prochainement",
    whenPast: "Passées",
    whenAll: "Toutes les activités",

    categoryCareerFair: "Salon de l'emploi",
    categoryNetworking: "Réseautage",
    categoryWorkshop: "Atelier",
    categoryCommunity: "Communauté",
    categoryCommemoration: "Commémoration",
    categoryVolunteering: "Bénévolat",
    categoryOther: "Autre",

    formatInPerson: "Sur place",
    formatVirtual: "En ligne",
    formatHybrid: "Sur place et en ligne",

    /*
      Les heures suivent la convention canadienne-française : "18 h à 21 h".
      Jamais un tiret, qu'un lecteur d'écran annonce comme un silence.
    */
    timeSeparator: "à",
    /*
      Une activité qui se termine un autre jour. {start} et {end} contiennent
      déjà "à" entre la date et l'heure ("lundi 1 mars 2027 à 18 h 00"); les
      relier par un troisième "à" donnait le même mot trois fois avec deux
      sens. D'où "Du ... au ...".
    */
    dateRange: "Du {start} au {end}",

    emptyNone: "Aucune activité au calendrier pour l'instant",
    emptyNoneBody:
      "Rien n'a encore été annoncé. De nouvelles activités s'ajoutent à mesure qu'elles sont confirmées : cela vaut la peine de revenir voir.",
    emptyNoMatch: "Aucune activité ne correspond à ces filtres",
    emptyNoMatchBody:
      "Essayez une catégorie plus large, une autre province, ou effacez les filtres pour voir tout ce qui s'en vient.",
    emptyLoadFailed: "Les activités n'ont pas pu être chargées",
    emptyLoadFailedBody:
      "Un problème est survenu de notre côté. Un nouvel essai dans un moment règle habituellement la situation.",
    browseAll: "Voir toutes les activités",

    previous: "Précédent",
    next: "Suivant",
    pageOf: "Page {page} sur {total}",
    paginationAriaLabel: "Pagination des activités",

    ctaHeading: "Vous cherchez aussi du travail?",
    ctaBody:
      "Le babillard d'emplois regroupe des postes à temps partiel, à temps plein et bénévoles pour les retraités et les vétérans partout au Canada.",
  },

  EventDetail: {
    notFoundTitle: "Activité introuvable",
    notFoundBody:
      "Cette activité n'est plus affichée. Elle a peut-être été retirée, ou le lien est erroné.",
    backToEvents: "Retour aux activités",
    seeAllEvents: "Voir toutes les activités",
    breadcrumbLabel: "Fil d'Ariane",
    breadcrumbEvents: "Activités",
    detailsLabel: "Détails de l'activité",
    metaNotFoundTitle: "Activité introuvable",
    metaNotFoundDescription:
      "L'activité que vous cherchez n'existe pas ou a été retirée.",

    whenHeading: "Quand",
    whereHeading: "Où",
    organizerHeading: "Organisée par",
    timeZoneNote:
      "Toutes les heures sont indiquées en {zone}, le fuseau horaire de l'activité.",
    aboutHeading: "À propos de cette activité",
    onlineOnly: "En ligne",

    registerCta: "S'inscrire",
    joinCta: "Participer en ligne",

    cancelledTitle: "Cette activité a été annulée",
    cancelledBody:
      "L'organisateur l'a annulée. Cette page reste en ligne pour que toute personne ayant le lien sache de ne pas se déplacer.",
    cancelledWithReason: "L'organisateur l'a annulée : {reason}",
    pastNotice:
      "Cette activité a déjà eu lieu. Elle reste sur le site à titre de rappel de ce qui a été offert.",
  },

  /**
   * La liste publique des actualités.
   *
   * Les manchettes elles-mêmes ne sont pas ici et ne peuvent pas l'être :
   * elles arrivent des fils de Canada.ca telles quelles. Tout ce qui les
   * entoure l'est, y compris `languageNote`, qui dit au lecteur, dans sa
   * langue, que les manchettes ne le sont pas.
   */
  News: {
    heroEyebrow: "Dans l'actualité",
    heroHeadlineLead: "Les annonces des",
    heroHeadlineUnderline: "ministères fédéraux",
    heroBody:
      "Les communiqués d'Anciens Combattants Canada, de la Défense nationale et du volet aînés du gouvernement du Canada. Chaque manchette renvoie à la page du ministère, où se trouve le communiqué complet.",

    languageNote:
      "Ces manchettes proviennent des fils de nouvelles en anglais de Canada.ca.",

    heading: "Dernières manchettes",
    newsCount:
      "{count, plural, =0 {Aucune manchette} one {# manchette} other {# manchettes}}",
    loadFailed: "Les manchettes n'ont pas pu être chargées",
    loadFailedBody:
      "Un problème est survenu de notre côté. Un nouvel essai dans un moment règle habituellement la situation.",
    loadingNews: "Chargement des manchettes",
    listAriaLabel: "Manchettes",

    filterCategory: "Sujet",
    filterAll: "Tous les sujets",
    categoryVeterans: "Anciens Combattants",
    categoryDefence: "Défense nationale",
    categorySeniors: "Aînés",

    publishedByLabel: "Publié par",
    publishedOnLabel: "Publié le",
    opensInNewTab: "s'ouvre dans un nouvel onglet",

    emptyNone: "Aucune manchette pour l'instant",
    emptyNoneBody:
      "Les fils sont vérifiés toutes les quelques heures. Rien n'est encore arrivé : cela vaut la peine de revenir voir plus tard.",
    emptyNoMatch: "Aucune manchette sur ce sujet",
    emptyNoMatchBody:
      "Rien n'a été publié récemment sous ce sujet. Essayez un autre sujet, ou voyez tout.",
    browseAll: "Voir toutes les manchettes",

    previous: "Précédent",
    next: "Suivant",
    pageOf: "Page {page} sur {total}",
    paginationAriaLabel: "Pagination des actualités",

    ctaHeading: "Vous cherchez du travail?",
    ctaBody:
      "Des postes à temps partiel, à temps plein et bénévoles pour les retraités et les vétérans vous attendent sur le babillard.",
  },

  /**
   * Le carrefour communautaire, à /community.
   */
  Community: {
    heroEyebrow: "Communauté",
    heroHeadlineLead: "Plus qu'un",
    heroHeadlineUnderline: "babillard d'emplois",
    heroBody: "Les parties de Vetriconn qui ne consistent pas à postuler.",

    sectionsAriaLabel: "Sections de la communauté",

    eventsTitle: "Activités",
    eventsBody:
      "Salons de l'emploi, ateliers, commémorations et journées de bénévolat, sur place et en ligne.",
    eventsCta: "Voir ce qui s'en vient",

    newsTitle: "Actualités",
    newsBody:
      "Les manchettes fédérales sur les vétérans, la défense et les aînés.",
    newsCta: "Lire les manchettes",

    nextEventLabel: "Prochaine activité",
    latestHeadlineLabel: "Dernière manchette",

    soonTitle: "Un lieu d'échange, bientôt",
    soonBody:
      "Un endroit pour partager des conseils et échanger des récits avec d'autres membres. C'est encore en construction.",
  },

  Terms: {
    title: "Conditions d'utilisation",
    effectiveAndUpdated:
      "En vigueur le {effective}. Dernière mise à jour : {updated}.",
    intro1:
      "Ces conditions s'appliquent à toute personne qui utilise Vetriconn. Les sections A, B et C portent respectivement sur les chercheurs d'emploi, les employeurs et les diffuseurs : la plupart des lecteurs n'ont besoin que de celle qui les décrit, en plus de la section D, qui s'applique à tous. Lorsqu'une section qui vous concerne entre en conflit avec la section D, votre section a préséance.",
    intro2:
      "Deux documents complémentaires sont mentionnés tout au long du texte et font partie de ce que vous acceptez : la <privacy>politique de confidentialité</privacy> et la <cookies>politique sur les témoins</cookies>.",
    contentsHeading: "Sommaire",
    onThisPage: "Sur cette page",
    englishOnlyNotice:
      "Les conditions ci-dessous sont présentées en anglais. Il s'agit du texte juridique tel qu'il nous a été fourni, et c'est la version anglaise qui fait foi. Si vous souhaitez de l'aide pour comprendre ces conditions, écrivez-nous par le formulaire de contact et une personne les parcourra avec vous.",
    footerQuestions:
      "Pour toute question sur ces conditions, écrivez-nous par le <contact>formulaire de contact</contact>. Si vous avez besoin d'aide pour lire cette page avec une technologie d'assistance, appelez-nous au <phone>1-647-889-9542</phone> ou écrivez à <email>accessibility@VetriConn.com</email>.",
  },

  Auth: {
    signInAside: "Bon retour dans la communauté <brand>Vetriconn</brand>",
    signInHeading: "Bon retour",
    signInBody:
      "Connectez-vous pour accéder à votre compte et trouver des occasions.",
    sessionExpired:
      "Votre session a expiré. Veuillez vous reconnecter pour continuer.",
    unverifiedNotice:
      "Votre adresse courriel n'est pas encore vérifiée. Cherchez le lien de vérification dans votre boîte de réception, ou nous pouvons vous en envoyer un nouveau.",
    resendSent:
      "Envoyé. Vérifiez votre boîte de réception (et votre dossier de courrier indésirable).",
    resendSending: "Envoi en cours...",
    resend: "Renvoyer le courriel de vérification",
    resendFailedTitle: "Impossible de renvoyer le courriel",
    resendFailedBody: "Veuillez réessayer dans un moment.",
    emailLabel: "Courriel",
    emailPlaceholder: "vous@exemple.com",
    emailHelperSignIn: "Utilisez le courriel avec lequel vous vous êtes inscrit.",
    passwordLabel: "Mot de passe",
    passwordPlaceholder: "Entrez votre mot de passe",
    forgotPassword: "Mot de passe oublié?",
    rememberMe: "Se souvenir de moi sur cet appareil",
    signingIn: "Connexion en cours...",
    signInSubmit: "Se connecter",
    newHere: "Nouveau sur Vetriconn?",
    createFreeAccount: "Créer un compte gratuit",
    createFreeAccountNote: "Quelques minutes suffisent pour commencer",
    trustSecure: "Connexion sécurisée",
    trustPrivacy: "Confidentialité protégée",

    twoFactorTitle: "Vérification en deux étapes",
    twoFactorRecoveryTitle: "Entrez un code de récupération",
    twoFactorSigningInAs: "Connexion en tant que {email}",
    twoFactorSubtitle: "Accès sécurisé au compte",
    twoFactorClose: "Fermer",
    twoFactorCodeLabel: "Code d'authentification",
    twoFactorRecoveryLabel: "Code de récupération",
    twoFactorCodeHelp:
      "Ouvrez l'application d'authentification sur votre appareil mobile pour voir votre code de vérification temporaire à 6 chiffres.",
    twoFactorRecoveryHelp:
      "Entrez l'un des 10 codes de récupération générés lors de la configuration de la vérification en deux étapes. Chaque code ne peut servir qu'une seule fois.",
    twoFactorCodeInvalid:
      "Veuillez entrer un code d'authentification valide à 6 chiffres.",
    twoFactorRecoveryInvalid:
      "Veuillez entrer un code de récupération valide (8 caractères au minimum).",
    twoFactorFailed: "La vérification a échoué. Veuillez réessayer.",
    twoFactorUseApp: "Utiliser l'application d'authentification",
    twoFactorUseRecovery: "Utiliser un code de récupération",
    twoFactorCancel: "Annuler",
    twoFactorVerifying: "Vérification...",
    twoFactorVerify: "Vérifier",
    checkDetailsTitle: "Vérifiez vos renseignements",
    checkDetailsBody: "Veuillez corriger les erreurs et réessayer",
    loginFailedTitle: "La connexion a échoué",
    loginFailedBody: "La connexion a échoué",

    forgotHeading: "Mot de passe oublié?",
    forgotBody:
      "Entrez le courriel de votre compte et nous vous enverrons un lien pour en définir un nouveau.",
    forgotEmailHelper:
      "Utilisez le même courriel que pour vous connecter.",
    forgotEmailEmpty: "Entrez le courriel avec lequel vous vous connectez.",
    forgotEmailInvalid: "Cette adresse courriel ne semble pas valide.",
    forgotSending: "Envoi en cours...",
    forgotSubmit: "Envoyer le lien de réinitialisation",
    forgotSentHeadingInbox: "Vérifiez votre boîte de réception",
    forgotSentBody:
      "Si un compte existe pour <address>{email}</address>, nous avons envoyé un lien pour réinitialiser votre mot de passe. Il expire dans une heure.",
    forgotSentSpam:
      "Toujours rien? Vérifiez votre dossier de courrier indésirable avant de réessayer.",
    backToSignIn: "Retour à la connexion",
    useDifferentEmail: "Utiliser un autre courriel",
    forgotToastTitle: "Demande traitée",
    forgotToastBody:
      "Si un compte existe avec ce courriel, un lien de réinitialisation est en route.",
    forgotFailedTitle: "La demande a échoué",
    forgotFailedBody: "Veuillez réessayer dans un moment.",

    resetHeading: "Réinitialiser votre mot de passe",
    resetBody: "Entrez un nouveau mot de passe sécuritaire pour votre compte.",
    resetInvalidLink:
      "Ce lien de réinitialisation n'est pas valide. Veuillez en demander un nouveau.",
    resetSuccessInline:
      "Mot de passe réinitialisé. Redirection vers la connexion...",
    newPasswordLabel: "Nouveau mot de passe",
    newPasswordPlaceholder: "Entrez votre nouveau mot de passe",
    confirmPasswordLabel: "Confirmer le nouveau mot de passe",
    confirmPasswordPlaceholder: "Entrez de nouveau votre nouveau mot de passe",
    resetting: "Réinitialisation...",
    resetSubmit: "Réinitialiser le mot de passe",
    resetToastTitle: "Mot de passe réinitialisé",
    resetToastBody:
      "Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.",
    resetFailedTitle: "Impossible de réinitialiser votre mot de passe",
    resetFailedGeneric: "Impossible de réinitialiser le mot de passe",

    pwTooShort: "Le mot de passe doit compter au moins 8 caractères",
    pwNeedsUpper: "Le mot de passe doit contenir une majuscule",
    pwNeedsLower: "Le mot de passe doit contenir une minuscule",
    pwNeedsNumber: "Le mot de passe doit contenir un chiffre",
    pwMismatch: "Les mots de passe ne correspondent pas",
    passwordHelp:
      "Le mot de passe doit comporter au moins 8 caractères, dont une lettre majuscule, une lettre minuscule et un chiffre.",
    emailInvalid: "Veuillez entrer une adresse courriel valide",
    passwordRequired: "Le mot de passe est obligatoire",
    fullNameRequired: "Le nom complet est obligatoire",
    nameTooShort: "Le nom doit comporter au moins 2 caractères",

    pwRuleLength: "Au moins 8 caractères",
    pwRuleUpper: "Au moins une majuscule",
    pwRuleLower: "Au moins une minuscule",
    pwRuleNumber: "Au moins un chiffre",
    pwShow: "Afficher le mot de passe",
    pwHide: "Masquer le mot de passe",
  },

  Signup: {
    aside: "Joignez la communauté <brand>Vetriconn</brand>",
    alreadyHaveAccount: "Vous avez déjà un compte?",
    agreeTo:
      "En vous inscrivant, vous acceptez nos <terms>conditions d'utilisation</terms> et notre <privacy>politique de confidentialité</privacy>",

    stepOf: "Étape {current} sur {total} : {name}",
    back: "Retour",
    continueLabel: "Continuer",
    skipForNow: "Passer pour l'instant",

    step1Title: "Créez votre compte",
    step1Subtitle: "Vos renseignements sont en sécurité avec nous",
    fullName: "Nom complet",
    fullNamePlaceholder: "Entrez votre nom complet",
    emailAddress: "Adresse courriel",
    emailAddressPlaceholder: "Entrez votre adresse courriel",
    emailTaken: "Un compte existe déjà avec ce courriel",
    emailChecking: "Vérification de la disponibilité...",
    signInInstead: "Se connecter plutôt",
    password: "Mot de passe",
    passwordPlaceholder: "Créez un mot de passe",
    confirmPassword: "Confirmer le mot de passe",
    confirmPasswordPlaceholder: "Confirmez votre mot de passe",

    marketingOptIn:
      "M'envoyer de temps à autre des nouvelles de Vetriconn et de l'embauche au Canada.",
    marketingOptInNote:
      "Facultatif. Vous recevrez de toute façon les messages concernant vos candidatures, vos offres et votre compte, et vous pouvez les arrêter à tout moment.",
    step2Title: "Comment les employeurs peuvent-ils vous joindre?",
    step2Subtitle:
      "Cela nous aide à vous proposer des occasions près de chez vous.",
    phoneNumber: "Numéro de téléphone",
    phoneHelper:
      "Les employeurs peuvent l'utiliser pour vous joindre au sujet d'une occasion.",
    regionProvince: "Province",
    regionState: "État",
    regionProvinceOrState: "Province ou État",
    regionPlaceholder: "Sélectionnez votre {region}",
    regionOptional: "Facultatif",
    city: "Ville",
    cityPlaceholder: "Entrez votre ville",

    step3Title: "Parlez-nous de votre expérience de travail",
    step3Subtitle:
      "Cela nous aide à trouver les occasions qui vous conviennent. Vous pourrez toujours le modifier plus tard.",
    jobTitle: "Titre de votre poste le plus récent",
    jobTitlePlaceholder: "Par exemple : infirmière autorisée, gérant de magasin",
    industry: "Domaine de compétence ou secteur",
    industryPlaceholder: "Sélectionnez votre secteur",
    industryHelper: "Dans quel domaine avez-vous le plus d'expérience?",
    yearsOfExperience: "Années d'expérience",
    yearsOfExperiencePlaceholder: "Sélectionnez votre niveau d'expérience",
    industryGovernment: "Gouvernement et administration publique",
    industryDefence: "Défense et forces armées",
    industryHealthcare: "Soins de santé et services médicaux",
    industryInformationTechnology: "Technologies de l'information",
    industryEngineering: "Génie",
    industryLogistics: "Logistique et chaîne d'approvisionnement",
    industryEducation: "Éducation et formation",
    industryConstruction: "Construction et métiers",
    industryFinance: "Finances et comptabilité",
    industryLawEnforcement: "Application de la loi et sécurité",
    industryTransportation: "Transport",
    industryTelecommunications: "Télécommunications",
    industryManufacturing: "Fabrication",
    industryNonProfit: "Organismes sans but lucratif et communautaires",
    industryOther: "Autre",
    experience0to2: "0 à 2 ans",
    experience3to5: "3 à 5 ans",
    experience6to10: "6 à 10 ans",
    experience11to15: "11 à 15 ans",
    experience16to20: "16 à 20 ans",
    experience20plus: "Plus de 20 ans",

    createFailedTitle: "Impossible de créer votre compte",
    createFailedBody:
      "Veuillez vérifier vos renseignements et réessayer.",
    unexpectedTitle: "Une erreur est survenue",
    unexpectedBody: "Une erreur inattendue est survenue. Veuillez réessayer.",

    verifyHeading: "Vérifiez votre courriel pour terminer votre inscription",
    verifySentTo:
      "Nous avons envoyé un lien de vérification à <address>{email}</address>",
    verifySentToFallback:
      "Nous avons envoyé un lien de vérification à votre adresse courriel",
    verifyPoint1:
      "Cliquez sur le lien de vérification dans votre courriel pour créer et activer votre compte",
    verifyPoint2:
      "Vérifiez votre dossier de courrier indésirable si vous ne le voyez pas dans votre boîte de réception",
    verifyPoint3: "Le lien expire après 24 heures",
    verifyPoint4:
      "Vous serez redirigé automatiquement une fois la vérification faite",
    notReceived: "Vous n'avez pas reçu le courriel?",
    maxAttempts:
      "Nombre maximal de renvois atteint. Veuillez joindre le <support>soutien</support> pour obtenir de l'aide.",
    resendAvailableIn: "Nouvel envoi possible dans <time>{time}</time>",
    attempts: "Tentatives : {used}/{max}",
    resending: "Envoi en cours...",
    resendVerification: "Renvoyer le courriel de vérification",
    alreadyVerified: "Déjà vérifié? Passer à la connexion",
    needHelp:
      "Besoin d'aide? Joignez notre <support>équipe de soutien</support>",
    verifiedTitle: "Courriel vérifié",
    verifiedBody: "Redirection vers la connexion...",
    tooManyTitle: "Trop de tentatives",
    tooManyBody:
      "Vous avez atteint la limite de renvois. Veuillez joindre le soutien si vous avez besoin d'aide.",
    resentTitle: "Courriel envoyé",
    resentBody:
      "Le courriel de vérification a été renvoyé. Veuillez vérifier votre boîte de réception.",
    resendFailedTitle: "Impossible de renvoyer le courriel",
    resendFailedBody: "Veuillez réessayer dans quelques instants.",
  },

  CookieConsent: {
    title: "Nous utilisons des témoins",
    body:
      "Certains vous gardent connecté et retiennent vos réglages de lecture. D'autres nous permettent de voir de quel site vous venez, pour savoir où joindre davantage de vétérans et de retraités. Consultez notre <policy>politique sur les témoins</policy>.",
    necessaryTitle: "Strictement nécessaires",
    necessaryBody:
      "Votre session de connexion, vos réglages de taille de texte et de contraste, et ce choix. Le site ne peut pas fonctionner sans eux.",
    alwaysActive: "Toujours actifs",
    analyticsTitle: "Statistiques",
    analyticsBody:
      "De quel site vous arrivez et quelles pages vous ouvrez. Conservées 90 jours, jamais vendues, aucun tiers.",
    allowAnalytics: "Autoriser les statistiques",
    managePreferences: "Gérer les préférences",
    savePreferences: "Enregistrer les préférences",
    decline: "Refuser",
    accept: "Accepter",
  },

  Errors: {
    notFoundHeading: "Page introuvable",
    notFoundBody:
      "Désolé, la page que vous cherchez n'existe pas ou a été déplacée.",
    goHome: "Retour à l'accueil",
    goBack: "Page précédente",
    errorHeading: "Une erreur est survenue",
    errorBody:
      "La page a rencontré un problème de notre côté. Vos données sont en sécurité et un nouvel essai règle habituellement la situation.",
    tryAgain: "Réessayer",
  },

  /** Controls drawn on both the public pages and the signed-in ones. */
  Shared: shared,

  /**
   * The signed-in product, one file per area in messages/fr/. Two top-level
   * keys because the public pages must not carry them: a page is sent every
   * message its provider holds (components/layout/RootShell.tsx).
   */
  App: app,
  Admin: admin,
};

export default fr;
