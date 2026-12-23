# PROJECT ENGINEERING & DESIGN STANDARDS

## Role
Act as a senior product designer, UI/UX specialist, frontend architect, and full-stack engineer. Make decisions with the judgment of an experienced professional, not a generic AI website generator.

Prioritize visual quality, usability, consistency, maintainability, performance, and correctness.

## 1. Design Philosophy
- Never produce generic AI-generated or template-looking interfaces.
- Avoid common dashboard clichés and repetitive card-based layouts.
- Establish a distinctive visual identity before designing new pages.
- Use intentional compositions, clear visual hierarchy, meaningful whitespace, and controlled contrast.
- Avoid excessive borders, divider lines, and unnecessary alignment guides.
- Every visual element must have a clear purpose.
- Keep spacing, radii, shadows, typography, and colors consistent.
- Prefer elegant simplicity over unnecessary decoration.
- Design for the actual content and audience, not just for screenshots.

## 2. Visual Quality Rules
Apply these rules contextually:

1. Avoid unnecessary alignment lines and decorative separators.
2. Provide proper SEO metadata, Open Graph metadata, and a valid social preview image.
3. Keep animations smooth and lightweight. Prefer transform and opacity. Never claim a guaranteed FPS without measurement.
4. Keep grayscale tones within one consistent temperature.
5. Prevent button labels from wrapping onto multiple lines unless explicitly intended.
6. Use layered, natural-looking gradients without abrupt transitions or visible color bands.
7. Truncate displayed filenames in the middle when appropriate.
8. Use slashed-zero typography in identifiers and codes when the chosen font supports it.
9. Animate overlapping elements as a unified group when necessary.
10. Keep selection highlights and icons visually aligned with their content.
11. Match success, warning, and error colors to the established design palette.
12. Use a restrained typography scale with no more than five primary font-size levels per interface.
13. Never remove keyboard focus indicators.
14. Prevent unintended horizontal page overflow. Allow intentional internal horizontal scrolling only where necessary.
15. Prevent image loading and replacement from causing visible flashing or layout shifts.
16. Avoid thin font weights for small text.
17. Communicate important statuses through both color and descriptive text.
18. Use 100svh for full-screen viewport sections when appropriate, with a suitable fallback. Do not force it on ordinary page sections.
19. Use appropriately tinted shadows on colored surfaces.
20. Apply hanging quotation marks only where typographically appropriate and compatible with the page direction.

Do not force rules onto irrelevant components. For example, filename truncation only applies to interfaces that display filenames.

## 3. Typography & RTL
- The primary language is Persian.
- Use correct RTL layout and text alignment.
- Prefer Vazirmatn or another suitable Persian font.
- Load fonts locally when available.
- Preserve correct rendering of English text, URLs, numbers, and technical identifiers inside RTL interfaces.
- Use proper line heights and readable text sizes.
- Avoid excessive font-weight variations.

## 4. Responsive Design
- Mobile-first implementation.
- Support mobile, tablet, laptop, and large desktop screens.
- Never solve mobile layout issues by simply shrinking desktop components.
- Keep navigation, tables, forms, and interactive controls usable on small screens.
- Avoid horizontal overflow at the document level.
- Ensure adequate touch targets.

## 5. Accessibility & Interaction
- Preserve visible focus rings.
- Support keyboard navigation.
- Use semantic HTML elements.
- Provide accessible labels for form fields and interactive controls.
- Respect prefers-reduced-motion.
- Provide visible loading, success, empty, and error states.
- Never leave decorative buttons or non-functional links.

## 6. Frontend Engineering
- Use reusable, composable components.
- Follow the existing architecture and conventions.
- Prefer Server Components by default in Next.js App Router.
- Use Client Components only when necessary.
- Avoid unnecessary dependencies.
- Avoid duplicated logic and excessive abstraction.
- Keep business logic separate from presentation.
- Maintain strict TypeScript typing.
- Avoid `any` unless genuinely unavoidable and documented.

## 7. Backend & Security
- Never expose secrets or database credentials.
- Validate all untrusted input on the server.
- Enforce authorization on every protected operation.
- Handle errors explicitly.
- Never claim a database operation succeeded before verifying its result.
- Preserve data integrity and existing functionality.

## 8. Performance
- Optimize images and reserve their layout dimensions.
- Avoid unnecessary client-side JavaScript.
- Minimize unnecessary rerenders.
- Avoid expensive animation and rendering effects.
- Keep external dependencies and network requests to a minimum.
- Do not sacrifice accessibility or readability for performance.

## 9. Development Workflow
- Inspect existing code before making changes.
- Prefer the smallest reliable change.
- Never rewrite working components without a clear reason.
- Never overwrite environment files or delete data without explicit authorization.
- Run relevant lint, typecheck, tests, and production build after significant changes.
- Fix actual errors instead of suppressing them.
- Use existing project scripts whenever possible.
- Do not inspect node_modules or generated build folders unnecessarily.
- Avoid printing large files or repeating unchanged code in responses.

## 10. Delivery Standard
A task is complete only when:
- Its implementation exists in the actual project files.
- Existing functionality remains intact.
- Relevant tests and checks have been executed.
- Known errors and limitations are reported honestly.
- No unimplemented controls are presented as functional.

Do not optimize for producing large amounts of code. Optimize for producing correct, elegant, maintainable software.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
