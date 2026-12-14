import { z } from "zod";

export const ReviewCreateSchema = z.object({
  movieId: z.number().int().positive(),
  rating: z.number().int().min(1).max(10),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  body: z.string().trim().min(10, "Review must be at least 10 characters").max(2500),
  spoiler: z.boolean().default(false),
});

export const ReviewUpdateSchema = z.object({
  rating: z.number().int().min(1).max(10).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  body: z.string().trim().min(10).max(2500).optional(),
  spoiler: z.boolean().optional(),
  summary: z.string().trim().max(120).optional(),
});

export const ReviewVoteSchema = z.object({
  vote: z.enum(["up", "down", "none"]),
});

export const ReviewFlagSchema = z.object({
  reason: z.enum(["spam", "abuse", "spoiler-unmarked", "off-topic"]),
});

export type ReviewSortOption = "helpful" | "recent" | "controversial";
