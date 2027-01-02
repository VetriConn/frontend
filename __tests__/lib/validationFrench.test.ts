import { createTranslator } from "next-intl";
import {
  localizedValidationMessage,
  signInSchema,
  step2Schema,
} from "@/lib/validation";
import fr from "@/messages/fr";

const t = createTranslator({ locale: "fr", messages: fr, namespace: "Auth" });

describe("sign-in and sign-up validation in French", () => {
  it("has French for every sentence the schemas can give", () => {
    const results = [
      signInSchema.safeParse({ email: "x", password: "" }),
      ...["", "a", "aaaaaaaa", "AAAAAAAA", "aaaaAAAA"].map((password) =>
        step2Schema.safeParse({
          full_name: password.slice(0, 1),
          email: "x",
          password,
          confirmPassword: "other",
        }),
      ),
    ];
    const sentences = new Set(
      results.flatMap((r) => r.error?.issues.map((i) => i.message) ?? []),
    );
    expect(sentences.size).toBeGreaterThanOrEqual(8);
    for (const sentence of sentences) {
      expect(localizedValidationMessage(t, sentence)).not.toBe(sentence);
    }
  });
});
