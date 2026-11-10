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

  function findRootParent(parentId: string | null | undefined): CommentDto | undefined {
    let currentId = parentId;
    const visited = new Set<string>();
    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const node = commentMap.get(currentId);
      if (!node) return undefined;
      if (!node.parentCommentId || !commentMap.has(node.parentCommentId)) {
        return node;
      }
      currentId = node.parentCommentId;
    }
    return undefined;
  }

  comments.forEach((c) => {
    const mapped = commentMap.get(c.id);
    if (!mapped) return;

    if (c.parentCommentId && commentMap.has(c.parentCommentId)) {
      const rootParent = findRootParent(c.parentCommentId);
      if (rootParent) {
        rootParent.replies.push({
          ...mapped,
          replies: [],
        });
      } else {
        rootComments.push(mapped);
      }
    } else {
      rootComments.push(mapped);
    }
  });

  rootComments.forEach((root) => {
    if (root.replies.length > 0) {
      root.replies.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    }
  });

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
        replies: [...node.replies, { ...reply, replies: [] }],
      };
    }
    if (node.replies.length > 0) {
      return {
        ...node,
        replies: node.replies.map((sub) =>
          sub.id === parentId
            ? { ...sub, replies: [...sub.replies, reply] }
            : sub,
        ),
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
        replies: node.replies.map((sub) =>
          sub.id === id ? updater({ ...sub, replies: sub.replies ?? [] }) : sub,
        ),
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
      replies: node.replies.filter((sub) => sub.id !== id),
    }));
}

export function flattenCommentTree(tree: CommentDto[]): CommentDto[] {
  const result: CommentDto[] = [];
  for (const node of tree) {
    result.push(node);
    if (node.replies && node.replies.length > 0) {
      for (const reply of node.replies) {
        result.push({ ...reply, replies: [] });
      }
    }
  }
  return result;
}
