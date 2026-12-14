import { z } from "zod";

export const VectorClockSchema = z.record(z.string(), z.number().int().nonnegative());

export const WatchlistItemSchema = z.object({
  movieId: z.number().int().positive(),
  title: z.string().min(1).max(200),
  image: z.string().url(),
  rating: z.number().min(0).max(10),
  year: z.number().int().min(1888).max(2100),
  genre: z.array(z.string()).default([]),
  note: z.string().max(300).optional(),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  deleted: z.boolean().default(false),
  updatedAt: z.number().int().nonnegative(),
  deviceId: z.string().min(1).max(100),
  vectorClock: VectorClockSchema,
});

export const WatchlistSyncRequestSchema = z.object({
  deviceId: z.string().min(1).max(100),
  simulateFailure: z.boolean().optional(),
  items: z.array(WatchlistItemSchema),
});

export type VectorClock = z.infer<typeof VectorClockSchema>;
export type WatchlistItem = z.infer<typeof WatchlistItemSchema>;
export type WatchlistSyncRequest = z.infer<typeof WatchlistSyncRequestSchema>;
