# IntelliShelf Engineering & Agent Guidelines

This document defines the workflow, architecture conventions, and quality standards for **IntelliShelf — AI-Powered Smart Library Management and Navigation System**.

## Development Workflow

1. Check `git status` before making changes.
2. Complete and verify each logical milestone before committing (`npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run build`).
3. Commit each verified milestone with a clear conventional commit message (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`).
4. Push verified commits to `origin/main` once the GitHub remote is configured.
5. Never commit `.env` files, API keys, tokens, or credentials. Only `.env.example` belongs in version control.
6. Never force-push (`git push --force` / `-f`).
7. Update `README.md`, `ROADMAP.md`, and `CHANGELOG.md` after each milestone.
8. Preserve unrelated projects on disk (never modify external workspaces).

## Architecture Conventions

- **Path Aliases:** Import from `src/` using `@/*`.
- **Feature Modules:** Place domain modules under `src/features/` (`discovery`, `navigation3d`, `qr`, `assistant`, `librarian`), shared primitives under `src/components/ui/`, layouts under `src/components/layout/`, Zustand stores under `src/stores/`, and routed views under `src/pages/`.
- **TypeScript Strictness:** `verbatimModuleSyntax` and `erasableSyntaxOnly` are enabled. Use `import type` for type-only imports and prefer union types or `as const` objects over `enum`.

## Design System Guardrails

- **Brand Palette:** Navy `#0F172A`, Blue `#2563EB`, Teal `#0D9488`, Cyan `#06B6D4`, Light `#F8FAFC`.
- **Typography:** `Plus Jakarta Sans` for headings (`font-display`) and `Inter` for body text (`font-sans`).
- **Themes & Accessibility:** Support both Light and Dark themes via semantic tokens in `src/styles/tokens.css`, maintain keyboard focus indicators, semantic landmarks, and `MotionConfig reducedMotion="user"`.
