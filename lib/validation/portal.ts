import { z } from "zod";
import { emailSchema, newPasswordSchema } from "@/lib/validation/auth";

// Schemas for the onboarding, intake and approval forms. The screens validate
// with these in the browser; the API routes built in later phases validate
// with the same schemas on the server.

export const inviteSchema = z.object({ email: emailSchema });

export const accountSetupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(120),
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two passwords don't match.",
  });

export const intakeSchema = z
  .object({
    serviceType: z.enum(["tax_assessment", "renunciation", "tax_return", "other"], {
      error: "Choose what you need help with.",
    }),
    clarification: z.string().trim().max(2000).optional(),
    fullName: z.string().trim().min(2, "Enter your full legal name.").max(120),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a phone number, including the country code."),
    countryOfResidence: z.string().trim().min(1, "Choose the country you live in."),
    citizenships: z.string().trim().min(2, "List your citizenship or citizenships.").max(200),
    taxYears: z.array(z.number().int()).min(1, "Choose at least one tax year."),
    notes: z.string().trim().max(4000).optional(),
  })
  .refine((value) => value.serviceType !== "other" || (value.clarification?.length ?? 0) >= 10, {
    path: ["clarification"],
    message: "Tell us a little about what you need (at least 10 characters).",
  });

export type IntakeInput = z.infer<typeof intakeSchema>;

export const rejectionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Give a short reason so we know what to change (at least 10 characters).")
    .max(1000),
});

export const signatureSchema = z.object({
  signerName: z.string().trim().min(2, "Type your full name.").max(120),
  consent: z.literal(true, { error: "Tick the box to confirm this is your signature." }),
});

/** First message per field from a failed parse, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}
