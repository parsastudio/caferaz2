import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
  OptionalIranianPhoneSchema,
} from '~/domain/shared.schema';

export const CommentStatusSchema = z.enum(['pending', 'approved', 'rejected', 'spam']);

export const CommentFormValuesSchema = z.object({
  firstName: NormalizedStringSchema.pipe(
    z
      .string()
      .min(2, 'نام باید حداقل ۲ حرف باشد')
      .max(50, 'نام بیش از حد طولانی است'),
  ),
  phone: OptionalIranianPhoneSchema,
  rating: z.number().int().min(1).max(5).nullable().optional(),
  commentText: NormalizedMultilineStringSchema.pipe(
    z
      .string()
      .min(5, 'دیدگاه باید حداقل ۵ کاراکتر باشد')
      .max(1000, 'دیدگاه بیش از حد طولانی است'),
  ),
});

export const SubmitCommentInputSchema = CommentFormValuesSchema.extend({
  productId: z.string().min(1, 'شناسه محصول نامعتبر است.'),
  parentId: z.string().nullable().optional(),
});

export const EditCommentInputSchema = z.object({
  commentId: z.string().min(1, 'شناسه دیدگاه الزامی است.'),
  commentText: NormalizedMultilineStringSchema.pipe(
    z
      .string()
      .min(5, 'دیدگاه باید حداقل ۵ کاراکتر باشد')
      .max(1000, 'دیدگاه بیش از حد طولانی است'),
  ),
});

export const UpdateCommentStatusInputSchema = z.object({
  commentId: z.string().min(1, 'شناسه دیدگاه الزامی است.'),
  status: CommentStatusSchema,
});

export const BaseCommentNodeSchema = z.object({
  id: z.string(),
  productId: z.string().optional(),
  firstName: z.string(),
  lastName: z.string().optional(),
  rating: z.number().int().min(1).max(5).nullable(),
  commentText: z.string(),
  createdAt: z.string(),
  status: CommentStatusSchema.optional(),
  parentCommentId: z.string().nullable().optional(),
  isPending: z.boolean().optional(),
  parentIdTemp: z.string().nullable().optional(),
});

const Level1ReplySchema = BaseCommentNodeSchema.extend({
  replies: z.array(BaseCommentNodeSchema).default([]),
});

export const CommentDtoSchema = BaseCommentNodeSchema.extend({
  replies: z.array(Level1ReplySchema).default([]),
});

export const RawCommentRecordSchema = z.object({
  id: z.string(),
  productId: z.string().nullable(),
  userId: z.string().nullable(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  rating: z.number().nullable(),
  commentText: z.string(),
  createdAt: z.union([z.date(), z.string()]),
  status: CommentStatusSchema,
  parentCommentId: z.string().nullable(),
});

export type CommentStatus = z.infer<typeof CommentStatusSchema>;
export type CommentFormValues = z.infer<typeof CommentFormValuesSchema>;
export type SubmitCommentInput = z.infer<typeof SubmitCommentInputSchema>;
export type EditCommentInput = z.infer<typeof EditCommentInputSchema>;
export type UpdateCommentStatusInput = z.infer<typeof UpdateCommentStatusInputSchema>;
export type CommentDto = z.infer<typeof CommentDtoSchema>;
export type RawCommentRecord = z.infer<typeof RawCommentRecordSchema>;
