/**
 * The public job page, in both languages.
 *
 * JobDescriptor renders the whole body of /jobs/[id]. It used to carry every
 * string typed straight into its JSX, so /fr/jobs/<id> was an English page
 * under a French header and footer. Neither of the checks the catalogues have
 * could see it: `tsc` checks keys and messageCatalogues.test.ts checks
 * values, and a sentence that never reaches a catalogue is neither.
 *
 * So this renders the component, in French, through the real provider and the
 * real catalogues, and looks at what a reader would see. The fixture is
 * written in French on purpose: the employer's own words are never
 * translated, and an English title in the fixture would make "no English on
 * the page" impossible to assert.
 *
 * The second half is the pay line. A volunteer role says it is unpaid where
 * the pay would be, in the header and in the summary, because a reader who
 * arrives from a shared link has no board badge to tell them.
 */
import {
  renderWithIntl,
  screen,
  waitFor,
  fireEvent,
  within,
  act,
} from "@/test-utils/renderWithIntl";
import { containsPhrase, readableCopy } from "@/test-utils/readableCopy";
import { SWRConfig } from "swr";
import en from "@/messages/en";
import fr from "@/messages/fr";
import JobDescriptor from "@/components/ui/JobDescriptor";
import {
  getUserProfile,
  getSavedJobs,
  saveJob,
  getMyCompanies,
  getMyApplications,
} from "@/lib/api";
import { hasApplicationDraft } from "@/lib/applicationDrafts";
import { createFormatter, createTranslator } from "next-intl";
import { localizedJobSalary } from "@/lib/job-display";
import type { Locale } from "@/i18n/routing";
import type { Language } from "@/lib/job-fields";
import type { Job } from "@/types/job";

const push = jest.fn();
const showToast = jest.fn();

jest.mock("@/lib/api", () => ({
  getUserProfile: jest.fn(),
  getSavedJobs: jest.fn(),
  saveJob: jest.fn(),
  unsaveJob: jest.fn(),
  getMyCompanies: jest.fn(),
  getCompanyById: jest.fn(),
  getCompanyJobs: jest.fn(),
  adminListCompanies: jest.fn(),
  getPublicCompanyJobs: jest.fn(),
  getMyApplications: jest.fn(),
}));
jest.mock("@/lib/api/companies", () => ({
  adminCompanyCounts: jest.fn(),
}));
jest.mock("@/lib/applicationDrafts", () => ({
  hasApplicationDraft: jest.fn(),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: jest.fn(), prefetch: jest.fn() }),
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

const mockGetUserProfile = getUserProfile as jest.Mock;
const mockGetSavedJobs = getSavedJobs as jest.Mock;
const mockSaveJob = saveJob as jest.Mock;
const mockGetMyCompanies = getMyCompanies as jest.Mock;
const mockGetMyApplications = getMyApplications as jest.Mock;
const mockHasApplicationDraft = hasApplicationDraft as jest.Mock;

/** A posting that states every field the page can show. */
const JOB: Job = {
  id: "prepose-entretien-91994a34",
  role: "Préposé à l'entretien",
  company_name: "Résidence Les Érables",
  company_logo: "",
  location: "",
  tags: [],
  summary: "Entretien des aires communes.",
  description: "Entretien des aires communes de la résidence.",
  responsibilities: ["Nettoyer les aires communes"],
  qualifications: ["Sens de l'organisation"],
  job_category: "cleaning-maintenance",
  job_type: "full-time",
  work_arrangement: "onsite",
  experience_level: "mid",
  skills: "Ponctualité",
  physical_demands: "light",
  work_schedule: "weekdays",
  min_qualification: "high-school",
  security_clearance: "none",
  requires_drivers_license: true,
  languages: ["french", "english"],
  certifications: ["SIMDUT"],
  benefits: ["dental", "pension"],
  openings: 2,
  // Noon UTC, which is how the server stores a calendar date.
  application_deadline: "2027-01-31T12:00:00.000Z",
  start_date: "2027-02-15T12:00:00.000Z",
  veteran_friendly: true,
  accommodations_offered: true,
  screening_questions: [
    { id: "q1", question: "Avez-vous un permis valide?", type: "yes_no" },
    { id: "q2", question: "Êtes-vous libre le matin?", type: "yes_no" },
  ],
  faqs: [{ question: "Le stationnement est-il fourni?", answer: "Oui." }],
  hiring_stages: ["Entrevue téléphonique"],
  compensation: { min: 22, max: 26, currency: "CAD", basis: "hourly" },
  // The API's createdAt, an instant. Mid-morning in Toronto.
  created_at: "2027-01-02T15:00:00.000Z",
};

/**
 * Renders the page and waits for it to settle.
 *
 * The session lookup resolves after the first paint, and the lookups that
 * depend on it (saved jobs, applications, a draft) after that. Waiting for
 * all of them means every assertion is made on the page a reader ends up
 * with, and no state update lands after a test has finished.
 */
async function renderJob(job: Job, locale: Locale) {
  const view = renderWithIntl(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <JobDescriptor {...job} />
    </SWRConfig>,
    { locale },
  );
  // The apply button is held as a pulsing placeholder until the session is
  // known, signed in or not.
  await waitFor(() =>
    expect(view.container.querySelector(".animate-pulse")).toBeNull(),
  );
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return view;
}

function signedOut() {
  mockGetUserProfile.mockRejectedValue(new Error("Unauthorized"));
}

function signedIn(id = "user-1") {
  mockGetUserProfile.mockResolvedValue({
    data: {
      user: {
        id,
        full_name: "Test Person",
        email: "person@example.com",
        role: "person",
      },
    },
  });
}

/** The summary card: the value printed under a row's label. */
function summaryValue(label: string): string | null {
  const row = screen.getByText(label).parentElement;
  return row?.querySelector("p:last-child")?.textContent ?? null;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSavedJobs.mockResolvedValue([]);
  mockGetMyCompanies.mockResolvedValue([]);
  mockGetMyApplications.mockResolvedValue([]);
  mockHasApplicationDraft.mockResolvedValue(false);
  signedOut();
});

describe("JobDescriptor in French", () => {
  it("prints every heading in French, and the employer's title as written", async () => {
    await renderJob(JOB, "fr");

    expect(
      screen.getAllByRole("heading").map((h) => h.textContent),
    ).toEqual([
      "Préposé à l'entretien",
      "À propos de ce poste",
      "Ce que vous ferez",
      "Ce que nous recherchons",
      "Avantages sociaux",
      "Processus d'embauche",
      "Foire aux questions",
      "Cet emploi est-il fait pour vous?",
      "Ouvert aux vétérans",
      "Ouvert au retour au travail",
      "Accessible et adapté",
      "Avantages offerts",
      "Sommaire du poste",
    ]);
  });

  it("leaves no English catalogue string anywhere on the page", async () => {
    const { container } = await renderJob(JOB, "fr");
    // The apply and save controls are in, so their words are checked too.
    expect(screen.getByText("Se connecter pour postuler")).toBeInTheDocument();

    const copy = readableCopy(container);
    // Every plain English string this page or its vocabularies could print.
    // Messages with a placeholder are covered by the assertions below, which
    // name their French form outright.
    const english = [
      ...Object.values(en.JobDetail),
      ...Object.values(en.JobFields).flatMap((section) =>
        Object.values(section),
      ),
      en.Jobs.volunteerBadge,
    ].filter((value) => !value.includes("{"));

    // "Mandarin", "Tagalog" and four industries are the same word in French
    // (see SHARED_BY_DESIGN in messageCatalogues.test.ts), so a French page
    // may print them. This fixture uses none of them.
    const frenchWords = new Set<string>([
      ...Object.values(fr.JobDetail),
      ...Object.values(fr.JobFields).flatMap((section) =>
        Object.values(section),
      ),
    ]);

    expect(english.length).toBeGreaterThan(100);
    expect(
      english.filter(
        (phrase) => !frenchWords.has(phrase) && containsPhrase(copy, phrase),
      ),
    ).toEqual([]);
  });

  it("names the breadcrumb, the chips and the attribution in French", async () => {
    await renderJob(JOB, "fr");

    const breadcrumb = screen.getByRole("navigation", {
      name: "Fil d'Ariane",
    });
    expect(
      within(breadcrumb).getByRole("link", { name: "Emplois" }),
    ).toBeInTheDocument();
    // The industry is the middle step, and the first chip.
    expect(
      within(breadcrumb).getByText("Nettoyage et entretien"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Temps plein").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sur place").length).toBeGreaterThan(0);
    expect(screen.getByText("Employeur de confiance")).toBeInTheDocument();
    expect(screen.getByText("Publiée le 2 janv. 2027")).toBeInTheDocument();
  });

  it("falls back to a general category and to Canada when neither is stated", async () => {
    await renderJob({ ...JOB, job_category: undefined, tags: [{ name: "  " }] }, "fr");

    const breadcrumb = screen.getByRole("navigation", {
      name: "Fil d'Ariane",
    });
    expect(within(breadcrumb).getByText("Général")).toBeInTheDocument();
    expect(summaryValue("Lieu")).toBe("Canada");
  });

  it("prints the requirements and the benefits from the French vocabularies", async () => {
    await renderJob(JOB, "fr");

    expect(
      screen.getByText("Expérience : Niveau intermédiaire"),
    ).toBeInTheDocument();
    expect(screen.getByText("Soins dentaires")).toBeInTheDocument();
    expect(
      screen.getByText(
        "REER ou régime de retraite avec cotisation de l'employeur",
      ),
    ).toBeInTheDocument();
  });

  it("tells a screen reader which fit cards the employer lit", async () => {
    // Veteran friendly, accommodations and benefits are set; returners is
    // not. The words are text and not an aria-label on the heart, because
    // the icon set hides its icons from assistive technology.
    await renderJob(JOB, "fr");

    const lit = screen.getAllByText("Répond à ce critère");
    expect(lit).toHaveLength(3);
    for (const note of lit) {
      expect(note.closest("[aria-hidden='true']")).toBeNull();
    }

    const returners = screen.getByRole("heading", {
      name: "Ouvert au retour au travail",
    }).parentElement;
    expect(returners).not.toBeNull();
    expect(
      within(returners as HTMLElement).queryByText("Répond à ce critère"),
    ).toBeNull();
  });

  it("tells a screen reader which fit cards the employer left unlit", async () => {
    // A sighted reader sees the returners card greyed out. Read aloud, it
    // was its title and its promise and nothing else, exactly like a lit
    // card, so the page claimed for the employer what the employer never
    // said. The unlit card now says so, in words and in both languages.
    const { unmount } = await renderJob(JOB, "fr");

    const unlit = screen.getAllByText("Non précisé pour cet emploi");
    expect(unlit).toHaveLength(1);
    expect(unlit[0]).toHaveClass("sr-only");
    expect(unlit[0].closest("[aria-hidden='true']")).toBeNull();
    const returners = screen.getByRole("heading", {
      name: "Ouvert au retour au travail",
    }).parentElement;
    expect(returners).toContainElement(unlit[0]);
    unmount();

    // Nothing set at all: all four cards say it, and none claims a match.
    await renderJob(
      {
        ...JOB,
        veteran_friendly: false,
        open_to_returners: false,
        accommodations_offered: false,
        physically_accessible: false,
        benefits: [],
      },
      "en",
    );
    expect(screen.getAllByText("Not stated for this job")).toHaveLength(4);
    expect(screen.queryByText("Meets this criterion")).toBeNull();
  });

  it("fills the summary card in French, values and dates included", async () => {
    await renderJob(JOB, "fr");

    expect(summaryValue("Titre du poste")).toBe("Préposé à l'entretien");
    expect(summaryValue("Entreprise")).toBe("Résidence Les Érables");
    expect(summaryValue("Type d'emploi")).toBe("Temps plein");
    expect(summaryValue("Mode de travail")).toBe("Sur place");
    expect(summaryValue("Horaire de travail")).toBe("En semaine");
    expect(summaryValue("Exigences physiques")).toBe(
      "Légères : surtout en position assise ou debout",
    );
    expect(summaryValue("Scolarité minimale")).toBe("Études secondaires");
    expect(summaryValue("Cote de sécurité")).toBe("Non requise");
    expect(summaryValue("Langues")).toBe("Français, Anglais");
    expect(summaryValue("Permis de conduire")).toBe("Requis");
    expect(summaryValue("Postes à pourvoir")).toBe("2");
    expect(summaryValue("Date limite de candidature")).toBe("31 janv. 2027");
    expect(summaryValue("Entrée en fonction prévue")).toBe("15 févr. 2027");
    // The figure is written out in French too: the dollar sign follows the
    // number after a no-break space, and the connecting words come from the
    // catalogue. It used to be the English line, "$22 to $26/hour", under a
    // French label.
    expect(summaryValue("Salaire")).toBe("22\u00a0$ à 26\u00a0$ l'heure");
  });

  it("agrees the screening note with the number of questions", async () => {
    const { unmount } = await renderJob(JOB, "fr");
    expect(
      screen.getByText(
        "Ce poste comporte 2 courtes questions de présélection auxquelles vous répondrez au moment de postuler.",
      ),
    ).toBeInTheDocument();
    unmount();

    await renderJob(
      { ...JOB, screening_questions: JOB.screening_questions?.slice(0, 1) },
      "fr",
    );
    expect(
      screen.getByText(
        "Ce poste comporte 1 courte question de présélection à laquelle vous répondrez au moment de postuler.",
      ),
    ).toBeInTheDocument();
  });

  it("attributes an aggregated listing to its board, and never calls it trusted", async () => {
    const { unmount } = await renderJob(
      { ...JOB, source: "scraped", source_name: "Guichet-Emplois" },
      "fr",
    );
    expect(screen.getByText("Source : Guichet-Emplois")).toBeInTheDocument();
    expect(screen.queryByText("Employeur de confiance")).toBeNull();
    unmount();

    // A board that sent no name still gets a French sentence, not the
    // English fallback the attribution helper used to supply.
    await renderJob({ ...JOB, source: "scraped", source_name: "  " }, "fr");
    expect(
      screen.getByText("Offre provenant d'un site d'emploi externe"),
    ).toBeInTheDocument();
  });

  it("de-slugs a code the vocabulary does not know, instead of dropping it", async () => {
    // What a row written before a vocabulary changed looks like on the wire.
    const legacy = "sign-language" as string as Language;
    await renderJob({ ...JOB, languages: ["french", legacy] }, "fr");

    expect(summaryValue("Langues")).toBe("Français, Sign language");
  });

  it("keeps a French reader on the French site, and the dashboard link unprefixed", async () => {
    await renderJob({ ...JOB, posted_as: "company", company_id: "company-1" }, "fr");

    expect(screen.getByRole("link", { name: "Emplois" })).toHaveAttribute(
      "href",
      "/fr/jobs",
    );
    // The dashboard has no French form, so its URL takes no locale.
    expect(
      screen.getByRole("link", { name: "Résidence Les Érables" }),
    ).toHaveAttribute("href", "/dashboard/companies/company-1/profile");

    const signIn = await screen.findByRole("link", {
      name: "Se connecter pour postuler",
    });
    expect(signIn).toHaveAttribute(
      "href",
      `/fr/signin?redirect=${encodeURIComponent(`/jobs/${JOB.id}/apply`)}`,
    );
  });

  it("sends a signed-out reader who saves to the French sign-in page", async () => {
    await renderJob(JOB, "fr");

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l'offre" }));

    expect(push).toHaveBeenCalledWith(
      `/fr/signin?redirect=${encodeURIComponent(`/jobs/${JOB.id}`)}`,
    );
  });
});

describe("JobDescriptor in French, signed in", () => {
  beforeEach(() => signedIn());

  it("offers to apply, in French, on the French apply page", async () => {
    await renderJob(JOB, "fr");

    const apply = await screen.findByRole("link", {
      name: "Postuler à cet emploi",
    });
    expect(apply).toHaveAttribute("href", `/fr/jobs/${JOB.id}/apply`);
  });

  it("offers to resume a draft", async () => {
    mockHasApplicationDraft.mockResolvedValue(true);
    await renderJob(JOB, "fr");

    expect(
      await screen.findByRole("link", { name: "Reprendre le brouillon" }),
    ).toBeInTheDocument();
  });

  it("says so when the reader has already applied", async () => {
    mockGetMyApplications.mockResolvedValue([{ job_id: JOB.id }]);
    await renderJob(JOB, "fr");

    expect(
      await screen.findByRole("button", { name: "Candidature déjà envoyée" }),
    ).toBeDisabled();
  });

  it("tells the poster the listing is theirs, and hides Save", async () => {
    signedIn("poster-1");
    await renderJob({ ...JOB, poster_id: "poster-1" }, "fr");

    expect(
      await screen.findByRole("button", {
        name: "Vous avez publié cette offre",
      }),
    ).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Enregistrer l'offre" })).toBeNull();
  });

  it("explains an application that finishes on the employer's site", async () => {
    await renderJob({ ...JOB, applicationLink: "https://example.com/postuler" }, "fr");

    expect(
      await screen.findByRole("link", { name: "Postuler maintenant" }),
    ).toHaveAttribute("href", "https://example.com/postuler");
    expect(
      screen.getByText(
        "Vous terminerez votre candidature sur le site Web de l'employeur.",
      ),
    ).toBeInTheDocument();
  });

  it("reports a failed save with a French title and the server's own message", async () => {
    mockSaveJob.mockRejectedValue(new Error("Job already saved"));
    await renderJob(JOB, "fr");
    await screen.findByRole("link", { name: "Postuler à cet emploi" });

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l'offre" }));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Impossible d'enregistrer cette offre",
        description: "Job already saved",
      }),
    );
  });

  it("falls back to its own French sentence when the failure carries no message", async () => {
    mockSaveJob.mockRejectedValue("network down");
    await renderJob(JOB, "fr");
    await screen.findByRole("link", { name: "Postuler à cet emploi" });

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l'offre" }));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Impossible d'enregistrer cette offre",
        description: "Veuillez réessayer dans un moment.",
      }),
    );
  });
});

describe("JobDescriptor posting date", () => {
  /*
   * The chip under the title read "Posted recently" on every listing, a
   * year-old one included: the page had no date to print, because the mapper
   * dropped the one the API sends. It prints that date now, as a date, and
   * nothing at all when there is none.
   */
  // Ending in a year, which tells the chip from the attribution line of an
  // aggregated listing ("Listed via Job Bank").
  const dateChip = () =>
    screen.queryByText(/^(Posted|Listed|Publiée le|Affichée le) .*\d{4}$/);

  it("prints the day an employer's posting was created, in English", async () => {
    await renderJob(JOB, "en");

    expect(dateChip()).toHaveTextContent(/^Posted Jan 2, 2027$/);
  });

  it("prints it in French, with the French month", async () => {
    await renderJob(JOB, "fr");

    expect(dateChip()).toHaveTextContent(/^Publiée le 2 janv\. 2027$/);
  });

  it.each([
    ["en", /^Listed Jan 2, 2027$/],
    ["fr", /^Affichée le 2 janv\. 2027$/],
  ] as const)(
    "says an aggregated listing was listed that day, not posted, in %s",
    async (locale, line) => {
      // For a scraped listing the date is when it was first picked up here,
      // which can be well after its own board published it.
      await renderJob(
        { ...JOB, source: "scraped", source_name: "Job Bank" },
        locale,
      );

      expect(dateChip()).toHaveTextContent(line);
    },
  );

  it("reads the day in the site's time zone, not in UTC", async () => {
    // Three in the morning UTC on the 2nd is still the evening of the 1st
    // in Toronto, which is the zone every date on the site is written in.
    await renderJob({ ...JOB, created_at: "2027-01-02T03:00:00.000Z" }, "en");

    expect(dateChip()).toHaveTextContent(/^Posted Jan 1, 2027$/);
  });

  it.each([
    ["no date", undefined],
    ["a date that cannot be read", "not a date"],
  ])("prints no date chip for a listing with %s", async (_what, created_at) => {
    const { container } = await renderJob({ ...JOB, created_at }, "en");

    expect(dateChip()).toBeNull();
    // And not the old constant in its place.
    expect(readableCopy(container)).not.toMatch(/recently/i);
    // The other chips are still there.
    expect(screen.getAllByText("Full-time").length).toBeGreaterThan(0);
  });

  it("never prints an age, which would be stale on a cached page", async () => {
    const { container } = await renderJob(JOB, "en");

    expect(readableCopy(container)).not.toMatch(/\bago\b|recently|today/i);
  });
});

describe("JobDescriptor icons beside a label", () => {
  /*
   * A flex row that is short of width takes it from every child allowed to
   * give, and an icon is a child like any other. The French labels are long
   * enough to wrap ("REER ou régime de retraite avec cotisation de
   * l'employeur" in a benefit pill, "Se connecter pour postuler" at the
   * largest text size), and a wrapping label squeezed the icon beside it.
   * jsdom has no layout, so the icon is asserted as the thing that stops it:
   * it may not shrink.
   */

  /** Whether the element shows words of its own, a hidden label aside. */
  const showsWords = (node: ChildNode): boolean =>
    node instanceof Element
      ? !node.classList.contains("sr-only") &&
        node.tagName.toLowerCase() !== "svg" &&
        (node.textContent ?? "").trim() !== ""
      : (node.textContent ?? "").trim() !== "";

  /** Every icon drawn in a flex row next to words. */
  function iconsBesideWords(container: HTMLElement): Element[] {
    return [...container.querySelectorAll("svg")].filter((icon) => {
      const row = icon.parentElement;
      if (!row) return false;
      const isFlexRow =
        row.classList.contains("flex") || row.classList.contains("inline-flex");
      return isFlexRow && [...row.childNodes].some(showsWords);
    });
  }

  it.each([
    ["signed out", signedOut],
    ["signed in", signedIn],
  ])("lets none of them shrink, %s", async (_who, session) => {
    session();
    const { container } = await renderJob(JOB, "fr");

    const icons = iconsBesideWords(container);

    // The chips, the benefit pills, the attribution, the summary rows and
    // the two buttons: the search finds them, it is not passing on nothing.
    expect(icons.length).toBeGreaterThan(10);
    for (const icon of icons) expect(icon).toHaveClass("shrink-0");
  });

  it("names the ones a French label was seen to squeeze", async () => {
    signedOut();
    await renderJob(JOB, "fr");

    const iconIn = (element: HTMLElement | null) =>
      element?.querySelector(":scope > svg");

    // The longest benefit in the vocabulary.
    expect(
      iconIn(
        screen.getByText(
          "REER ou régime de retraite avec cotisation de l'employeur",
        ),
      ),
    ).toHaveClass("shrink-0");
    // The apply button's arrow and the save button's bookmark.
    expect(
      iconIn(screen.getByRole("link", { name: "Se connecter pour postuler" })),
    ).toHaveClass("shrink-0");
    expect(
      iconIn(screen.getByRole("button", { name: fr.JobDetail.saveJob })),
    ).toHaveClass("shrink-0");
    // A chip under the title: the job type, where it is drawn with an icon.
    const chipIcon = screen
      .getAllByText("Temps plein")
      .map((label) => iconIn(label.parentElement))
      .find(Boolean);
    expect(chipIcon).toHaveClass("shrink-0");
  });
});

describe("JobDescriptor in English", () => {
  it("still reads as it did before the copy moved to the catalogue", async () => {
    await renderJob(JOB, "en");

    expect(
      screen.getAllByRole("heading").map((h) => h.textContent),
    ).toEqual([
      "Préposé à l'entretien",
      "About This Role",
      "What You'll Do",
      "What We're Looking For",
      "Benefits & Perks",
      "Hiring Process",
      "Frequently Asked Questions",
      "Is This Job Right for You?",
      "Veteran-Friendly",
      "Open to Returners",
      "Accessible & Accommodating",
      "Benefits Package",
      "Job Summary",
    ]);
    expect(screen.getByText("Mid level experience")).toBeInTheDocument();
    expect(screen.getByText("Trusted employer")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This role has 2 quick screening questions you'll answer when you apply.",
      ),
    ).toBeInTheDocument();
    expect(summaryValue("Languages")).toBe("French, English");
    expect(summaryValue("Driver's Licence")).toBe("Required");
    expect(summaryValue("Application Deadline")).toBe("Jan 31, 2027");
    expect(screen.getByRole("link", { name: "Jobs" })).toHaveAttribute(
      "href",
      "/en/jobs",
    );
    expect(
      await screen.findByRole("link", { name: "Sign in to apply" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Job" })).toBeInTheDocument();
  });
});

describe("JobDescriptor pay line", () => {
  const VOLUNTEER: Job = {
    ...JOB,
    role: "Bénévole à l'accueil",
    compensation: { currency: "CAD", basis: "volunteer" },
  };

  it("states that a volunteer role is unpaid, in the header and in the summary", async () => {
    await renderJob(VOLUNTEER, "en");

    // Once in the header's meta row, once in the summary card.
    expect(screen.getAllByText("Volunteer, unpaid")).toHaveLength(2);
    expect(summaryValue("Pay")).toBe("Volunteer, unpaid");
    // "Pay Range" over an unpaid role would promise a range.
    expect(screen.queryByText("Pay Range")).toBeNull();
  });

  it("says the same in French", async () => {
    await renderJob(VOLUNTEER, "fr");

    expect(screen.getAllByText("Bénévolat, non rémunéré")).toHaveLength(2);
    expect(summaryValue("Rémunération")).toBe("Bénévolat, non rémunéré");
    expect(screen.queryByText("Salaire")).toBeNull();
  });

  it("never prints a figure beside the unpaid statement", async () => {
    // The server refuses this combination now. A row that carried both must
    // still read as unpaid and nothing else.
    const { container } = await renderJob(
      {
        ...VOLUNTEER,
        compensation: {
          currency: "CAD",
          basis: "volunteer",
          min: 40000,
          max: 50000,
          text: "$40,000 a year",
        },
      },
      "en",
    );

    expect(screen.getAllByText("Volunteer, unpaid")).toHaveLength(2);
    expect(container.textContent).not.toContain("$");
  });

  it("prints a paid role's figure under Pay Range, with no unpaid statement", async () => {
    await renderJob(JOB, "en");

    // The figure's wording belongs to lib/job-display and is tested there.
    // What this page owes it is a place: the header and the summary row.
    const figure = localizedJobSalary(
      createTranslator({ locale: "en", messages: en, namespace: "Jobs" }),
      createFormatter({ locale: "en" }).number,
      JOB,
    );
    expect(figure).toContain("$22");
    expect(summaryValue("Pay Range")).toBe(figure);
    expect(screen.getAllByText(figure as string)).toHaveLength(2);
    expect(screen.queryByText("Volunteer, unpaid")).toBeNull();
  });

  it("shows no pay row at all when the listing states nothing about pay", async () => {
    await renderJob({ ...JOB, compensation: undefined }, "en");

    expect(screen.queryByText("Pay Range")).toBeNull();
    expect(screen.queryByText("Pay")).toBeNull();
    expect(screen.queryByText("Volunteer, unpaid")).toBeNull();
  });
});
