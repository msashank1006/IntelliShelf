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
| `recommend_books_for_student(p_limit)`                        | Authenticated         | SQL content-based recommendation ranking                          |
| `get_librarian_analytics()`                                   | Librarian             | Real-time aggregate counts across books, copies, loans & students |
| `check_ai_rate_limit(p_max_per_minute, p_max_per_day)`        | Authenticated         | Atomic row-locked per-user AI rate-limit enforcement              |

## Edge Functions (`supabase/functions/`)

- **`POST /functions/v1/ai-assistant`**: Authenticates caller JWT, enforces `check_ai_rate_limit(12, 150)`, supports `{ action: 'health' }` diagnostics and `{ action: 'chat', message, sessionId, history, recentBookIds }`, routes personal loans/reservations deterministically under RLS without leaking PII, runs grounded Gemini (`gemini-3.5-flash-lite`) function calling across 5 validated catalog/rule tools, and persists turns in `chat_sessions` / `chat_messages`.
- **`POST /functions/v1/admin-provision-librarian`**: Verifies caller librarian role and promotes a target user via `SUPABASE_SERVICE_ROLE_KEY` with audit logging.
