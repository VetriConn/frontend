/**
 * Turning two-step verification off sends the password and a code.
 *
 * POST /auth/2fa/disable refuses a request without both with 400. The dialog
 * used to ask for the password only, so nobody who had turned two-step
 * verification on could turn it off again from the page.
 */
import React from "react";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import DisableTwoFactorDialog from "@/components/security/DisableTwoFactorDialog";

const disableTwoFactor = jest.fn((password: string, code: string) => {
  void password;
  void code;
  return Promise.resolve();
});

jest.mock("@/lib/api/two-factor", () => ({
  disableTwoFactor: (password: string, code: string) =>
    disableTwoFactor(password, code),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

function open() {
  const onDisabled = jest.fn();
  renderWithIntl(
    <DisableTwoFactorDialog open onClose={jest.fn()} onDisabled={onDisabled} />,
  );
  return {
    onDisabled,
    password: screen.getByLabelText("Confirm your password"),
    code: screen.getByLabelText("Code from your authenticator app"),
    confirm: screen.getByRole("button", { name: "Turn off two-step" }),
  };
}

describe("DisableTwoFactorDialog", () => {
  beforeEach(() => disableTwoFactor.mockClear());

  it("does not submit on the password alone", () => {
    const { password, confirm } = open();
    fireEvent.change(password, { target: { value: "Right-Password-1!" } });
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    expect(disableTwoFactor).not.toHaveBeenCalled();
  });

  it("keeps the code to six digits", () => {
    const { code } = open();
    fireEvent.change(code, { target: { value: "12a 34-5678" } });
    expect(code).toHaveValue("123456");
  });

  it("sends the password and the code together", async () => {
    const { password, code, confirm, onDisabled } = open();
    fireEvent.change(password, { target: { value: "Right-Password-1!" } });
    fireEvent.change(code, { target: { value: "123456" } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(disableTwoFactor).toHaveBeenCalledWith("Right-Password-1!", "123456"),
    );
    await waitFor(() => expect(onDisabled).toHaveBeenCalled());
  });

  it("shows the server's reason when the code is wrong", async () => {
    disableTwoFactor.mockRejectedValueOnce(new Error("Invalid verification code"));
    const { password, code, confirm } = open();
    fireEvent.change(password, { target: { value: "Right-Password-1!" } });
    fireEvent.change(code, { target: { value: "000000" } });
    fireEvent.click(confirm);
    expect(await screen.findByText("Invalid verification code")).toBeInTheDocument();
  });
});
