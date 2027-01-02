/**
 * The profile page in French: its headings and buttons come from the
 * catalogue, stored values are shown under their French names, and none of
 * the English it used to hold is left.
 */
import userEvent from "@testing-library/user-event";
import {
  renderWithIntl,
  screen,
  within,
} from "@/test-utils/renderWithIntl";
import ProfilePage from "@/app/(unlocalized)/dashboard/profile/page";
import { ImageUploadDialog } from "@/components/ui/ImageUploadDialog";
import { calculateProfileCompletion } from "@/lib/profile-utils";
import type { UserProfile } from "@/types/api";

const mockProfile = {
  full_name: "Marie Tremblay",
  email: "marie@example.test",
  industry: "Engineering",
  years_of_experience: "3-5 years",
  city: "Ottawa",
  state_province: "ON",
  country: "Canada",
  skills: ["Project Management"],
  work_experience: [
    {
      position: "Analyste",
      company: "Acme",
      start_date: "2020-09-01",
      end_date: "",
    },
  ],
  education: [
    { institution: "UQAM", degree: "DEC", start_year: "2015", end_year: "" },
  ],
} as unknown as UserProfile;

jest.mock("@/hooks/useUserProfile", () => {
  const mutateProfile = jest.fn();
  return {
    useUserProfile: () => ({
      userProfile: mockProfile,
      profileCompletion: calculateProfileCompletion(mockProfile),
      isLoading: false,
      isError: false,
      mutateProfile,
    }),
  };
});
jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/components/ui/QuickActionsCard", () => ({
  QuickActionsCard: () => null,
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/lib/api", () => ({
  getUserAttachments: jest.fn().mockResolvedValue([]),
}));

const ENGLISH = [
  "My Profile",
  "Professional Information",
  "Contact Information",
  "Work Experience",
  "Education",
  "Skills",
  "Profile Completion",
  "Edit profile",
  "Preview",
  "Add experience",
  "Add education",
  "No documents added yet",
  "Project Management",
  "Engineering",
];

describe("profile page in French", () => {
  it("draws French headings, buttons and values", () => {
    renderWithIntl(<ProfilePage />, { locale: "fr" });

    for (const heading of [
      "Mon profil",
      "Renseignements professionnels",
      "Coordonnées",
      "Compétences",
      "Expérience de travail",
      "Formation",
      "Progression du profil",
    ]) {
      expect(
        screen.getByRole("heading", { name: heading }),
      ).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Modifier le profil" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ajouter une formation" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Gestion de projet")).toBeInTheDocument();
    expect(screen.getByText("Génie")).toBeInTheDocument();
    expect(screen.getByText(/sept\. 2020 à ce jour/)).toBeInTheDocument();
    for (const english of ENGLISH) {
      expect(screen.queryByText(english)).not.toBeInTheDocument();
    }
  });

  it("opens the preview in French", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ProfilePage />, { locale: "fr" });

    await user.click(
      screen.getByRole("button", {
        name: "Voir le profil comme un employeur",
      }),
    );

    const dialog = within(screen.getByRole("dialog"));
    expect(
      dialog.getByRole("heading", { name: "Aperçu du profil" }),
    ).toBeInTheDocument();
    expect(dialog.getByText(/d'expérience/)).toBeInTheDocument();
    expect(dialog.queryByText("Profile Preview")).not.toBeInTheDocument();
  });

  it("offers a photo in French, including a rejected file", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = renderWithIntl(
      <ImageUploadDialog
        isOpen
        onClose={jest.fn()}
        title="Photo de profil"
        headline="Titre"
        description="Texte"
        output={{ width: 100, height: 100 }}
        mask="circle"
        maxBytes={1024 * 1024}
        allowCamera
        onSubmit={jest.fn()}
      />,
      { locale: "fr" },
    );

    expect(
      screen.getByRole("button", { name: "Utiliser la caméra" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Téléverser une photo" }),
    ).toBeInTheDocument();

    const input = container.querySelector<HTMLInputElement>(
      'input[type="file"]',
    );
    await user.upload(
      input as HTMLInputElement,
      new File(["x"], "a.gif", { type: "image/gif" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ce type de fichier n'est pas pris en charge.",
    );
  });
});
