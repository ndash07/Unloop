import type { PolicyInspection } from "./policy-types";

export type BillingInterval = "weekly" | "monthly" | "yearly" | "other";

export type Subscription = {
  id: string;
  owner_id: string;
  merchant: string;
  plan_name: string;
  amount: number | null;
  currency: string;
  billing_interval: BillingInterval;
  commitment: string;
  next_payment: string | null;
  cancellation_deadline: string | null;
  notes: string;
  status: "active" | "cancelled";
  evidence_type: "user_entered" | "observed";
  created_at: string;
};

export type SubscriptionInput = Omit<Subscription, "id" | "owner_id" | "created_at"> & { id?: string };

export type EvidenceFile = {
  id: string;
  owner_id: string;
  name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type SavedInspection = {
  id: string;
  owner_id: string;
  inspection: PolicyInspection;
  created_at: string;
};
