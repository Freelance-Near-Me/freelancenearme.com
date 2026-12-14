import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9][a-z0-9._-]{2,28}[a-z0-9]$/,
    "Use 4–30 letters, numbers, dots, underscores or dashes. Start and end with a letter or number.",
  );

export function usernameTaken(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
