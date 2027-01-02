import type en from "@/messages/en/app/postings";

const messages: typeof en = {
  list: {
    heading: "Mes offres",
    count: "Vous avez {count, plural, one {# offre} other {# offres}}.",
    postJob: "Publier une offre",
    loadErrorWhat: "vos offres",
    loading: "Chargement des offres...",
    columns: {
      details: "Détails du poste",
      status: "État",
      applicants: "Candidatures",
      datePosted: "Date de publication",
      actions: "Actions",
    },
    status: {
      draft: "Brouillon",
      rejected: "Refusée",
      expired: "Expirée",
      onHold: "En suspens",
      published: "Publiée",
      awaitingApproval: "En attente d'approbation",
    },
    rejectionNext:
      "{reason} Modifiez l'offre pour corriger la situation et soumettez-la de nouveau à l'examen.",
    actionsFor: "Actions pour {role}",
    actions: {
      edit: "Modifier l'offre",
      view: "Voir l'offre publique",
      moveToDrafts: "Remettre en brouillon",
      publish: "Publier l'offre",
      delete: "Supprimer l'offre",
    },
    page: "Page {page} sur {total}",
    emptyTitle: "Aucune offre pour le moment",
    emptyBody:
      "Publiez votre première offre d'emploi pour commencer à recevoir les candidatures de personnes qualifiées.",
    deleteDialog: {
      title: "Supprimer cette offre?",
      body:
        "« {role} » sera supprimée définitivement. Les personnes dont la candidature est en cours seront avisées que l'offre a été retirée. Cette action est irréversible.",
      cancel: "Annuler",
      confirm: "Supprimer l'offre",
      deleting: "Suppression…",
    },
    toasts: {
      published: "Offre publiée",
      movedToDraft: "Offre remise en brouillon",
      statusUpdated: "L'état de l'offre a été mis à jour",
      updateFailed: "La mise à jour a échoué",
      updateFailedBody: "Impossible de mettre à jour l'offre",
      deleted: "Offre supprimée",
      deletedBody:
        "Les personnes dont la candidature était en cours ont été avisées.",
      deleteFailed: "La suppression a échoué",
      deleteFailedBody: "Impossible de supprimer l'offre",
    },
  },

  drafts: {
    heading: "Brouillons",
    newDraft: "Nouveau brouillon",
    loading: "Chargement des brouillons...",
    empty: "Aucun brouillon enregistré pour le moment.",
    updated: "Mis à jour le {date}",
  },

  errors: {
    job: "Le serveur n'a pas renvoyé l'offre",
    updatedJob: "Le serveur n'a pas renvoyé l'offre mise à jour",
    application: "Le serveur n'a pas renvoyé la candidature",
  },

  builder: {
    postHeading: "Publier une offre",
    editHeading: "Modifier votre offre",
    stepOf: "Étape {step} sur {total}",
    modeAriaLabel: "Mode de publication",
    quickPost: "Publication rapide",
    fullBuilder: "Éditeur complet",
    lockedTitle: "L'éditeur complet publie au nom d'un profil d'entreprise",
    backToDashboard: "Retour au tableau de bord",
    checkingCompany: "Vérification de votre profil d'entreprise…",
    stepNames: {
      jobDetails: "Détails du poste",
      description: "Description",
      requirements: "Exigences",
      salaryLocation: "Salaire et lieu",
      screeningHiring: "Présélection et embauche",
      review: "Vérification",
      essentials: "L'essentiel",
      preview: "Aperçu",
    },
    upsell: {
      title: "Vous voulez plus de visibilité et de meilleurs jumelages?",
      body:
        "Publier au nom d'une entreprise avec l'éditeur complet permet de saisir les détails qui servent au jumelage des candidatures.",
      switch: "Passer à l'éditeur complet",
    },
    pending: {
      title: "{name} est en cours d'examen.",
      body:
        "L'éditeur complet sera accessible une fois l'entreprise approuvée.",
      editing:
        "D'ici là, vous modifiez l'essentiel, et le reste de cette offre demeure tel quel.",
      posting:
        "En attendant, vous pouvez publier ce poste à titre personnel ici même. La publication rapide ne demande que l'essentiel.",
      check: "Voir son état",
    },
    noCompany: {
      title: "Votre compte n'est encore lié à aucune entreprise.",
      body:
        "L'éditeur complet publie au nom d'un profil d'entreprise. Les questions de présélection, les étapes d'embauche et la foire aux questions font partie d'un espace d'entreprise que vos collègues peuvent utiliser.",
      unlock: "<link>Créez une page d'entreprise</link> pour y avoir accès.",
      editing:
        "D'ici là, vous modifiez l'essentiel. Tout ce que cette offre contient en plus demeure exactement tel quel.",
      posting:
        "Pour l'instant, vous pouvez quand même publier à titre personnel avec la publication rapide, ci-dessous.",
    },
    postAs: "Publier au nom de",
    selectCompany: "Choisissez une entreprise",
    individual: "{name} (à titre personnel)",
    myself: "Moi",
    companyOwned:
      "Cette offre et ses candidatures appartiennent à l'entreprise, et vos collègues peuvent les gérer.",
    personalOwned: "Cette offre vous appartient personnellement.",
    loadingDraft: "Chargement du brouillon...",
    saveDraft: "Enregistrer le brouillon",
    back: "Retour",
    continue: "Continuer",
    publishing: "Publication...",
    publish: "Publier l'offre",
    toasts: {
      checkFields: "Vérifiez les champs en évidence",
      draftUpdated: "Brouillon mis à jour",
      draftUpdatedBody: "Le brouillon de votre offre a été mis à jour",
      draftSaved: "Brouillon enregistré",
      draftSavedBody: "Le brouillon de votre offre a été enregistré",
      draftFailed: "Impossible d'enregistrer le brouillon",
      draftFailedBody: "L'enregistrement du brouillon a échoué",
      updated: "Offre mise à jour",
      updatedBody: "Vos modifications sont en ligne",
      updatedOnHoldBody:
        "Vos modifications sont enregistrées. L'offre reste hors du babillard tant que votre entreprise est en suspens.",
      submitted: "Offre soumise à l'examen",
      submittedBody:
        "Notre équipe vérifie chaque offre avant sa mise en ligne. Nous vous aviserons dès qu'elle sera publiée.",
      publishFailed: "La publication a échoué",
      publishFailedBody: "Impossible de publier",
    },
  },

  stepper: {
    ariaLabel: "Progression",
    completed: "Terminée",
    inProgress: "En cours",
  },

  problems: {
    titleRequired: "Le titre du poste est obligatoire",
    titleRequiredForDraft:
      "Le titre du poste est obligatoire pour enregistrer un brouillon",
    categoryRequired: "La catégorie est obligatoire",
    cityRequired: "Le lieu (ville) est obligatoire",
    paymentTypeRequired: "Choisissez un type de rémunération",
    salaryRequired:
      "Ajoutez un salaire ou une fourchette, ou choisissez le type de rémunération « Bénévolat, non rémunéré »",
    salaryOrder: "Le salaire minimum ne peut pas dépasser le maximum",
    briefRequired: "Une description sommaire du poste est obligatoire",
    responsibilityRequired: "Ajoutez au moins une responsabilité",
  },

  options: {
    paymentType: {
      salary: "Salaire annuel",
      hourly: "Taux horaire",
      commission: "À commission",
      stipend: "Allocation",
      volunteer: "Bénévolat, non rémunéré",
    },
    currency: {
      CAD: "CAD ($)",
      USD: "USD ($)",
    },
  },

  fields: {
    jobTitle: "Titre du poste",
    jobTitlePlaceholder: "p. ex. Préposé au service à la clientèle",
    jobTitleHelper:
      "Utilisez un titre clair pour que les candidats plus âgés comprennent facilement en quoi consiste le poste.",
    category: "Catégorie",
    jobCategory: "Catégorie d'emploi",
    categoryPlaceholder: "Choisissez une catégorie",
    jobType: "Type d'emploi",
    jobTypePlaceholder: "Choisissez un type",
    workArrangement: "Mode de travail",
    workArrangementPlaceholder: "Choisissez un mode de travail",
    paymentType: "Type de rémunération",
    paymentTypePlaceholder: "Choisissez un type de rémunération",
    volunteerHelper:
      "Ce poste n'est pas rémunéré, les champs de salaire sont donc désactivés. L'offre affichera la mention « {label} ».",
    currency: "Devise",
    salaryMin: "Salaire (min.)",
    salaryMax: "Salaire (max.)",
    minimum: "Minimum",
    maximum: "Maximum",
    brief: "Description sommaire du poste",
    briefPlaceholder:
      "En quoi consiste ce poste et que fera la personne au quotidien?",
    briefAriaLabel: "Description sommaire du poste",
    responsibilities: "Ce que vous ferez",
    responsibilitiesHelper:
      "Énumérez les principales responsabilités, une par ligne.",
    responsibilitiesPlaceholder:
      "Accueillir et aider les clients\nUtiliser le système de point de vente\nGarder l'aire de travail propre et bien approvisionnée",
  },

  jobDetails: {
    heading: "Détails du poste",
    intro: "Définissez les éléments de base du poste que vous publiez.",
  },

  essentials: {
    heading: "L'essentiel",
    intro:
      "Seulement les renseignements de base pour mettre votre offre en ligne. Vous pourrez toujours la modifier plus tard.",
  },

  description: {
    heading: "Description du poste",
    intro:
      "Expliquez le poste simplement et honnêtement pour aider les candidats à savoir à quoi s'attendre. Utilisez la mise en forme pour faciliter la lecture.",
    requirements: "Ce que nous recherchons",
    requirementsHelper:
      "Énumérez les principales exigences ou qualifications, une par ligne. Facultatif.",
    requirementsPlaceholder:
      "À l'aise debout pendant tout un quart de travail\nSympathique, fiable et ponctuel\nDe l'expérience dans le commerce de détail est un atout",
  },

  requirements: {
    heading: "Exigences et expérience",
    intro:
      "Établissez des attentes réalistes pour les vétérans et les retraités.",
    experienceLevel: "Niveau d'expérience",
    experienceLevelPlaceholder: "Choisissez un niveau d'expérience",
    skills: "Compétences requises",
    skillsHelper:
      "Cherchez et choisissez les compétences essentielles au poste, ou saisissez les vôtres et appuyez sur Entrée.",
    physicalDemands: "Exigences physiques ou de temps (facultatif)",
    physicalDemandsPlaceholder:
      "Choisissez les exigences physiques ou de temps",
    education: "Scolarité minimale",
    educationPlaceholder: "Aucun minimum",
    clearance: "Cote de sécurité",
    clearancePlaceholder: "Aucune cote exigée",
    clearanceHelper:
      "De nombreux vétérans détiennent déjà une cote de sécurité. L'indiquer facilite le jumelage.",
    languages: "Langues",
    languagesHelper: "Choisissez les langues nécessaires pour ce poste.",
    languagesAriaLabel: "Langues requises",
    certifications: "Certifications ou permis (facultatif)",
    certificationsPlaceholder:
      "p. ex. Secourisme, chariot élévateur, permis de classe 5",
    certificationsHelper: "Séparez-les par une virgule.",
    practical: "Exigences pratiques",
    driversLicence: "Un permis de conduire est requis",
    visa: "Parrainage de visa offert",
    visaDescription:
      "Cochez si vous pouvez parrainer les candidats qui en ont besoin.",
    inclusion: "Inclusion et compatibilité",
    veteranFriendly: "Ouvert aux vétérans",
    veteranFriendlyDescription:
      "Vous accueillez et valorisez l'expérience militaire.",
    returners: "Ouvert au retour au travail",
    returnersDescription:
      "Idéal pour les personnes qui reviennent au travail après une interruption de carrière.",
    accommodations: "Mesures d'adaptation offertes au travail",
    accessible: "Milieu de travail physiquement accessible",
  },

  salaryLocation: {
    heading: "Salaire et lieu",
    intro:
      "Indiquez clairement la rémunération et le lieu de travail pour réduire l'incertitude des candidats.",
    workSchedule: "Horaire de travail",
    workSchedulePlaceholder: "Choisissez un type d'horaire",
    benefits: "Avantages sociaux",
    benefitsHelper: "Choisissez tout ce que ce poste offre.",
    benefitsAriaLabel: "Avantages sociaux",
    openings: "Postes à pourvoir",
    deadline: "Date limite de candidature",
    startDate: "Entrée en fonction prévue",
    clear: "Effacer",
    clearDeadline: "la date limite de candidature",
    clearStartDate: "la date d'entrée en fonction",
  },

  review: {
    heading: "Vérifiez votre offre",
    intro:
      "Vérifiez tous les détails avant de la soumettre. Voici comment les candidats verront votre offre.",
    titleFallback: "Titre du poste",
    preview: "Aperçu",
    categoryFallback: "Catégorie",
    notSpecified: "Non précisé",
    scheduleFallback: "Horaire",
    about: "À propos de ce poste",
    noDescription: "Aucune description fournie.",
    requirements: "Exigences",
    experienceLevel: "Niveau d'expérience :",
    skills: "Compétences requises :",
    physicalDemands: "Exigences physiques :",
    summary: "Sommaire",
    items: {
      title: "Titre",
      category: "Catégorie",
      type: "Type",
      salary: "Salaire",
      paymentType: "Type de rémunération",
      location: "Lieu",
      experience: "Expérience",
    },
    missing:
      "Veuillez remplir les champs obligatoires (titre, catégorie, lieu, salaire, description sommaire du poste et Ce que vous ferez) avant de soumettre.",
  },

  hiring: {
    heading: "Présélection et embauche",
    intro:
      "Facultatif. Posez quelques questions de présélection pour classer les candidatures, répondez d'avance aux questions courantes et montrez aux candidats à quoi s'attendre. La présélection n'élimine jamais personne automatiquement : elle vous aide seulement à trier.",
    questionsHeading: "Questions de présélection",
    questionsIntro:
      "Choisissez une réponse souhaitée et son importance pour classer les candidatures automatiquement.",
    addQuestion: "Ajouter une question de présélection",
    questionLabel: "Question {number}",
    questionPlaceholder:
      "p. ex. Détenez-vous un permis de conduire de classe 5 valide?",
    moveQuestionUp: "Monter la question",
    moveQuestionDown: "Descendre la question",
    removeQuestion: "Retirer la question",
    answerType: "Type de réponse",
    types: {
      yes_no: "Oui ou non",
      single_choice: "Choix multiple (une seule réponse)",
      multi_choice: "Choix multiple (plusieurs réponses)",
      short_text: "Réponse courte",
    },
    importance: "Importance",
    weights: {
      "1": "1 : Un atout",
      "2": "2 : Mineure",
      "3": "3 : Importante",
      "4": "4 : Majeure",
      "5": "5 : Essentielle",
    },
    options: "Choix de réponse",
    optionLabel: "Choix {number}",
    removeOption: "Retirer le choix",
    addOption: "Ajouter un choix",
    preferredOne: "Réponse souhaitée",
    preferredMany: "Réponses souhaitées",
    rankingNote: "(sert au classement, facultatif)",
    answers: { yes: "oui", no: "non" },
    singleChoiceNote:
      "Les candidats choisissent une seule réponse : chaque réponse mise en évidence donne tous les points. Mettez-en plusieurs en évidence si plus d'une réponse vous convient.",
    multiChoiceNote:
      "Les candidats choisissent toutes les réponses qui s'appliquent et obtiennent des points en proportion : choisir deux des trois réponses mises en évidence donne les deux tiers des points de la question.",
    shortTextNote:
      "Les réponses courtes vous sont montrées, mais ne sont pas notées.",
    required: "Obligatoire pour postuler",
    knockout: "Signaler clairement si la réponse ne convient pas",
    faqHeading: "Foire aux questions",
    faqIntro:
      "Répondez aux questions courantes pour éviter aux candidats de les poser.",
    faqQuestionPlaceholder:
      "Question, p. ex. Y a-t-il un stationnement disponible?",
    faqQuestionLabel: "Question {number} de la foire aux questions",
    faqAnswerPlaceholder: "Réponse",
    faqAnswerLabel: "Réponse {number} de la foire aux questions",
    removeFaq: "Retirer la question",
    addFaq: "Ajouter une question à la FAQ",
    processHeading: "Processus d'embauche",
    processIntro:
      "Montrez aux candidats les étapes entre la candidature et l'offre.",
    stagePlaceholder: "Étape {number}, p. ex. Entrevue téléphonique",
    stageLabel: "Étape d'embauche {number}",
    moveUp: "Monter",
    moveDown: "Descendre",
    removeStage: "Retirer l'étape",
    addStage: "Ajouter une étape",
  },
};

export default messages;
