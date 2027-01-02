/**
 * The line under Payment Type quotes the badge, and does not retype it.
 *
 * For a volunteer role the builder says "The posting will read Volunteer,
 * unpaid." The words after "read" are Jobs.volunteerBadge, which the Review
 * step and the board print for an unpaid role. Typed out a second time in the
 * helper line, it would go on promising the old wording the day the badge is
 * reworded.
 *
 * So the badge is swapped for another here, and the line has to follow it.
 */
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { StepSalaryLocation } from "@/components/pages/dashboard/postings/steps";
import { INITIAL_FORM_DATA } from "@/components/pages/dashboard/postings/jobForm";
import en from "@/messages/en";

const noop = () => {};

it("says what the posting will read in the badge's own words", () => {
  render(
    <NextIntlClientProvider
      locale="en"
      timeZone="America/Toronto"
      messages={{
        ...en,
        Jobs: { ...en.Jobs, volunteerBadge: "Unpaid role" },
      }}
    >
      <StepSalaryLocation
        formData={{ ...INITIAL_FORM_DATA, payment_type: "volunteer" }}
        errors={{}}
        onChange={noop}
        onToggle={noop}
      />
    </NextIntlClientProvider>,
  );

  expect(screen.getByText(/this role is unpaid/i)).toHaveTextContent(
    "This role is unpaid, so the salary boxes are switched off. The posting will read Unpaid role.",
  );
});
