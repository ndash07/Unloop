import type { SubscriptionInput } from "../workspace-types";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
const extensions = new Map([
  ["application/pdf", "pdf"], ["image/png", "png"], ["image/jpeg", "jpg"],
  ["image/webp", "webp"], ["text/plain", "txt"], ["video/mp4", "mp4"],
  ["video/webm", "webm"], ["audio/mpeg", "mp3"],
]);

function textField(value: string, label: string, maxLength: number): string {
  const result = value.trim();
  if (Array.from(result).length > maxLength) throw new Error(`${label} can contain up to ${maxLength} characters.`);
  return result;
}

function dateField(value: string | null, label: string): string | null {
  if (value === null || value === "") return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000") ||
      Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${label} must be a valid date.`);
  }
  return value;
}

/** Return only editable columns. Database ownership and generated columns stay out of client payloads. */
export function subscriptionFields(input: SubscriptionInput): Omit<SubscriptionInput, "id"> {
  const merchant = textField(input.merchant, "Merchant", 150);
  if (!merchant) throw new Error("Enter a merchant name.");
  const currency = input.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Use a three-letter currency code, such as GBP.");
  const { amount, billing_interval, status, evidence_type } = input;
  if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount >= 1e10 ||
      Number(amount.toFixed(2)) !== amount)) {
    throw new Error("Enter an amount from 0 to 9999999999.99 with up to two decimal places.");
  }
  if (!["weekly", "monthly", "yearly", "other"].includes(billing_interval)) throw new Error("Choose a valid billing frequency.");
  if (!["active", "cancelled"].includes(status)) throw new Error("Choose a valid tracking status.");
  if (!["user_entered", "observed"].includes(evidence_type)) throw new Error("Choose a valid source for the subscription details.");
  return {
    merchant, plan_name: textField(input.plan_name, "Plan name", 150), amount, currency,
    billing_interval, commitment: textField(input.commitment, "Commitment", 500),
    next_payment: dateField(input.next_payment, "Next payment"),
    cancellation_deadline: dateField(input.cancellation_deadline, "Cancellation deadline"),
    notes: textField(input.notes, "Notes", 4000), status, evidence_type,
  };
}

/** Only the generated UUID and the validated MIME extension are used in the object key. */
export function evidenceFileFields(file: Pick<File, "name" | "type" | "size">) {
  const name = file.name.trim();
  if (!name || Array.from(name).length > 255 || /[\\/]/.test(name) ||
      Array.from(name).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) {
    throw new Error("Choose a file with a valid filename of up to 255 characters.");
  }
  if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_FILE_BYTES) {
    throw new Error("Choose a nonempty file of 20 MiB or smaller.");
  }
  const extension = extensions.get(file.type);
  if (!extension) throw new Error("Choose a PDF, PNG, JPEG, WebP, plain text, MP4, WebM or MP3 file.");
  return { name, mime_type: file.type, size_bytes: file.size, extension };
}
