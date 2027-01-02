/**
 * A warm greeting for the dashboard heading.
 *
 * Rotates so the same person sees a different one across visits, and leans on
 * greetings common where they are (Canada, the US, the UK, or Nigeria). With
 * no country set it stays with the plain "Greetings, {name}" rather than
 * guessing a locale.
 */

import type { Messages } from "@/messages/en";

type GreetingKey = keyof Messages["App"]["search"]["greeting"];

/** A `t` scoped to `App.search.greeting`. */
export type GreetingTranslator = (key: GreetingKey) => string;

type Region = "CA" | "US" | "UK" | "NG";
type Band = "morning" | "afternoon" | "evening";

function firstNameOf(fullName: string | undefined): string {
  return (fullName ?? "").trim().split(/\s+/)[0] ?? "";
}

function regionOf(country: string | undefined): Region | null {
  const c = (country ?? "").trim().toLowerCase();
  if (!c) return null;
  if (c === "ca" || c.includes("canada")) return "CA";
  if (
    c === "us" ||
    c === "usa" ||
    c.includes("united states") ||
    c.includes("america")
  ) {
    return "US";
  }
  if (
    c === "uk" ||
    c === "gb" ||
    c.includes("united kingdom") ||
    c.includes("britain") ||
    c.includes("england") ||
    c.includes("scotland") ||
    c.includes("wales")
  ) {
    return "UK";
  }
  if (c === "ng" || c.includes("nigeria")) return "NG";
  return null;
}

export function timeBand(now: Date): Band {
  const h = now.getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

// Base greetings per region and time band; the first name is appended when set.
const GREETINGS: Record<Region, Record<Band, GreetingKey[]>> = {
  CA: {
    morning: ["goodMorning", "morning", "bonjour"],
    afternoon: ["goodAfternoon", "bonjour"],
    evening: ["goodEvening", "bonsoir"],
  },
  US: {
    morning: ["goodMorning", "morning", "riseAndShine"],
    afternoon: ["goodAfternoon", "howdy"],
    evening: ["goodEvening", "evening"],
  },
  UK: {
    morning: ["goodMorning", "morning"],
    afternoon: ["goodAfternoon", "afternoon"],
    evening: ["goodEvening", "evening"],
  },
  NG: {
    morning: ["goodMorning", "wellDone", "morningO"],
    afternoon: ["goodAfternoon", "wellDone"],
    evening: ["goodEvening", "wellDone", "goodEveningO"],
  },
};

/** The candidate greetings for a person, before one is chosen. */
export function greetingOptions(
  t: GreetingTranslator,
  fullName: string | undefined,
  country: string | undefined,
  now: Date,
): string[] {
  const name = firstNameOf(fullName);
  const region = regionOf(country);
  const keys: GreetingKey[] = region
    ? GREETINGS[region][timeBand(now)]
    : ["greetings"];

  return keys.map((key) => (name ? `${t(key)}, ${name}` : t(key)));
}

/** One greeting, chosen at random from the candidates for this visit. */
export function pickGreeting(
  t: GreetingTranslator,
  fullName: string | undefined,
  country: string | undefined,
  now: Date = new Date(),
  rand: () => number = Math.random,
): string {
  const options = greetingOptions(t, fullName, country, now);
  return options[Math.floor(rand() * options.length)] ?? options[0];
}
