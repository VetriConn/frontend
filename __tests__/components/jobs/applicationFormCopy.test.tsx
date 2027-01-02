/**
 * The application form, in both languages.
 *
 * components/pages/jobs/JobApplicationForm.tsx draws the whole body of
 * /jobs/[id]/apply, with its review pane (ApplicationReview) and its
 * screening questions (ScreeningQuestionField). It carried every string
 * typed into its JSX, so /fr/jobs/<id>/apply was an English form under a
 * French header. Neither catalogue check could see that: `tsc` checks keys
 * and messageCatalogues.test.ts checks values, and a sentence that never
 * reaches a catalogue is neither.
 *
 * So this renders the form in French, through the real provider and the real
 * catalogues, walks it through every state it has (editing, each way of
 * attaching a resume, both dropdowns and the calendar open, the review, the
 * success screen) and looks at what a reader would see and hear. The fixture
 * is written in French on purpose: the employer's words and the applicant's
 * are never translated, and an English title in the fixture would make "no
 * English on the page" impossible to assert.
 *
 * What is NOT checked here is the inside of the phone field. It is a shared
 * component, drawn on the dashboard too, and it is replaced below by a
 * stand-in that prints what the form hands it: the label, the help line, the
 * word that follows a required label and the name of the country picker.
 * What the real control does with the last two is in
 * __tests__/components/ui/PhoneField.test.tsx. The words it still writes
 * itself (the picker's search box, its empty line, the country names) are
 * English on every page.
 */
import {
  renderWithIntl,
  screen,
  waitFor,
  within,
  act,
} from "@/test-utils/renderWithIntl";
import { containsPhrase, readableCopy } from "@/test-utils/readableCopy";
import userEvent from "@testing-library/user-event";
import en from "@/messages/en";
import fr from "@/messages/fr";
import JobApplicationForm from "@/components/pages/jobs/JobApplicationForm";
import { submitJobApplication } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { getDraft, type ApplicationDraftResponse } from "@/lib/api/job-search";
import type { PrefillProfile } from "@/lib/application-prefill";
import type { Locale } from "@/i18n/routing";
import type { Job } from "@/types/job";

const showToast = jest.fn();

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

jest.mock("@/components/ui/PhoneField.lazy", () => ({
  PhoneField: ({
    label,
    value,
    helperText,
    requiredLabel,
    countryLabel,
  }: {
    label: string;
    value: string;
    helperText: string;
    requiredLabel: string;
    countryLabel: string;
  }) => (
    <div>
      <label>
        {`${label} ${requiredLabel}`}
        <input readOnly value={value} />
      </label>
      <button type="button" aria-label={countryLabel} />
      <p>{helperText}</p>
    </div>
  ),
}));

jest.mock("@/lib/api", () => ({ submitJobApplication: jest.fn() }));

jest.mock("@/lib/api/job-search", () => ({
  getDraft: jest.fn(),
  getDrafts: jest.fn(),
  upsertDraft: jest.fn(),
  deleteDraft: jest.fn(),
}));

const mockedSubmit = submitJobApplication as jest.MockedFunction<
  typeof submitJobApplication
>;
const mockedGetDraft = getDraft as jest.MockedFunction<typeof getDraft>;

/** A posting with a required question, and no skills of its own. */
const JOB: Job = {
  id: "prepose-entretien-91994a34",
  role: "Préposé à l'entretien",
  company_name: "Résidence Les Érables",
  company_logo: "",
  location: "Sherbrooke, QC",
  tags: [],
  summary: "Entretien des aires communes.",
  responsibilities: [],
  qualifications: [],
  job_type: "full-time",
  screening_questions: [
    {
      id: "q1",
      question: "Avez-vous un permis valide?",
      type: "yes_no",
      required: true,
    },
    {
      id: "q2",
      question: "Pourquoi ce poste vous intéresse-t-il?",
      type: "short_text",
    },
  ],
};

const PROFILE: PrefillProfile = {
  full_name: "Odile Tremblay",
  email: "odile@exemple.ca",
  phone_number: "+18195550123",
  years_of_experience: "3-5 years",
  job_title: "Préposée à l'entretien",
  documents: [
    {
      _id: "doc-1",
      name: "CV Odile.pdf",
      url: "https://res.cloudinary.com/x/cv-odile.pdf",
      // Mid-morning in Toronto, the zone the provider carries here.
      upload_date: "2027-01-02T15:00:00.000Z",
    },
  ],
};

/** What "Save and Finish Later" stored, as the API hands it back. */
const DRAFT: ApplicationDraftResponse = {
  _id: "draft-1",
  user_id: "user-1",
  job_id: JOB.id,
  job_title: JOB.role,
  company_name: JOB.company_name,
  location: "",
  relevant_experience: "",
  // A fallback skill is stored under its English name in both languages.
  selected_skills: ["Data Entry"],
  earliest_start_date: "2027-03-05",
  preferred_schedule: "weekends",
  work_location_preference: "remote",
  additional_info: "",
  cover_letter: "x".repeat(1234),
  createdAt: "2027-01-02T15:00:00.000Z",
  updatedAt: "2027-01-02T15:00:00.000Z",
};

/**
 * Renders the form and waits for it to settle.
 *
 * The saved draft is asked for on mount and applied when the answer lands,
 * so waiting for it means every assertion is made on the form a reader ends
 * up with, and no state update lands after a test has finished.
 */
async function renderForm(
  locale: Locale,
  {
    job = JOB,
    profile = PROFILE,
    draft = null,
  }: {
    job?: Job;
    profile?: PrefillProfile;
    draft?: ApplicationDraftResponse | null;
  } = {},
) {
  mockedGetDraft.mockResolvedValue(draft);
  const view = renderWithIntl(
    <JobApplicationForm job={job} userProfile={profile} />,
    { locale },
  );
  await waitFor(() => expect(mockedGetDraft).toHaveBeenCalled());
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return view;
}

/** The hidden file input the dropzone and its two buttons all open. */
function fileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("The form drew no file input");
  return input;
}

const fileOf = (bytes: number, name = "cv-odile.pdf") =>
  new File([new Uint8Array(bytes)], name, { type: "application/pdf" });

/** A figure as printed, with whatever space the language groups it by. */
const printed = (element: HTMLElement) =>
  (element.textContent ?? "").replace(/\s/g, " ");

/** The cover letter's counter, which is the only thing that ends "/500". */
const letterCounter = () =>
  screen.getByText((_, element) =>
    Boolean(
      element?.tagName === "SPAN" && /\/500$/.test(element.textContent ?? ""),
    ),
  );

/** The application as it was sent. */
function sentApplication(): FormData {
  expect(mockedSubmit).toHaveBeenCalledTimes(1);
  return mockedSubmit.mock.calls[0][1];
}

type CatalogueNode = string | { readonly [key: string]: CatalogueNode };

/** Every string a namespace holds, the nested vocabularies included. */
function stringsOf(node: CatalogueNode): string[] {
  return typeof node === "string"
    ? [node]
    : Object.values(node).flatMap(stringsOf);
}

beforeEach(() => {
  jest.clearAllMocks();
  window.scrollTo = jest.fn();
});

describe("the application form in French", () => {
  it("prints every heading in French, and the employer's title as written", async () => {
    await renderForm("fr");

    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Envoyez votre candidature",
      "Renseignements personnels",
      "Expérience de travail et compétences",
      "Disponibilité et préférences",
      "Téléversez votre curriculum vitae",
      "Questions de présélection",
      "Renseignements supplémentaires",
      "Préposé à l'entretien",
    ]);
    expect(
      screen.getByText(
        "Prenez le temps de remplir chaque section. Nous avons déjà inscrit certains renseignements de votre profil pour vous faire gagner du temps.",
      ),
    ).toBeInTheDocument();
  });

  it("names every field in French, with its placeholder and its help", async () => {
    await renderForm("fr");

    // A required field says so in French to a screen reader: the accessible
    // name is the label and the word that stands in for the asterisk.
    const fullName = screen.getByRole("textbox", {
      name: "Nom complet (obligatoire)",
    });
    expect(fullName).toHaveValue("Odile Tremblay");
    expect(fullName).toHaveAttribute("placeholder", "Votre nom complet");
    expect(
      screen.getByRole("textbox", { name: "Adresse courriel (obligatoire)" }),
    ).toHaveAttribute("placeholder", "votrenom@exemple.com");
    // The phone field is a shared control with two words of its own, the
    // one after a required label and the name of its country picker. The
    // form hands it both, or they are read out in English.
    expect(
      screen.getByRole("textbox", {
        name: "Numéro de téléphone (obligatoire)",
      }),
    ).toHaveValue("+18195550123");
    expect(
      screen.getByRole("button", { name: "Pays du numéro de téléphone" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Site Web personnel" }),
    ).toHaveAttribute("placeholder", "exemple.com");
    expect(
      screen.getByRole("textbox", { name: "Adresse du portfolio" }),
    ).toHaveAttribute("placeholder", "dribbble.com/votrenom");
    expect(
      screen.getByRole("textbox", {
        name: "Décrivez votre expérience pertinente (obligatoire)",
      }),
    ).toHaveAttribute(
      "placeholder",
      "Décrivez votre expérience en lien avec ce poste...",
    );
    expect(
      screen.getByRole("textbox", { name: "Lettre de présentation" }),
    ).toHaveAttribute("placeholder", "Pourquoi ce poste, et pourquoi vous…");
    expect(
      screen.getByRole("textbox", {
        name: "Ajouter une compétence qui ne figure pas dans la liste",
      }),
    ).toHaveAttribute("placeholder", "Autre compétence");
    // Both dropdowns read their first row until a choice is made.
    expect(
      screen.getByRole("combobox", { name: "Horaire souhaité" }),
    ).toHaveTextContent("Sélectionnez votre préférence...");
    expect(
      screen.getByRole("combobox", { name: "Mode de travail souhaité" }),
    ).toHaveTextContent("Sélectionnez votre préférence...");
    expect(
      screen.getByText("Date d'entrée en fonction au plus tôt"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sélectionnez une date..." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Souhaitez-vous nous faire part d'autre chose?"),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Écrivez votre réponse ici..."),
    ).toBeInTheDocument();

    // The two fields that arrived filled in, and a line of help under each.
    expect(screen.getAllByText("Depuis votre profil")).toHaveLength(2);
    for (const help of [
      "Veuillez vérifier que vos coordonnées sont exactes.",
      "Tel qu'il figure sur votre pièce d'identité, pour que l'employeur puisse le faire correspondre à vos références.",
      "C'est là que l'employeur vous répondra. Vérifiez-la bien.",
      "Nous l'utilisons seulement pour vous joindre au sujet de cette candidature.",
      "Transmise uniquement à cet employeur.",
      "Ce que vous avez fait, et où. La lettre ci-dessous sert à dire pourquoi ce poste vous intéresse.",
      "Facultative, et c'est ce que la plupart des employeurs lisent en premier. Un court paragraphe suffit.",
      "Choisissez les compétences qui s'appliquent à vous.",
      "À partir de quand pourriez-vous commencer à travailler?",
      "ou cliquez pour parcourir vos fichiers",
      "Quelques courtes questions de l'employeur.",
      "Par exemple des contraintes de disponibilité, des besoins d'adaptation ou des qualifications supplémentaires.",
    ]) {
      expect(screen.getByText(help)).toBeInTheDocument();
    }
  });

  it("names every button in French", async () => {
    const user = userEvent.setup();
    await renderForm("fr");

    expect(
      screen.getByRole("button", { name: "Enregistrer et terminer plus tard" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeDisabled();
    // Held back until the required question is answered.
    const review = screen.getByRole("button", { name: "Vérifier et envoyer" });
    expect(review).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(review);

    expect(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Retour à la modification" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("button", { name: /^Modifier la section / })
        .map((button) => button.getAttribute("aria-label") ?? button.textContent),
    ).toEqual([
      "Modifier la section Renseignements personnels",
      "Modifier la section Expérience et compétences",
      "Modifier la section Disponibilité",
      "Modifier la section Curriculum vitae",
      "Modifier la section Questions de présélection",
      "Modifier la section Renseignements supplémentaires",
    ]);
  });

  it("opens the experience box on a French sentence", async () => {
    await renderForm("fr");

    expect(
      screen.getByRole("textbox", {
        name: "Décrivez votre expérience pertinente (obligatoire)",
      }),
    ).toHaveValue(
      "J'ai de 3 à 5 ans d'expérience comme Préposée à l'entretien. ",
    );
  });

  it("names the job type on the summary card from the job vocabulary", async () => {
    await renderForm("fr");

    expect(screen.getByText("Temps plein")).toBeInTheDocument();
    expect(screen.getByText("Vous postulez à ce poste.")).toBeInTheDocument();
    expect(screen.getByText("Sherbrooke, QC")).toBeInTheDocument();
  });

  it("counts the sections in French, singular and plural", async () => {
    const user = userEvent.setup();
    // Contact details arrive from the profile; nothing else is done yet.
    await renderForm("fr");
    expect(
      screen.getByText("Progression de la candidature"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 section sur 5 terminée")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "oui" }));
    expect(screen.getByText("2 sections sur 5 terminées")).toBeInTheDocument();
  });

  it("treats zero as singular, as French does", async () => {
    await renderForm("fr", {
      profile: { ...PROFILE, full_name: "", phone_number: "" },
    });

    expect(screen.getByText("0 section sur 5 terminée")).toBeInTheDocument();
  });

  it("offers the fallback skills in French and sends them in English", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    await renderForm("fr");

    // Twelve chips, each under its French name, in the curated order.
    for (const name of Object.values(fr.JobApplyForm.fallbackSkills)) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: "Saisie de données" }));
    await user.click(
      screen.getByRole("button", { name: "Service à la clientèle" }),
    );
    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );

    // The review reads as the chips did.
    const skills = screen.getByText("Compétences").closest("div");
    expect(skills).not.toBeNull();
    expect(
      within(skills as HTMLElement).getByText(
        "Saisie de données, Service à la clientèle",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );
    await screen.findByText("Candidature envoyée");

    // The employer reads applications on an English dashboard, so the skill
    // picked in French is the same skill there. The yes is the stored code.
    const sent = sentApplication();
    expect(JSON.parse(String(sent.get("selectedSkills")))).toEqual([
      "Data Entry",
      "Customer Service",
    ]);
    expect(JSON.parse(String(sent.get("screeningAnswers")))).toEqual([
      { question_id: "q1", answer: ["yes"] },
    ]);
  });

  it("ticks the chip when its French name is typed, instead of adding a twin", async () => {
    const user = userEvent.setup();
    await renderForm("fr");

    await user.type(
      screen.getByRole("textbox", {
        name: "Ajouter une compétence qui ne figure pas dans la liste",
      }),
      "saisie de données",
    );
    await user.click(screen.getByRole("button", { name: "Ajouter" }));

    const chips = screen.getAllByRole("button", { name: /Saisie de données/ });
    expect(chips).toHaveLength(1);
    expect(chips[0]).toHaveTextContent("✓");
  });

  it("leaves the employer's own skills as written", async () => {
    await renderForm("fr", {
      job: { ...JOB, skills: "Ponctualité, Data Entry" },
    });

    // "Data Entry" here is the employer's word and not the fallback's, so it
    // is not ours to translate.
    expect(
      screen.getByRole("button", { name: "Ponctualité" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Data Entry" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Saisie de données" }),
    ).toBeNull();
    expect(
      screen.getByText(
        "Voici les compétences indiquées par l'employeur : choisissez celles que vous possédez.",
      ),
    ).toBeInTheDocument();
  });

  it("reads a restored draft back in French: the date, the choices, the count", async () => {
    const user = userEvent.setup();
    await renderForm("fr", { draft: DRAFT });

    // The stored day, "2027-03-05", as French writes it.
    const dateButton = await screen.findByRole("button", {
      name: "5 mars 2027",
    });
    expect(
      screen.getByRole("combobox", { name: "Horaire souhaité" }),
    ).toHaveTextContent("Disponible la fin de semaine");
    expect(
      screen.getByRole("combobox", { name: "Mode de travail souhaité" }),
    ).toHaveTextContent("Télétravail");
    // 1234 characters, grouped with a space and not a comma.
    expect(printed(letterCounter())).toBe("1 234/500");
    // Stored as "Data Entry", drawn as the French chip, already ticked.
    expect(
      screen.getByRole("button", { name: /Saisie de données/ }),
    ).toHaveTextContent("✓");

    // The calendar is the reader's too: its month and its buttons.
    await user.click(dateButton);
    expect(screen.getByRole("grid", { name: "mars 2027" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Aller au mois suivant" }),
    ).toBeInTheDocument();
    await user.click(dateButton);

    await user.click(screen.getByRole("radio", { name: "non" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );

    const row = (label: string) => {
      const found = screen.getByText(label).closest("div");
      expect(found).not.toBeNull();
      return found as HTMLElement;
    };
    expect(row("Entrée en fonction au plus tôt")).toHaveTextContent(
      "5 mars 2027",
    );
    expect(row("Horaire souhaité")).toHaveTextContent(
      "Disponible la fin de semaine",
    );
    expect(row("Mode de travail")).toHaveTextContent("Télétravail");
    expect(row("Avez-vous un permis valide?")).toHaveTextContent("non");
    expect(row("Pourquoi ce poste vous intéresse-t-il?")).toHaveTextContent(
      "Aucune réponse",
    );
    // Nothing is attached: the draft did not choose the stored resume.
    expect(row("Fichier joint")).toHaveTextContent("Aucune réponse");
  });

  it("names both dropdowns' rows in French and stores the code", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    await renderForm("fr");

    await user.click(screen.getByRole("combobox", { name: "Horaire souhaité" }));
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual([
      "Sélectionnez votre préférence...",
      ...Object.values(fr.JobApplyForm.schedule),
    ]);
    await user.click(
      screen.getByRole("option", { name: "Travail par quarts" }),
    );

    await user.click(
      screen.getByRole("combobox", { name: "Mode de travail souhaité" }),
    );
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual([
      "Sélectionnez votre préférence...",
      ...Object.values(fr.JobApplyForm.workLocation),
    ]);
    await user.click(screen.getByRole("option", { name: "Hybride" }));

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );
    await screen.findByText("Candidature envoyée");

    const sent = sentApplication();
    expect(sent.get("preferredSchedule")).toBe("shift-work");
    expect(sent.get("workLocationPreference")).toBe("hybrid");
  });

  it("offers the stored resume with its date, and the upload with its limit", async () => {
    const user = userEvent.setup();
    await renderForm("fr");

    const stored = screen.getByRole("group", {
      name: "Utiliser un curriculum vitae de votre profil",
    });
    expect(
      within(stored).getByText("Ajouté le 2 janv. 2027"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Glissez et déposez votre curriculum vitae ici"),
    ).toBeInTheDocument();
    expect(screen.getByText("Maximum 5 Mo")).toBeInTheDocument();

    await user.click(within(stored).getByRole("radio"));
    expect(
      screen.getByRole("button", { name: "Téléverser plutôt un autre fichier" }),
    ).toBeInTheDocument();
  });

  it.each([
    [512, "512 o"],
    [2048, "2,0 ko"],
    [1572864, "1,5 Mo"],
  ])(
    "prints an attached file of %i bytes as %s",
    async (bytes, expected) => {
      const user = userEvent.setup();
      const { container } = await renderForm("fr");

      await user.upload(fileInput(container), fileOf(bytes));

      expect(screen.getByText("cv-odile.pdf")).toBeInTheDocument();
      // French counts in octets and writes the decimal with a comma.
      expect(printed(screen.getByText(/ (o|ko|Mo)$/))).toBe(expected);
      expect(
        screen.getByRole("button", { name: "Retirer le fichier" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Choisir un autre fichier" }),
      ).toBeInTheDocument();
    },
  );

  it("refuses a wrong or oversized file in French", async () => {
    // The accept attribute would filter the image out before the form saw
    // it, which is not what a dragged file does.
    const user = userEvent.setup({ applyAccept: false });
    const alerted = jest.spyOn(window, "alert").mockImplementation(() => {});
    const { container } = await renderForm("fr");

    await user.upload(fileInput(container), fileOf(512, "photo.png"));
    expect(alerted).toHaveBeenLastCalledWith(
      "Veuillez téléverser un document PDF ou Word (.pdf, .doc, .docx)",
    );

    await user.upload(fileInput(container), fileOf(5 * 1024 * 1024 + 1));
    expect(alerted).toHaveBeenLastCalledWith(
      "Le fichier doit faire moins de 5 Mo",
    );
    expect(screen.queryByText("cv-odile.pdf")).toBeNull();
    alerted.mockRestore();
  });

  it("says in French that the contact details are missing", async () => {
    const user = userEvent.setup();
    await renderForm("fr", { profile: { ...PROFILE, phone_number: "" } });

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );

    expect(showToast).toHaveBeenCalledWith({
      type: "error",
      title: "Ajoutez vos coordonnées",
      description:
        "Votre nom, votre courriel et votre numéro de téléphone sont nécessaires pour que l'employeur puisse vous joindre.",
    });
    expect(mockedSubmit).not.toHaveBeenCalled();
  });

  it("shows a refused application's sentence as the API sent it, under a French title", async () => {
    // The API answers in English in both languages, by decision. The form
    // neither translates nor rewords what it is told.
    const user = userEvent.setup();
    mockedSubmit.mockRejectedValue(
      new ApiError(409, "You have already applied to this job"),
    );
    await renderForm("fr");

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Votre candidature n'a pas été envoyée",
        description: "You have already applied to this job",
      }),
    );
  });

  /*
   * A request that got no answer, as lib/api/client.ts throws it: a plain
   * Error carrying the client's own English line. The form prints any
   * Error's message, so that line is what a French applicant reads under the
   * French title.
   *
   * A known gap and an open decision: whether a translated page prints its
   * own sentence for a failure that is not the API's answer, as the draft
   * toast already does. This case states what happens today.
   * JobApplyForm.toastSubmitFailedBody is what the form falls back to for a
   * failure that is not an Error at all, which the client never throws.
   */
  it("prints the client's own English line when the request never arrives", async () => {
    const user = userEvent.setup();
    const offline =
      "Network error: Unable to connect to the server. Please try again.";
    mockedSubmit.mockRejectedValue(new Error(offline));
    await renderForm("fr");

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Votre candidature n'a pas été envoyée",
        description: offline,
      }),
    );
  });

  it("confirms the application in French", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    await renderForm("fr");

    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Candidature envoyée" }),
    ).toBeInTheDocument();
    // One sentence over three lines, the title as the employer wrote it.
    expect(
      screen.getByText("Votre candidature pour le poste"),
    ).toBeInTheDocument();
    expect(screen.getByText("Préposé à l'entretien")).toBeInTheDocument();
    expect(screen.getByText("chez Résidence Les Érables")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Nous l'avons transmise à l'employeur. Il l'examinera et communiquera avec vous si votre profil correspond. Cela prend habituellement de 3 à 5 jours ouvrables.",
      ),
    ).toBeInTheDocument();
    // The dashboard has no French form, so its two links are not prefixed.
    expect(
      screen.getByRole("link", { name: "Voir d'autres emplois" }),
    ).toHaveAttribute("href", "/dashboard/find-jobs");
    expect(
      screen.getByRole("link", { name: "Voir mes candidatures" }),
    ).toHaveAttribute("href", "/dashboard/applied-jobs");
    const tip = screen.getByText("Conseil :");
    expect(tip.tagName).toBe("STRONG");
    expect(tip.parentElement).toHaveTextContent(
      "Conseil : vérifiez votre boîte de réception pour y trouver une confirmation. Pensez aussi à regarder dans votre dossier de courrier indésirable.",
    );
  });

  it("leaves no English sentence of the form's own anywhere, in any state", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    const { container } = await renderForm("fr", { draft: DRAFT });

    // Read the whole document each time: the dropdowns and the calendar are
    // drawn outside the form's own element.
    const seen: string[] = [];
    const look = () => seen.push(readableCopy(document.body));

    look();
    // Each way of attaching a resume draws different words.
    const stored = screen.getByRole("group", {
      name: "Utiliser un curriculum vitae de votre profil",
    });
    await user.click(within(stored).getByRole("radio"));
    look();
    await user.click(
      screen.getByRole("button", { name: "Téléverser plutôt un autre fichier" }),
    );
    await user.upload(fileInput(container), fileOf(1572864));
    look();
    // Both dropdowns and the calendar, open.
    await user.click(screen.getByRole("combobox", { name: "Horaire souhaité" }));
    look();
    await user.click(screen.getByRole("option", { name: "Temps plein" }));
    await user.click(
      screen.getByRole("combobox", { name: "Mode de travail souhaité" }),
    );
    look();
    await user.click(screen.getByRole("option", { name: "Sur place" }));
    await user.click(screen.getByRole("button", { name: "5 mars 2027" }));
    look();
    await user.click(screen.getByRole("button", { name: "5 mars 2027" }));
    // The review, then the success screen.
    await user.click(screen.getByRole("radio", { name: "oui" }));
    await user.click(
      screen.getByRole("button", { name: "Vérifier et envoyer" }),
    );
    look();
    await user.click(
      screen.getByRole("button", { name: "Envoyer la candidature" }),
    );
    await screen.findByText("Candidature envoyée");
    look();

    const copy = seen.join("\n");
    // The states were really reached, so the check below is not passing on
    // a form that never drew them.
    for (const reached of [
      "Téléverser plutôt un autre fichier",
      "Choisir un autre fichier",
      "Travail par quarts",
      "Aucune préférence",
      "Aller au mois suivant",
      "Retour à la modification",
      "Voir mes candidatures",
    ]) {
      expect(copy).toContain(reached);
    }

    // Every plain English string the form's namespace holds. A message with
    // a placeholder or a tag is covered by the tests above, which name its
    // French form outright.
    const english = stringsOf(en.JobApplyForm).filter(
      (value) => !value.includes("{") && !value.includes("<"),
    );
    // "Microsoft Office" and "Leadership" are the same in French (see
    // SHARED_BY_DESIGN in messageCatalogues.test.ts), so a French form may
    // print them.
    const frenchWords = new Set(stringsOf(fr.JobApplyForm));

    expect(english.length).toBeGreaterThan(110);
    expect(
      english.filter(
        (phrase) => !frenchWords.has(phrase) && containsPhrase(copy, phrase),
      ),
    ).toEqual([]);
  });
});

describe("the application form in English", () => {
  it("still reads as it did before the copy moved to the catalogue", async () => {
    const user = userEvent.setup();
    const { container } = await renderForm("en", { draft: DRAFT });

    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Submit Your Application",
      "Personal Information",
      "Work Experience & Skills",
      "Availability & Preferences",
      "Upload Your Resume",
      "Screening Questions",
      "Additional Information",
      "Préposé à l'entretien",
    ]);
    expect(
      screen.getByRole("textbox", { name: "Full Name (required)" }),
    ).toHaveAttribute("placeholder", "Your full name");
    expect(
      screen.getByRole("textbox", { name: "Email Address (required)" }),
    ).toHaveAttribute("placeholder", "your@email.com");
    expect(
      screen.getByRole("textbox", { name: "Phone Number (required)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Phone number country" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", {
        name: "Describe Your Relevant Experience (required)",
      }),
    ).toHaveValue(
      "I have 3 to 5 years of experience as a Préposée à l'entretien. ",
    );
    expect(screen.getAllByText("From your profile")).toHaveLength(2);
    expect(
      screen.getByText("You're applying for this role."),
    ).toBeInTheDocument();
    expect(screen.getByText("Full-time")).toBeInTheDocument();
    // Contact details from the profile, then experience and availability
    // from the draft. No resume yet, and the required question is open.
    expect(screen.getByText("3 of 5 sections completed")).toBeInTheDocument();
    expect(screen.getByText("Added Jan 2, 2027")).toBeInTheDocument();
    expect(screen.getByText("Max 5MB")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Mar 5, 2027" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Preferred Schedule" }),
    ).toHaveTextContent("Weekends Available");
    expect(printed(letterCounter())).toBe("1,234/500");
    expect(
      screen.getByRole("button", { name: "Save and Finish Later" }),
    ).toBeInTheDocument();

    await user.upload(fileInput(container), fileOf(1572864));
    expect(screen.getByText("1.5 MB")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove file" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "yes" }));
    await user.click(screen.getByRole("button", { name: "Review & Submit" }));
    expect(
      screen.getByRole("button", { name: "Edit Personal information" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Submit Application" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Back to editing" }),
    ).toBeInTheDocument();
  });

  it("offers the fallback skills under the names it sends", async () => {
    // FALLBACK_SKILLS in the form and JobApplyForm.fallbackSkills in the
    // catalogue are two lists of the same twelve. Ticking every chip by its
    // catalogue name and reading what is sent fails if either list gains,
    // loses or respells one without the other.
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    await renderForm("en");

    const names = Object.values(en.JobApplyForm.fallbackSkills);
    expect(names).toHaveLength(12);
    for (const name of names) {
      await user.click(screen.getByRole("button", { name }));
    }
    await user.click(screen.getByRole("radio", { name: "yes" }));
    await user.click(screen.getByRole("button", { name: "Review & Submit" }));
    await user.click(
      screen.getByRole("button", { name: "Submit Application" }),
    );
    await screen.findByText("Application Submitted Successfully");

    expect(
      JSON.parse(String(sentApplication().get("selectedSkills"))),
    ).toEqual(names);
  });
});
