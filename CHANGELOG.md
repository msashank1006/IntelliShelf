# Changelog

All notable changes to **IntelliShelf** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-09

### Added

- Initialized IntelliShelf workspace with React 19, TypeScript, and Vite.
- Configured Tailwind CSS v4 with IntelliShelf brand palette (`#0F172A`, `#2563EB`, `#0D9488`, `#06B6D4`, `#F8FAFC`) and `Plus Jakarta Sans` + `Inter` typography.
- Installed and configured React Router, Lucide React, Motion, Zustand, Three.js, React Three Fiber, and React Three Drei.
- Implemented Zustand-backed Light, Dark, and System theme management (`useThemeStore`, `useTheme`, `ThemeToggle`) with flash-free startup script.
- Created feature-based folder boundaries (`discovery`, `navigation3d`, `qr`, `assistant`, `librarian`), reusable layout shell, UI primitives, and placeholder routes.
- Configured ESLint, Prettier, Vitest + Testing Library unit tests, and Playwright Chromium E2E checks.
- Added `README.md`, `AGENTS.md`, `ROADMAP.md`, `CHANGELOG.md`, `.env.example`, and `.gitignore`.
