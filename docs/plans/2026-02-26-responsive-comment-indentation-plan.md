# Responsive Nested Comments Indentation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement responsive indentation capping for nested comments to prevent narrow content on mobile devices while maintaining visual context.

**Architecture:** Use CSS custom properties (`--comment-max-depth` and `--comment-indent-step`) and the `data-depth` HTML attribute to control `margin-left` of nested comment containers. Media queries in `index.css` will redefine the max depth limits. The React component will pass its `depth` prop to the `data-depth` attribute.

**Tech Stack:** React, Tailwind CSS (for existing UI), raw CSS (for depth logic).

---

### Task 1: Add CSS Variables and Rules for Indentation

**Files:**
- Modify: `frontend-react/src/index.css`

**Step 1: Add CSS Implementation**

```css
@layer base {
  :root {
    /* Base indentation step for comment threads */
    --comment-indent-step: 1.5rem;
    
    /* Maximum visual indentation depth for mobile screens (screens < 640px) */
    --comment-max-depth: 2;
  }

  /* Tablets (640px to 1023px) */
  @media (min-width: 640px) {
    :root {
      --comment-max-depth: 4;
      --comment-indent-step: 2rem;
    }
  }

  /* Desktop (1024px and up) */
  @media (min-width: 1024px) {
    :root {
      --comment-max-depth: 6;
    }
  }
}

@layer components {
  .comment-replies {
    /* The core logic: multiply current depth by step, but cap it at max-depth */
    margin-left: calc(min(var(--depth, 0), var(--comment-max-depth)) * var(--comment-indent-step));
  }
  
  /* Optional: we can hide the vertical line when max depth is exceeded to reduce visual clutter,
     but we'll implement this conditionally based on how it looks later. For now, we just handle the margin. */
}
```
*Wait, standard CSS `var(--depth)` doesn't automatically propagate an integer for `min()` like that unless typed with `@property`, which might be complex, or we just write out the attribute selectors which is 100% reliable across all browsers.*

Let's revise the CSS plan to use explicit attribute selectors which is bulletproof without needing `@property`.

**Revised Step 1: Add Reliable CSS Implementation**

Modify `frontend-react/src/index.css` (at the bottom or in `@layer components`):

```css
@layer components {
  /* Default nested indent */
  .comment-replies {
    margin-left: 1.5rem; /* ~24px for mobile */
  }

  @media (min-width: 640px) {
    .comment-replies {
      margin-left: 2rem; /* ~32px for larger screens */
    }
  }

  /* MOBILE (< 640px): Cap at depth 2 (0, 1, 2 indent. 3+ do not indent) */
  @media (max-width: 639px) {
    .comment-card[data-depth="2"] .comment-replies,
    .comment-card[data-depth="3"] .comment-replies,
    .comment-card[data-depth="4"] .comment-replies,
    .comment-card[data-depth="5"] .comment-replies,
    .comment-card[data-depth="6"] .comment-replies,
    .comment-card[data-depth="7"] .comment-replies,
    .comment-card[data-depth="8"] .comment-replies,
    .comment-card[data-depth="9"] .comment-replies {
      margin-left: 0;
    }
    
    /* Hide the thread line when no indent */
    .comment-card[data-depth="2"] > div > .comment-thread-line,
    .comment-card[data-depth="3"] > div > .comment-thread-line,
    .comment-card[data-depth="4"] > div > .comment-thread-line,
    .comment-card[data-depth="5"] > div > .comment-thread-line {
      display: none;
    }
  }

  /* TABLET (640px - 1023px): Cap at depth 4 */
  @media (min-width: 640px) and (max-width: 1023px) {
    .comment-card[data-depth="4"] .comment-replies,
    .comment-card[data-depth="5"] .comment-replies,
    .comment-card[data-depth="6"] .comment-replies,
    .comment-card[data-depth="7"] .comment-replies,
    .comment-card[data-depth="8"] .comment-replies,
    .comment-card[data-depth="9"] .comment-replies {
      margin-left: 0;
    }
    
    .comment-card[data-depth="4"] > div > .comment-thread-line,
    .comment-card[data-depth="5"] > div > .comment-thread-line,
    .comment-card[data-depth="6"] > div > .comment-thread-line {
      display: none;
    }
  }

  /* DESKTOP (>= 1024px): Cap at depth 6 */
  @media (min-width: 1024px) {
    .comment-card[data-depth="6"] .comment-replies,
    .comment-card[data-depth="7"] .comment-replies,
    .comment-card[data-depth="8"] .comment-replies,
    .comment-card[data-depth="9"] .comment-replies {
      margin-left: 0;
    }
    
    .comment-card[data-depth="6"] > div > .comment-thread-line,
    .comment-card[data-depth="7"] > div > .comment-thread-line,
    .comment-card[data-depth="8"] > div > .comment-thread-line {
      display: none;
    }
  }
}
```

**Step 2: Commit**
```bash
git add frontend-react/src/index.css
git commit -m "feat: add css rules for responsive nested comment indentation limits"
```

---

### Task 2: Apply Classes and Attributes to `CommentCard.tsx`

**Files:**
- Modify: `frontend-react/src/components/article-page/comments/CommentCard.tsx`

**Step 1: Modify the component**

Add `data-depth` and specific CSS classes.

1. On the root `<article>` tag, add `className="group/comment comment-card"` and `data-depth={depth}`.
2. On the thread line `div` (the one with `w-px flex-1 bg-border`), add `className="comment-thread-line mt-1.5 w-px flex-1 bg-border"`.
3. In the nested replies wrapper (the one with `mt-4 space-y-4 sm:space-y-5`), remove any nested margin classes if present (though currently there aren't any, which is good, the new CSS will apply it) and add `className="comment-replies mt-4 space-y-4 sm:space-y-5"`.

```tsx
// 1. Root article
    <article
      id={`comment-${comment.id}`}
      role="article"
      aria-label={t('article.commentBy', { username: comment.author.username })}
      className="group/comment comment-card"
      data-depth={depth}
    >

// 2. Thread line
          {hasReplies && !isCollapsed && (
            <div className="comment-thread-line mt-1.5 w-px flex-1 bg-border" />
          )}

// 3. Nested replies container
          {hasReplies && !isCollapsed && (
            <div className="comment-replies mt-4 space-y-4 sm:space-y-5">
              {comment.replies.map((reply) => (
                // ...
              ))}
            </div>
          )}
```

**Step 2: Run a build to verify no syntax errors**
```bash
cd frontend-react && npm run build
```

**Step 3: Commit**
```bash
git add frontend-react/src/components/article-page/comments/CommentCard.tsx
git commit -m "feat: apply depth data-attributes and classes to comment card"
```

---

### Task 3: Apply Indentation Structure to Skeletons in `ArticleComments.tsx`

To prevent layout jumping when loading finishes, the skeletons should mimic this structure. However, skeletons don't recursively render right now, they are just a flat list of 3 items.

**Files:**
- Modify: `frontend-react/src/components/article-page/ArticleComments.tsx`

**Step 1: Modify Skeletons**
We'll leave the skeletons as a simple list but add a wrapper to represent the root level, or just leave them flat since they represent loading the initial root comments. They don't need complex `margin-left` unless we explicitly mock a nested thread. Leaving them flat is acceptable.

Actually, we don't need to change the skeletons since they already don't have nested margins.

No action required for Task 3, skipping.