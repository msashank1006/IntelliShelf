# Sample Library Layout Specification

## Dimensions & Floors

Each floor measures `28m × 20m` centered at `(0, 0)` (`x ∈ [-14, 14]`, `z ∈ [-10, 10]`):

- **Ground Floor (`floor-1`, `y = 0m`):** Main Entrance (`(0, 8.2)`), Reception Desk, Issue & Return Counter, Reading Commons, Staircase, Elevator, and Racks `A1`–`A4` (Programming, General Reading, Java, Software Engineering, Python, Web Development, Data Structures, Algorithms).
- **First Floor (`floor-2`, `y = 4.8m`):** Quiet Study Hall, Staircase, Elevator, and Racks `B1`–`B4` (Operating Systems, DBMS, Computer Networks, Electronics).
- **Second Floor (`floor-3`, `y = 9.6m`):** Research Lounge, Staircase, Elevator, and Racks `C1`–`C4` (Artificial Intelligence, Machine Learning, Cybersecurity, Cloud Computing, Engineering Mathematics).

## Layout Editor Synchronization

Librarians can add/move/rotate/delete racks, add walls/doors/tables/stairs/elevators/checkpoints, snap to `0.5m` grid, undo/redo, validate overlaps and reachability, export JSON, and import Zod-validated JSON in `/admin/layout`. Saving updates `useLibraryStore.layout` immediately.
