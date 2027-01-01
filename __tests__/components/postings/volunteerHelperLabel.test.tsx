/**
 * The line under Payment Type quotes the label, and does not retype it.
 *
 * For a volunteer role the builder says "The posting will read Volunteer,
 * unpaid." The words after "read" are VOLUNTEER_UNPAID_LABEL in
 * lib/job-display.ts, the one English spelling of how an unpaid role states
 * its pay, which the Review step and the dashboard cards print through
 * formatJobPay. Typed out a second time in the helper line, it would go on
 * promising the old wording the day the label is reworded.
 *
 * So the label is swapped for another here, and the line has to follow it.
 */
import { render, screen } from "@testing-library/react";
import { StepSalaryLocation } from "@/components/pages/dashboard/postings/steps";
import { INITIAL_FORM_DATA } from "@/components/pages/dashboard/postings/jobForm";

jest.mock("@/lib/job-display", () => ({
  ...jest.requireActual<typeof import("@/lib/job-display")>(
    "@/lib/job-display",
  ),
  VOLUNTEER_UNPAID_LABEL: "Unpaid role",
}));

const noop = () => {};

it("says what the posting will read in the label's own words", () => {
  render(
    <StepSalaryLocation
      formData={{ ...INITIAL_FORM_DATA, payment_type: "volunteer" }}
      errors={{}}
      onChange={noop}
      onToggle={noop}
    />,
  );

  expect(screen.getByText(/this role is unpaid/i)).toHaveTextContent(
    "This role is unpaid, so the salary boxes are switched off. The posting will read Unpaid role.",
  );
});
