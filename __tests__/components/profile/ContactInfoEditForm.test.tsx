/**
 * Tests for ContactInfoEditForm.
 *
 * This form moved from a hand-rolled phone regex to libphonenumber-backed
 * validation, which is stricter — the cases that changed are pinned below.
 * It also exposes `validate()` / `getData()` by attaching them to its own
 * DOM node, an unusual contract worth locking down.
 */

import {
  act,
  renderWithIntl as render,
  screen,
} from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import {
  ContactInfoEditForm,
  type ContactInfoFormData,
} from "@/components/pages/profile/ContactInfoEditForm";

const baseData: ContactInfoFormData = {
  phone_number: "+16135550178",
  state_province: "ON",
    city: "Ottawa",
  country: "Canada",
};

/** Reach the imperative handles the component hangs off its container. */
const formHandle = () => {
  const el = document.getElementById("contact-info-form") as
    | (HTMLElement & { validate?: () => boolean; getData?: () => unknown })
    | null;
  return el;
};

const runValidate = () => {
  let result = false;
  act(() => {
    result = formHandle()?.validate?.() ?? false;
  });
  return result;
};

describe("ContactInfoEditForm", () => {
  describe("rendering", () => {
    it("should render phone, city and country fields", async () => {
      render(<ContactInfoEditForm initialData={baseData} />);

      // The phone control arrives via the shared lazy chunk (PhoneField.lazy),
      // so it appears a tick after first render.
      expect(await screen.findByRole("textbox", { name: /Phone Number/ })).toBeInTheDocument();
      expect(screen.getByLabelText(/City/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Country/)).toBeInTheDocument();
    });

    it("should not render an email field, which is immutable", () => {
      render(<ContactInfoEditForm initialData={baseData} />);

      expect(screen.queryByLabelText(/Email/i)).not.toBeInTheDocument();
    });

    it("should use the custom country picker rather than a native select", () => {
      const { container } = render(
        <ContactInfoEditForm initialData={baseData} />,
      );

      expect(
        screen.getByRole("button", { name: "Phone Number country" }),
      ).toBeInTheDocument();
      expect(container.querySelector("select")).toBeNull();
    });

    it("should seed the phone field from initialData", () => {
      render(<ContactInfoEditForm initialData={baseData} />);

      const phone = screen.getByRole("textbox", { name: /Phone Number/ }) as HTMLInputElement;
      expect(phone.value.replace(/\D/g, "")).toContain("6135550178");
    });
  });

  describe("validate()", () => {
    it("should pass for fully valid data", () => {
      render(<ContactInfoEditForm initialData={baseData} />);

      expect(runValidate()).toBe(true);
    });

    it("should fail and surface an error when the phone is empty", () => {
      render(
        <ContactInfoEditForm
          initialData={{ ...baseData, phone_number: "" }}
        />,
      );

      expect(runValidate()).toBe(false);
      expect(screen.getByText("Phone number is required")).toBeInTheDocument();
    });

    it("should reject a ten-digit string that the old regex accepted", () => {
      // The previous check passed anything with 10+ digits.
      render(
        <ContactInfoEditForm
          initialData={{ ...baseData, phone_number: "0000000000" }}
        />,
      );

      expect(runValidate()).toBe(false);
      expect(
        screen.getByText("Please enter a valid phone number"),
      ).toBeInTheDocument();
    });

    it("should reject a number with too few digits", () => {
      render(
        <ContactInfoEditForm
          initialData={{ ...baseData, phone_number: "+1613555" }}
        />,
      );

      expect(runValidate()).toBe(false);
    });

    it("should accept a valid non-Canadian number", () => {
      render(
        <ContactInfoEditForm
          initialData={{ ...baseData, phone_number: "+2349021680875" }}
        />,
      );

      expect(runValidate()).toBe(true);
    });

    it("should fail and surface an error when the city is empty", () => {
      render(<ContactInfoEditForm initialData={{ ...baseData, state_province: "ON",
    city: "" }} />);

      expect(runValidate()).toBe(false);
      expect(screen.getByText("City is required")).toBeInTheDocument();
    });

    it("should fail and surface an error when the country is empty", () => {
      render(
        <ContactInfoEditForm initialData={{ ...baseData, country: "" }} />,
      );

      expect(runValidate()).toBe(false);
      expect(screen.getByText("Country is required")).toBeInTheDocument();
    });

    it("should report every invalid field at once", () => {
      // A region-bearing country (Canada), so phone, province and city are all
      // required and surface together.
      render(
        <ContactInfoEditForm
          initialData={{
            ...baseData,
            phone_number: "",
            state_province: "",
            city: "",
          }}
        />,
      );

      expect(runValidate()).toBe(false);
      expect(screen.getByText("Phone number is required")).toBeInTheDocument();
      expect(screen.getByText("Province is required")).toBeInTheDocument();
      expect(screen.getByText("City is required")).toBeInTheDocument();
    });

    it("makes city and province optional when the country has no region list", () => {
      // Nigeria has a free-text (optional) province/state, so city is optional
      // too — a country shouldn't demand a city it can't structure a region for.
      render(
        <ContactInfoEditForm
          initialData={{
            ...baseData,
            country: "Nigeria",
            state_province: "",
            city: "",
          }}
        />,
      );

      expect(runValidate()).toBe(true);
    });
  });

  describe("getData()", () => {
    it("should return the current form data", () => {
      render(<ContactInfoEditForm initialData={baseData} />);

      expect(formHandle()?.getData?.()).toEqual(baseData);
    });

    it("should reflect edits made after mount", async () => {
      const user = userEvent.setup();
      render(<ContactInfoEditForm initialData={baseData} />);

      await user.clear(screen.getByLabelText(/City/));
      await user.type(screen.getByLabelText(/City/), "Toronto");

      expect(formHandle()?.getData?.()).toMatchObject({ state_province: "ON",
    city: "Toronto" });
    });
  });

  describe("onDataChange", () => {
    it("should notify the parent when a field changes", async () => {
      const user = userEvent.setup();
      const onDataChange = jest.fn();
      render(
        <ContactInfoEditForm
          initialData={baseData}
          onDataChange={onDataChange}
        />,
      );

      await user.type(screen.getByLabelText(/City/), "!");

      expect(onDataChange).toHaveBeenCalled();
      expect(onDataChange.mock.calls.at(-1)?.[0]).toMatchObject({
        state_province: "ON",
    city: "Ottawa!",
      });
    });

    it("should validate a field live as the user edits it", async () => {
      const user = userEvent.setup();
      render(<ContactInfoEditForm initialData={baseData} />);

      await user.clear(screen.getByLabelText(/City/));

      expect(screen.getByText("City is required")).toBeInTheDocument();
    });
  });
});

/**
 * When the phone error is allowed to appear.
 *
 * A phone number is invalid for almost the whole time it takes to type one,
 * so checking on every keystroke painted the field red from the first digit.
 * Prefill made it worse: a stored bare calling code like "+234" meant the
 * form opened already accusing the reader of a mistake in a field they had
 * not touched. The red was right and the timing was wrong.
 */
describe("phone errors wait for the reader to finish", () => {
  const partial: ContactInfoFormData = { ...baseData, phone_number: "+234" };

  it("says nothing about a prefilled incomplete number on open", async () => {
    render(<ContactInfoEditForm initialData={partial} />);
    await screen.findByRole("textbox", { name: /Phone Number/ });
    expect(screen.queryByText(/valid phone number/i)).not.toBeInTheDocument();
  });

  it("stays quiet while the number is being typed", async () => {
    const user = userEvent.setup();
    render(<ContactInfoEditForm initialData={{ ...baseData, phone_number: "" }} />);
    const input = await screen.findByRole("textbox", { name: /Phone Number/ });

    await user.type(input, "+1613555");
    expect(screen.queryByText(/valid phone number/i)).not.toBeInTheDocument();
  });

  it("speaks up once focus leaves", async () => {
    const user = userEvent.setup();
    render(<ContactInfoEditForm initialData={partial} />);
    const input = await screen.findByRole("textbox", { name: /Phone Number/ });

    await user.click(input);
    await user.tab();
    expect(await screen.findByText(/valid phone number/i)).toBeInTheDocument();
  });

  it("clears as soon as the number is fixed, without another blur", async () => {
    const user = userEvent.setup();
    render(<ContactInfoEditForm initialData={partial} />);
    const input = await screen.findByRole("textbox", { name: /Phone Number/ });

    await user.click(input);
    await user.tab();
    expect(await screen.findByText(/valid phone number/i)).toBeInTheDocument();

    // Back in the field, finish the number. The error must go immediately:
    // making somebody leave the field again to learn they fixed it is the
    // same fault in the other direction.
    await user.clear(input);
    await user.type(input, "+16135550178");
    expect(screen.queryByText(/valid phone number/i)).not.toBeInTheDocument();
  });

  it("still blocks a save and explains why, even if never focused", async () => {
    render(<ContactInfoEditForm initialData={partial} />);
    await screen.findByRole("textbox", { name: /Phone Number/ });

    expect(runValidate()).toBe(false);
    expect(await screen.findByText(/valid phone number/i)).toBeInTheDocument();
  });
});
