import type { CommentDto, RawCommentRecord } from '~/domain/comment.schema';

export function buildCommentTree(comments: RawCommentRecord[]): CommentDto[] {
  const commentMap = new Map<string, CommentDto>();

  comments.forEach((c) => {
    const createdAtIso =
      c.createdAt instanceof Date
        ? c.createdAt.toISOString()
        : new Date(c.createdAt).toISOString();

    commentMap.set(c.id, {
      id: c.id,
      productId: c.productId ?? undefined,
      firstName: c.firstName ?? 'کاربر کافه راز',
      lastName: c.lastName ?? undefined,
      rating: c.rating,
      commentText: c.commentText,
      createdAt: createdAtIso,
      status: c.status,
      parentCommentId: c.parentCommentId,
      replies: [],
    });
  });

  const rootComments: CommentDto[] = [];

  comments.forEach((c) => {
    const mapped = commentMap.get(c.id);
    if (!mapped) return;

    if (c.parentCommentId && commentMap.has(c.parentCommentId)) {
      const parent = commentMap.get(c.parentCommentId);
      if (parent) {
        parent.replies.push(mapped);
      } else {
        rootComments.push(mapped);
      }
    } else {
      rootComments.push(mapped);
    }
  });

  const sortReplies = (comment: CommentDto) => {
    if (comment.replies.length > 0) {
      comment.replies.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      comment.replies.forEach(sortReplies);
    }
  };
  rootComments.forEach(sortReplies);

  return rootComments;
}

export function insertCommentReply(
  tree: CommentDto[],
  parentId: string,
  reply: CommentDto,
): CommentDto[] {
  return tree.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        replies: [...node.replies, { ...reply, replies: reply.replies ?? [] }],
      };
    }
    if (node.replies.length > 0) {
      return {
        ...node,
        replies: insertCommentReply(node.replies, parentId, reply),
      };
    }
    return node;
  });
}

export function updateCommentInTree(
  tree: CommentDto[],
  id: string,
  updater: (node: CommentDto) => CommentDto,
): CommentDto[] {
  return tree.map((node) => {
    if (node.id === id) {
      return updater(node);
    }
    if (node.replies.length > 0) {
      return {
        ...node,
        replies: updateCommentInTree(node.replies, id, updater),
      };
    }
    return node;
  });
}

export function replaceCommentInTree(
  tree: CommentDto[],
  targetId: string,
  replacement: CommentDto,
): CommentDto[] {
  return tree.map((node) => {
    if (node.id === targetId) {
      return {
        ...replacement,
        replies: replacement.replies ?? node.replies,
      };
    }
    if (node.replies.length > 0) {
      return {
        ...node,
        replies: replaceCommentInTree(node.replies, targetId, replacement),
      };
    }
    return node;
  });
}

export function removeCommentFromTree(
  tree: CommentDto[],
  id: string,
): CommentDto[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      replies:
        node.replies.length > 0
          ? removeCommentFromTree(node.replies, id)
          : [],
    }));
}

export function flattenCommentTree(tree: CommentDto[]): CommentDto[] {
  const result: CommentDto[] = [];
  for (const node of tree) {
    result.push(node);
    if (node.replies.length > 0) {
      result.push(...flattenCommentTree(node.replies));
    }
  }
  return result;
}
