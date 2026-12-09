# IntelliShelf Backend Service & RPC Contracts

## PostgreSQL RPC Functions

| Function                                                      | Authorization         | Purpose                                                           |
| ------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------- |
| `borrow_physical_copy(p_student_id, p_copy_id)`               | Librarian             | Row-locked physical loan creation & copy status transition        |
| `return_physical_copy(p_loan_id)`                             | Librarian             | Returns loan & auto-allocates waiting reservation if present      |
| `reserve_book(p_book_id, p_copy_id)`                          | Authenticated Student | `SKIP LOCKED` safe copy reservation & notification creation       |
| `cancel_reservation(p_reservation_id)`                        | Owner / Librarian     | Cancels reservation and releases copy to `available`              |
| `update_reservation_status_admin(p_reservation_id, p_status)` | Librarian             | Approves, marks ready, completes, or expires reservations         |
| `renew_loan(p_loan_id)`                                       | Owner / Librarian     | Extends active loan due date up to 2 renewals if uncontested      |
| `save_active_library_layout(p_payload)`                       | Librarian             | Atomically saves racks, shelves, obstacles, nodes & edges         |
| `recommend_books_for_student(p_limit)`                        | Anon / Authenticated  | SQL content-based recommendation ranking                          |
| `get_librarian_analytics()`                                   | Librarian             | Real-time aggregate counts across books, copies, loans & students |

## Edge Functions (`supabase/functions/`)

- **`POST /functions/v1/ai-assistant`**: Authenticates caller JWT, retrieves bounded catalog/rack availability & settings via RLS queries, and invokes Gemini server-side using `GEMINI_API_KEY` (returns explicit HTTP `503 gemini-not-configured` when the secret has not been provisioned yet).
- **`POST /functions/v1/admin-provision-librarian`**: Verifies caller librarian role and promotes a target user via `SUPABASE_SERVICE_ROLE_KEY` with audit logging.
