/** Shared by the enquiry form and the API route that emails it. */
export const ENQUIRY_FIELDS = [
  "Internship or job",
  "AI / ML project",
  "Web development project",
  "MLOps project",
  "Something else",
] as const;

export const ENQUIRY_LIMITS = { name: 100, email: 200, message: 4000, minMessage: 20 } as const;
