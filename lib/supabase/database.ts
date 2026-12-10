import type { EvidenceFile, SavedInspection, Subscription } from "../workspace-types";

type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type SubscriptionValues = Omit<Subscription, "id" | "created_at">;

/** Mirrors the user-facing tables and view from the workspace migration. */
export type Database = {
  public: {
    Tables: {
      subscriptions: Table<Subscription, SubscriptionValues, Partial<Omit<SubscriptionValues, "owner_id">>>;
      saved_inspections: Table<SavedInspection, Pick<SavedInspection, "owner_id" | "inspection">, never>;
      evidence_files: Table<EvidenceFile, Omit<EvidenceFile, "created_at">, never>;
    };
    Views: {
      uploaded_evidence_files: { Row: EvidenceFile; Relationships: [] };
    };
    Functions: Record<never, never>;
  };
};
