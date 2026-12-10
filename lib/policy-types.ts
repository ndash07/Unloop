export type PolicySource = {
  title: string;
  url: string;
  excerpt?: string;
  summary?: string;
  mode?: "live" | "reference";
  checkedAt?: string | null;
  referenceCheckedAt?: string;
};

/** Public policy guidance is never evidence of a visitor's account or payment. */
export type PolicyInspection = {
  merchant: string;
  title: string;
  mode: "live" | "reference" | "unavailable";
  checkedAt: string | null;
  referenceCheckedAt?: string;
  region: "United Kingdom" | "General help guidance";
  summary: string;
  eligibility: "conditional";
  billingDetails: "unknown";
  renewalDate: null;
  cancellationDeadline: null;
  fees: "unknown";
  accessAfterCancellation: string;
  steps: string[];
  notices: string[];
  sources: PolicySource[];
  diagnostics: { fetched: boolean; reason?: string };
  discovery?: {
    status: "found" | "not_found" | "unavailable";
    website: string;
    pages: { url: string; title: string; status: "read" | "unavailable" }[];
    stepHeading?: string;
    stepsSourceUrl?: string;
    accountUrl?: string;
    supportLinks: { url: string; label: string }[];
    limited: boolean;
  };
};
