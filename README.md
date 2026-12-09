# IntelliShelf

> **Find Smarter. Navigate Faster. Learn Better.**  
> AI-Powered Smart Library Management and Navigation System.

## Overview

IntelliShelf is a smart library web platform combining book discovery, real-time shelf availability, interactive 3D indoor navigation, QR-based book identification, an AI library assistant, and librarian management workflows.

This repository currently implements **Phase 1: Project Foundation**, establishing the React + TypeScript + Vite toolchain, design tokens, Zustand theme store, layout shells, routing foundation, unit tests, and Playwright browser checks.

## Tech Stack

- **Core:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 + semantic CSS custom properties
- **Routing & State:** React Router (`react-router-dom`), Zustand
- **3D & Motion:** Three.js, React Three Fiber (`@react-three/fiber`), React Three Drei (`@react-three/drei`), Motion (`motion`)
- **Icons:** Lucide React (`lucide-react`)
- **Quality & Testing:** ESLint, Prettier, Vitest, Testing Library, Playwright

## Brand Design System

- **Colors:**
  - Navy: `#0F172A`
  - Blue: `#2563EB`
  - Teal: `#0D9488`
  - Cyan: `#06B6D4`
  - Light Background: `#F8FAFC`
- **Typography:** `Plus Jakarta Sans` (headings) and `Inter` (body)
- **Themes:** Light, Dark, and System preference support via Zustand + `localStorage`

## Project Structure

```text
IntelliShelf/
├── .env.example
├── .gitignore
├── .prettierignore
├── .prettierrc
├── AGENTS.md
├── CHANGELOG.md
├── README.md
├── ROADMAP.md
├── eslint.config.js
├── index.html
├── package.json
├── playwright.config.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── vitest.config.ts
├── public/
│   └── favicon.svg
├── tests/
│   └── e2e/
│       └── foundation.spec.ts
└── src/
    ├── main.tsx
    ├── app/
    │   ├── App.tsx
    │   ├── providers.tsx
    │   └── router.tsx
    ├── components/
    │   ├── layout/
    │   └── ui/
    ├── config/
    ├── features/
    │   ├── assistant/
    │   ├── discovery/
    │   ├── librarian/
    │   ├── navigation3d/
    │   └── qr/
    ├── hooks/
    ├── pages/
    ├── stores/
    ├── styles/
    ├── test/
    ├── types/
    └── utils/
```

## Available Scripts

| Command                | Description                                    |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Start the Vite development server              |
| `npm run build`        | Run TypeScript checks and build for production |
| `npm run typecheck`    | Run TypeScript compiler checks (`tsc -b`)      |
| `npm run lint`         | Run ESLint across the repository               |
| `npm run format`       | Format files with Prettier                     |
| `npm run format:check` | Check Prettier formatting                      |
| `npm test`             | Run Vitest unit and component tests            |
| `npm run test:e2e`     | Run Playwright browser tests in Chromium       |
| `npm run preview`      | Preview the production bundle locally          |
