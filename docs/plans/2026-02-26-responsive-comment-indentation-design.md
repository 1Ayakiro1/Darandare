# Responsive Nested Comments Indentation Design

## 1. Problem Statement
Deeply nested comment threads (e.g., more than 3-4 levels) cause the content area to become increasingly narrow, particularly on mobile devices. This leads to a degraded reading experience where comments eventually display only a few words per line.

## 2. Goals
- Limit the visual indentation depth of nested comments to prevent excessive narrowing.
- Make the depth limit responsive: mobile devices should stop indenting earlier than desktop screens.
- Preserve the visual context of who is replying to whom (using `@username` tags and thread lines).
- Avoid complex JavaScript `window.resize` listeners; rely entirely on CSS for layout performance.
- Maintain the current recursive React component structure (`CommentCard` rendering its own `replies`), which allows for easy branch collapsing.

## 3. Chosen Approach: CSS Data-Attributes & Media Queries
Instead of using Tailwind's margin classes directly or inline styles, we will assign a `data-depth` attribute to each `CommentCard` component. We will define global CSS rules that apply `margin-left` to the replies container based on this depth, but cap it at different values depending on the viewport width.

### Key Mechanisms:
1. **`data-depth` Attribute**: The `<article>` element in `CommentCard` will receive `data-depth={depth}`.
2. **Replies Container Class**: The `div` wrapping the nested replies will have a specific class (e.g., `comment-replies`).
3. **Thread Line Class**: The vertical line connecting parent and children will have a specific class (e.g., `comment-thread-line`).
4. **CSS Rules**:
   - By default, `.comment-replies` has a base left margin (e.g., `1.5rem` or `2rem`).
   - Using CSS attribute selectors (e.g., `[data-depth="2"]`), we will target the replies container of cards at specific depths and set their `margin-left` to `0` when the max depth for the current screen size is reached.
   - When `margin-left` is `0`, we will also hide the `.comment-thread-line` for that specific level, as the children are now vertically aligned with the parent, rendering the connecting line unnecessary and confusing.

### Breakpoints & Limits:
- **Mobile (`< 640px`)**: Max depth = 2. 
  - Depth 0 (root), Depth 1 (first reply), Depth 2 (second reply) will indent. 
  - Depth 3 and beyond will have `margin-left: 0`.
- **Tablet (`>= 640px` and `< 1024px`)**: Max depth = 4.
  - Depth 5 and beyond will have `margin-left: 0`.
- **Desktop (`>= 1024px`)**: Max depth = 6.
  - Depth 7 and beyond will have `margin-left: 0`.

## 4. Expected UX
- Users on mobile will see clear threading for the first few replies. Subsequent replies in a long back-and-forth will align vertically without shrinking horizontally.
- The `@username` tag at the start of the comment text will provide explicit context about who the user is replying to, compensating for the lack of visual indentation.
- Collapsing a thread will still hide all its descendants correctly, regardless of their visual indentation.

## 5. Implementation Steps
1. Add `data-depth` attribute to the root `<article>` in `CommentCard`.
2. Add `.comment-replies` class to the nested replies container in `CommentCard`.
3. Add `.comment-thread-line` class to the vertical line `div` in `CommentCard`.
4. Append the responsive CSS rules to `frontend-react/src/index.css`.