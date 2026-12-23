"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Checklist, checklistFor } from "@/components/portal/checklist";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/form";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/layout";
import { TextField } from "@/components/ui/text-field";
import { stubRequest } from "@/lib/client/stub";
import { SERVICES, TAX_YEARS } from "@/lib/portal/checklists";
import { plural } from "@/lib/portal/format";
import type { IntakeAnswers, ServiceType } from "@/lib/portal/types";
import { fieldErrors, intakeSchema } from "@/lib/validation/portal";

const COUNTRIES = [
  "United Kingdom",
  "United States",
  "Australia",
  "Canada",
  "France",
  "Germany",
  "India",
  "Ireland",
  "Singapore",
  "United Arab Emirates",
  "Somewhere else",
];

/** Fields top to bottom, for finding the first one with an error. */
const FIELD_ORDER = [
  "serviceType",
  "clarification",
  "fullName",
  "phone",
  "countryOfResidence",
  "citizenships",
  "taxYears",
];

/** Radio and checkbox groups have no single input to scroll to; use their legend. */
const GROUP_ANCHORS: Record<string, string> = {
  serviceType: "service-heading",
  taxYears: "years-heading",
};

type IntakeFormProps = {
  /** Answers saved so far, when the client is coming back to the form. */
  initial?: Partial<IntakeAnswers>;
  /** True once the form has been submitted: changes are then an update. */
  submitted?: boolean;
};

export function IntakeForm({ initial = {}, submitted = false }: IntakeFormProps) {
  const router = useRouter();
  const [serviceType, setServiceType] = useState<ServiceType | "">(initial.serviceType ?? "");
  const [clarification, setClarification] = useState(initial.clarification ?? "");
  const [fullName, setFullName] = useState(initial.fullName ?? "");
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [countryOfResidence, setCountry] = useState(initial.countryOfResidence ?? "");
  const [citizenships, setCitizenships] = useState(initial.citizenships ?? "");
  const [taxYears, setTaxYears] = useState<number[]>(initial.taxYears ?? []);
  const [notes, setNotes] = useState(initial.notes ?? "");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<"idle" | "saving" | "saved">("idle");

  const errorCount = Object.keys(errors).length;

  function toggleYear(year: number) {
    setTaxYears((current) =>
      current.includes(year) ? current.filter((value) => value !== year) : [...current, year],
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = intakeSchema.safeParse({
      serviceType: serviceType || undefined,
      clarification: clarification || undefined,
      fullName,
      phone,
      countryOfResidence,
      citizenships,
      taxYears,
      notes: notes || undefined,
    });

    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      // Take the reader to the first problem.
      const first = FIELD_ORDER.find((key) => key in found);
      if (first) {
        document.getElementById(GROUP_ANCHORS[first] ?? first)?.scrollIntoView({ block: "center" });
      }
      return;
    }

    setErrors({});
    setPending(true);
    await stubRequest(); // UI pass: becomes PUT /api/v1/intake in phase (c).
    router.push("/portal/documents");
  }

  async function saveDraft() {
    setDraft("saving");
    await stubRequest(500); // UI pass: nothing is stored.
    setDraft("saved");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {errorCount > 0 && (
          <ErrorAlert>
            {errorCount === 1 ? "One answer needs" : `${errorCount} answers need`} another look. Each is marked below.
          </ErrorAlert>
        )}

        <Section title="What do you need help with?" description="Choose the closest match. You can explain more below.">
          <fieldset aria-labelledby="service-heading" aria-describedby={errors.serviceType ? "service-error" : undefined}>
            <legend id="service-heading" className="sr-only">
              What do you need help with?
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {SERVICES.map((service) => {
                const selected = serviceType === service.value;
                return (
                  <label
                    key={service.value}
                    className={
                      "relative flex cursor-pointer gap-3 rounded-md border px-4 py-3.5 transition-colors " +
                      "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent " +
                      (selected ? "border-accent bg-accent-soft" : "border-strong bg-surface hover:bg-hover")
                    }
                  >
                    <input
                      type="radio"
                      name="serviceType"
                      value={service.value}
                      checked={selected}
                      onChange={() => setServiceType(service.value)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={
                        "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border " +
                        (selected ? "border-accent bg-accent" : "border-strong bg-surface")
                      }
                    >
                      {selected && <span className="size-1.5 rounded-full bg-surface" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{service.label}</span>
                      <span className="mt-0.5 block text-sm text-ink-muted">{service.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.serviceType && (
              <p id="service-error" className="mt-2 text-sm text-rejected">
                {errors.serviceType}
              </p>
            )}
          </fieldset>

          {serviceType === "other" && (
            <TextareaField
              id="clarification"
              label="What do you need?"
              hint="A few sentences is plenty. We'll follow up if we need more."
              className="mt-5"
              rows={4}
              value={clarification}
              onChange={(event) => setClarification(event.target.value)}
              error={errors.clarification}
            />
          )}
        </Section>

        <Section title="About you">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="fullName"
              label="Full legal name"
              hint="As it appears on your passport."
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              error={errors.fullName}
            />
            <TextField
              id="phone"
              label="Phone number"
              hint="Include the country code."
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+44 7700 900000"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              error={errors.phone}
            />
            <SelectField
              id="countryOfResidence"
              label="Where do you live now?"
              value={countryOfResidence}
              onChange={(event) => setCountry(event.target.value)}
              error={errors.countryOfResidence}
            >
              <option value="">Choose a country</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </SelectField>
            <TextField
              id="citizenships"
              label="Citizenships"
              placeholder="United States, United Kingdom"
              value={citizenships}
              onChange={(event) => setCitizenships(event.target.value)}
              error={errors.citizenships}
            />
          </div>
        </Section>

        <Section title="Which tax years?" description="Tick every year you'd like us to look at.">
          <fieldset aria-labelledby="years-heading" aria-describedby={errors.taxYears ? "years-error" : undefined}>
            <legend id="years-heading" className="sr-only">
              Which tax years?
            </legend>
            <div className="flex flex-wrap gap-2">
              {TAX_YEARS.map((year) => {
                const selected = taxYears.includes(year);
                return (
                  <label
                    key={year}
                    className={
                      "font-mono-tabular inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm transition-colors " +
                      "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent " +
                      (selected
                        ? "border-accent bg-accent-soft font-medium text-accent"
                        : "border-strong bg-surface text-ink-secondary hover:bg-hover")
                    }
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleYear(year)}
                      className="sr-only"
                    />
                    {selected && <CheckIcon width={14} height={14} />}
                    {year}
                  </label>
                );
              })}
            </div>
            {errors.taxYears && (
              <p id="years-error" className="mt-2 text-sm text-rejected">
                {errors.taxYears}
              </p>
            )}
          </fieldset>
        </Section>

        <Section title="Anything else we should know?">
          <TextareaField
            id="notes"
            label="Notes"
            optional
            hint="Deadlines, appointments, a recent move, or anything unusual about your situation."
            rows={5}
            maxLength={4000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Section>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" pending={pending} pendingLabel="Saving…">
            {submitted ? "Save changes" : "Submit and continue"}
            <ArrowRightIcon />
          </Button>
          {!submitted && (
            <Button variant="quiet" onClick={saveDraft} pending={draft === "saving"} pendingLabel="Saving…">
              Save and finish later
            </Button>
          )}
          {draft === "saved" && (
            <p role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-approved">
              <CheckIcon />
              Saved. You can close this page.
            </p>
          )}
        </div>
      </div>

      <aside className="lg:sticky lg:top-6">
        <Section
          title="Documents we'll ask for"
          description={
            serviceType
              ? `${plural(checklistFor(serviceType).length, "item")} for this service. You upload them on the next step.`
              : "Choose a service to see the list."
          }
          flush
        >
          {serviceType ? (
            <Checklist rows={checklistFor(serviceType)} />
          ) : (
            <p className="px-5 py-8 text-center text-sm text-ink-muted">
              The list depends on the kind of help you need.
            </p>
          )}
        </Section>
      </aside>
    </form>
  );
}
