export type Role = "anonymous" | "user" | "moderator";

export interface PolicyContext {
  userId?: string | null;
  role: Role;
}

export type ResourceType =
  | "actor"
  | "movie"
  | "watchlist"
  | "review"
  | "user_preferences"
  | "telemetry";

export type ActionType = "read" | "create" | "update" | "delete" | "moderate";

export interface PolicyDecision {
  allowed: boolean;
  reason?: string;
}

/**
 * Runtime policy enforcement layer mirroring `firestore.rules`.
 * Ensures consistent authorization across Mock API, Server Components, and Edge routes.
 */
export function evaluatePolicy(
  ctx: PolicyContext,
  resource: ResourceType,
  action: ActionType,
  ownerId?: string | null
): PolicyDecision {
  if (ctx.role === "moderator") {
    return { allowed: true };
  }

  switch (resource) {
    case "actor":
    case "movie":
      if (action === "read") return { allowed: true };
      return { allowed: false, reason: "Only moderators can mutate catalog entities." };

    case "watchlist":
    case "user_preferences":
      if (!ctx.userId) {
        return { allowed: false, reason: "Authentication required for personal state." };
      }
      if (ownerId && ownerId !== ctx.userId) {
        return { allowed: false, reason: "Forbidden: cross-user access denied." };
      }
      return { allowed: true };

    case "review":
      if (action === "read") return { allowed: true };
      if (!ctx.userId) {
        return { allowed: false, reason: "Sign in required to post, edit, or vote on reviews." };
      }
      if ((action === "update" || action === "delete") && ownerId && ownerId !== ctx.userId) {
        return { allowed: false, reason: "Forbidden: you can only modify your own reviews." };
      }
      if (action === "moderate") {
        return { allowed: false, reason: "Moderator role required." };
      }
      return { allowed: true };

    case "telemetry":
      return { allowed: action === "create" || action === "read" };

    default:
      return { allowed: false, reason: "Unknown resource." };
  }
}

export function sanitizeActorProjection<T extends Record<string, unknown>>(
  actor: T,
  ctx: PolicyContext
): T {
  if (ctx.role === "moderator") return actor;
  const clone = { ...actor };
  delete clone.internalNotes;
  return clone;
}
