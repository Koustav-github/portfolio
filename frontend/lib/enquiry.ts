/** Shared by the enquiry form and the API route that emails it. */
export const ENQUIRY_FIELDS = [
  "Web development",
  "AI / ML",
  "System design / MLOps",
  "Something else",
] as const;

export const ENQUIRY_LIMITS = { name: 100, email: 200, message: 4000, minMessage: 20 } as const;
