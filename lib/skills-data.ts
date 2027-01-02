/**
 * Skills Data — Curated from O*NET taxonomy
 * Organized by category for autocomplete suggestions.
 * Source: https://services.onetcenter.org/
 *
 * This is a static fallback. When backend adds GET /api/v1/skills/suggestions,
 * the autocomplete should prefer the API response over this list.
 */

const SKILLS_BY_CATEGORY = [
  {
    category: "Leadership & Management",
    skills: [
      "Team Leadership",
      "Project Management",
      "Strategic Planning",
      "Decision Making",
      "Conflict Resolution",
      "Performance Management",
      "Change Management",
      "Mentoring & Coaching",
      "Resource Management",
      "Risk Management",
      "Budget Management",
      "Stakeholder Management",
      "Operations Management",
      "Program Management",
      "Personnel Management",
    ],
  },
  {
    category: "Communication",
    skills: [
      "Written Communication",
      "Verbal Communication",
      "Public Speaking",
      "Technical Writing",
      "Report Writing",
      "Briefing & Presentations",
      "Active Listening",
      "Negotiation",
      "Cross-Cultural Communication",
      "Client Relations",
    ],
  },
  {
    category: "Technical & IT",
    skills: [
      "Microsoft Office",
      "Data Analysis",
      "Cybersecurity",
      "Network Administration",
      "Cloud Computing",
      "Database Management",
      "Systems Administration",
      "Software Development",
      "IT Support",
      "Technical Troubleshooting",
      "Information Security",
      "SCADA Systems",
      "GIS / Mapping",
      "CAD / CAM",
      "ERP Systems",
    ],
  },
  {
    category: "Logistics & Supply Chain",
    skills: [
      "Supply Chain Management",
      "Inventory Management",
      "Warehousing",
      "Fleet Management",
      "Procurement",
      "Distribution",
      "Quality Assurance",
      "Lean / Six Sigma",
      "Shipping & Receiving",
      "Vendor Management",
      "Asset Management",
      "Route Planning",
    ],
  },
  {
    category: "Healthcare & Medical",
    skills: [
      "Patient Care",
      "Emergency Medical Services",
      "Medical Terminology",
      "Health Records Management",
      "First Aid / CPR",
      "Triage",
      "Pharmacy Technician",
      "Radiology",
      "Physical Therapy",
      "Mental Health Counseling",
      "HIPAA Compliance",
      "Case Management",
    ],
  },
  {
    category: "Security & Law Enforcement",
    skills: [
      "Physical Security",
      "Security Operations",
      "Surveillance",
      "Access Control",
      "Emergency Response",
      "Investigations",
      "Force Protection",
      "Threat Assessment",
      "Crisis Management",
      "Protective Services",
      "Compliance Monitoring",
      "Intelligence Analysis",
    ],
  },
  {
    category: "Engineering & Maintenance",
    skills: [
      "Mechanical Engineering",
      "Electrical Engineering",
      "Civil Engineering",
      "Equipment Maintenance",
      "Preventive Maintenance",
      "Blueprint Reading",
      "Welding",
      "HVAC",
      "Plumbing",
      "Carpentry",
      "Heavy Equipment Operation",
      "Safety Compliance",
      "Environmental Compliance",
    ],
  },
  {
    category: "Administration & Office",
    skills: [
      "Office Management",
      "Scheduling & Coordination",
      "Records Management",
      "Data Entry",
      "Customer Service",
      "Accounts Payable / Receivable",
      "Travel Coordination",
      "Filing & Documentation",
      "Calendar Management",
      "Reception & Front Desk",
    ],
  },
  {
    category: "Training & Education",
    skills: [
      "Curriculum Development",
      "Classroom Instruction",
      "Training Program Design",
      "E-Learning",
      "Competency Assessment",
      "Onboarding",
      "Professional Development",
      "Adult Education",
      "Learning Management Systems",
    ],
  },
  {
    category: "Interpersonal & Soft Skills",
    skills: [
      "Problem Solving",
      "Critical Thinking",
      "Adaptability",
      "Time Management",
      "Attention to Detail",
      "Teamwork",
      "Work Ethic",
      "Stress Management",
      "Multitasking",
      "Organization",
      "Cultural Awareness",
      "Emotional Intelligence",
    ],
  },
] as const;

/** A listed skill: the English name, which is what is stored and matched. */
export type SkillName = (typeof SKILLS_BY_CATEGORY)[number]["skills"][number];

/**
 * Flat list of all skills for simple autocomplete.
 * Deduplicated and sorted alphabetically.
 */
export const ALL_SKILLS: SkillName[] = Array.from(
  new Set<SkillName>(
    SKILLS_BY_CATEGORY.flatMap((cat): readonly SkillName[] => cat.skills),
  ),
).sort((a, b) => a.localeCompare(b));

const storedName = (skill: string) => skill;

/**
 * What to store for something typed: a listed skill typed under its shown
 * name is saved under its English one. Anything else is kept as typed.
 */
export function storedSkillFor(
  typed: string,
  labelOf: (skill: string) => string,
): string {
  const q = typed.toLowerCase();
  const listed = ALL_SKILLS.find(
    (s) => s !== labelOf(s) && labelOf(s).toLowerCase() === q,
  );
  return listed ?? typed;
}

/**
 * Search skills by query, matching the stored name or the shown one.
 * Matches that start with the query are ranked higher.
 */
export function searchSkills(
  query: string,
  exclude: string[] = [],
  limit = 10,
  labelOf: (skill: string) => string = storedName,
): string[] {
  if (!query.trim()) return [];

  const q = query.toLowerCase().trim();
  const excludeSet = new Set(exclude.map((s) => s.toLowerCase()));
  const namesOf = (skill: string) => [
    skill.toLowerCase(),
    labelOf(skill).toLowerCase(),
  ];

  const results: string[] = ALL_SKILLS.filter(
    (skill) =>
      namesOf(skill).some((name) => name.includes(q)) &&
      !excludeSet.has(skill.toLowerCase()),
  );

  // Sort: starts-with matches first, then contains
  const rank = (skill: string) =>
    namesOf(skill).some((name) => name.startsWith(q)) ? 0 : 1;
  results.sort(
    (a, b) => rank(a) - rank(b) || labelOf(a).localeCompare(labelOf(b)),
  );

  return results.slice(0, limit);
}
