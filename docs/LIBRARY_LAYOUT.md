# Sample Library Layout Specification

## Dimensions & Single-Floor Architecture

The demonstration layout (`src/data/libraryLayout.ts`) models a realistic **single-floor library hall** (`floor-1`, `34m × 24m` centered at `(0, 0)`), while preserving the extensible `LibraryFloor[]` schema and vertical-link A* pathfinding for future multi-floor expansion:

- **South Lobby:** Main Entrance (`(0, 10.2)`), Reception & Help Desk, and Book Issue & Return Counter.
- **West Wing (`A1`–`A4`):** Programming, General Reading, Java, Software Engineering, Python, Web Development, Data Structures, and Algorithms.
- **Center Wing (`B1`–`B4`):** Operating Systems, DBMS, Computer Networks, and Electronics.
- **East-Center Wing (`C1`–`C4`):** Artificial Intelligence, Machine Learning, Cybersecurity, Cloud Computing, and Engineering Mathematics.
- **East Study Commons:** Three reading tables with chairs and glass window bays separated by wide `3.2m` walkable aisles.

## Layout Editor Synchronization

Librarians can add/move/rotate/delete racks, add walls/doors/tables/stairs/elevators/checkpoints, snap to `0.5m` grid, undo/redo, validate overlaps and reachability, export JSON, and import Zod-validated JSON in `/admin/layout`. Saving updates `useLibraryStore.layout` immediately.
