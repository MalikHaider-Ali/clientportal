import { TAX_YEARS } from "@/lib/portal/checklists";

/**
 * Guesses the document type from words in the file name, for the upload form
 * to pre-select. Returns null when nothing matches, and the client chooses.
 */
export function suggestDocType(fileName: string): string | null {
  const name = fileName.toLowerCase();
  const rules: [RegExp, string][] = [
    [/passport|driving|licen[cs]e|photo.?id/, "photo_id"],
    [/naturali[sz]ation|citizenship|residen(ce|cy)|visa|brp/, "citizenship_evidence"],
    [/w-?2|1099|p60|p45|payslip|pay.?stub/, "income_statement"],
    [/1040|sa100|tax.?return|as.?filed/, "prior_return"],
    [/assets?|liabilit|valuation|net.?worth/, "asset_statement"],
    [/statement|bank|brokerage|isa|pension/, "bank_statement"],
    [/receipt|donation|expense|invoice/, "expense_records"],
    [/hmrc|irs|notice|cp\d{3,4}/, "tax_authority_letter"],
  ];
  return rules.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}

export type YearSuggestion ={ year: number; source: "file name" | "file date" } | null;

/**
 * Guesses the tax year a file belongs to, for the upload form to pre-select.
 * The client can always change it.
 *
 * 1. A four-digit year in the file name ("W2_2024.pdf", "P60 2023-24.pdf").
 *    When several appear, the last one wins — names usually end with the year.
 * 2. Otherwise the year before the file was last modified, since a tax
 *    document is normally produced the year after the one it covers.
 */
export function suggestTaxYear(fileName: string, lastModified?: number): YearSuggestion {
  const inName = [...fileName.matchAll(/(?<!\d)(20\d{2})(?!\d)/g)]
    .map((match) => Number(match[1]))
    .filter((year) => TAX_YEARS.includes(year));

  if (inName.length > 0) {
    return { year: inName[inName.length - 1], source: "file name" };
  }

  if (lastModified) {
    const year = new Date(lastModified).getUTCFullYear() - 1;
    if (TAX_YEARS.includes(year)) return { year, source: "file date" };
  }

  return null;
}
