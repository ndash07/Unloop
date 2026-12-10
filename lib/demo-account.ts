/** Pure helpers shared by the demo-account API and its focused checks. */
export const DEMO_COOKIE = "unloop_demo_session";
export const DEMO_SESSION_SECONDS = 60 * 60 * 24 * 30;

export type DemoAccount = {
  status: "active" | "cancelled";
  renewalDate: string;
  accessUntil: string | null;
  confirmationId: string | null;
  cancelledAt: string | null;
  autoRenew: boolean;
  mode: "demo";
};

export type DemoRecord = Omit<DemoAccount, "mode" | "autoRenew">;
export type DemoAction = { action: "cancel"; confirmed: true } | { action: "reset" };

export function dateInDays(days: number, now = new Date()): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function freshDemoAccount(now = new Date()): DemoRecord {
  return {
    status: "active",
    renewalDate: dateInDays(3, now),
    accessUntil: null,
    confirmationId: null,
    cancelledAt: null,
  };
}

export function publicDemoAccount(row: DemoRecord): DemoAccount {
  return {
    status: row.status,
    renewalDate: row.renewalDate,
    accessUntil: row.accessUntil,
    confirmationId: row.confirmationId,
    cancelledAt: row.cancelledAt,
    autoRenew: row.status === "active",
    mode: "demo",
  };
}

/** No arbitrary merchant identifiers or user-supplied billing fields are accepted. */
export function parseDemoAction(payload: unknown): DemoAction {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new Error("Choose a supported demo action.");
  }
  const action = payload as Record<string, unknown>;
  if (action.action === "cancel") {
    if (Object.keys(action).some((key) => key !== "action" && key !== "confirmed")) {
      throw new Error("This endpoint only changes the sample FlowMusic account.");
    }
    if (action.confirmed !== true) {
      throw new Error("Confirm cancellation of the sample subscription first.");
    }
    return { action: "cancel", confirmed: true };
  }
  if (action.action === "reset" && Object.keys(action).length === 1) {
    return { action: "reset" };
  }
  throw new Error("Choose a supported demo action.");
}

export function isSameOriginRequest(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function sessionFromCookie(cookie: string | null): string | null {
  const match = cookie?.split(";").map((part) => part.trim()).find((part) =>
    part.startsWith(`${DEMO_COOKIE}=`),
  );
  const value = match?.slice(DEMO_COOKIE.length + 1);
  return value && /^[a-f0-9]{48}$/.test(value) ? value : null;
}

export function createDemoSession(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function demoSessionCookie(session: string, requestUrl: string): string {
  const secure = new URL(requestUrl).protocol === "https:" ? "; Secure" : "";
  return `${DEMO_COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DEMO_SESSION_SECONDS}${secure}`;
}
