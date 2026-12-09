# 3D Library Navigation & A* Engine

## Shared Layout Source

Both the 3D scene (`src/features/library-3d/Library3DScene.tsx`) and the pathfinding graph (`src/features/navigation/pathfinding.ts`) read the active `LibraryLayout` from `useLibraryStore`.

## A* Pathfinding Behavior

- **Graph Representation:** Walkable corridor nodes, rack-access nodes, landmarks (`Main Entrance`, `Reception Desk`, `Issue & Return Counter`, `Study Areas`), stairs (`accessible: false`), and elevators (`accessible: true`).
- **Heuristic:** Horizontal Euclidean distance plus vertical floor-transition penalty (`6.5m` per floor).
- **Accessible Mode:** Filters out stair nodes and edges so routes transition strictly via the elevator.
- **Obstacle Awareness:** `buildEffectiveGraph` validates corridor links against rack footprints and automatically links newly placed editor racks to the nearest unobstructed corridor node.

## Navigation Modes

1. **Overview Mode:** Full-floor cutaway view with OrbitControls (rotate, zoom, pan, reset, floor switcher, or All Floors view).
2. **First-Person Walkthrough Mode:** Smoothly animates the camera along calculated A* waypoints at eye height (`1.65m` above floor elevation) with Play/Pause/Replay and `0.5x` / `1x` / `2x` speed controls.
3. **Shelf Locator Mode:** Focuses the camera onto the destination rack and highlights the exact assigned shelf (`1..N`) with glowing shelf trim and books.
4. **2D Fallback (`Floor2DFallback.tsx`):** Automatically active if WebGL is unavailable or toggled manually via the `2D` control.
