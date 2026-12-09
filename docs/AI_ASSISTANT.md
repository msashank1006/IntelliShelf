# IntelliShelf AI Librarian Architecture (`Phase 4`)

IntelliShelf integrates a database-grounded conversational AI librarian running inside the authenticated **`ai-assistant`** Supabase Edge Function (`supabase/functions/ai-assistant/`).

## 1. Selected Gemini Model & Free-Tier Strategy

- **Primary Model:** `gemini-3.5-flash-lite` (verified live against `/v1beta/models` on the configured Google AI Studio Free-tier key — low-latency `generateContent` with `1,048,576` input tokens and native function calling).
- **Configured Fallback:** `gemini-3.5-flash` and `gemini-flash-lite-latest` (automatic bounded retry on transient upstream HTTP `429`/`503`/`404` when `GEMINI_MODEL` is not explicitly pinned).
- **Server-Side Override:** Configurable anytime without code changes via Supabase Edge secret `GEMINI_MODEL`.
- **Note on Deprecated Models:** Live API probing during integration confirmed `gemini-2.0-flash`, `gemini-2.5-flash`, and `gemini-2.5-flash-lite` are unavailable/retired for newly provisioned Google AI Studio keys (`HTTP 404`); `gemini-3.5-flash-lite` was verified active and fast (<1.5s typical turn).
- **Free-Tier Resource Controls:**
  - Maximum prompt length `600` characters.
  - Bounded conversation history (`<= 6` recent turns, `<= 350` chars each).
  - Bounded tool result payloads (`<= 8` compact catalog summaries per query).
  - Output token cap (`maxOutputTokens: 750`, temperature `0.25`, `25s` timeout, max `4` tool rounds).
  - Persistent per-user rate limit (`public.check_ai_rate_limit(12, 150)`) enforcing `12` requests/minute and `150` requests/day in PostgreSQL across stateless Edge isolates, returning HTTP `429` cleanly when exceeded.

## 2. Database-Grounded Retrieval & Function Calling

Rather than allowing raw SQL or relying purely on parametric LLM memory, `geminiClient.ts` exposes five strict, read-only tool declarations executed under the authenticated caller's Supabase RLS client in `retrieval.ts`:

| Tool                               | Purpose                                                                                                           | Validation & Scope                                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `search_catalog_books`             | Search catalog by keyword, title, author, subject, category, difficulty, or free copies                           | Strips filter metacharacters, caps `limit <= 8`, filters `archived_at IS NULL`                     |
| `get_book_location_and_copies`     | Inspect availability counts, accession copies, floor name, rack code, shelf number, and same-subject alternatives | UUID/legacy key regex validation, joins `book_availability_summary`, `racks`, and `library_floors` |
| `get_rack_books`                   | List available books assigned to a rack (`A1`..`C4`)                                                              | Validates `^[A-Z]\d{1,2}$` rack code                                                               |
| `get_personalized_recommendations` | Call `public.recommend_books_for_student(p_limit)`                                                                | Executes under caller's RLS/UID; strips PII before sending catalog titles to Gemini                |
| `get_library_rules`                | Fetch `library_settings` (opening hours, loan duration, borrow & reservation limits)                              | Single-row public library policy table (`id = 1`)                                                  |

## 3. Privacy & Deterministic Personal Account Handling

To protect student personal data under Free-tier API terms:

- Queries requesting personal borrowed books, return due dates, or active reservations are detected server-side (`buildDeterministicPrivateAccountReply`) and answered **deterministically from Supabase PostgreSQL RLS** (`loans`, `reservations`) **without sending student emails, student codes, or personal loan records to Gemini**.
- Prior history passed to Gemini runs `redactPotentialPii()` as defense-in-depth.

## 4. Multilingual & 3D Navigation Integration

- Supports **English**, **Telugu (`తెలుగు`)**, and **Telugu-English mixed (`Tenglish`)** queries while preserving exact English book titles, author names, rack/shelf codes, and floor labels (`Main Library Hall · Ground Level`).
- Every catalog book referenced by Gemini is re-validated against PostgreSQL and returned in `referencedBookIds` and `bookReasons`, rendering interactive book cards in `AssistantPage.tsx` with **View Book**, **Favorite**, **Reserve** (explicit user trigger via `reserve_book` RPC — never auto-reserved by AI), and **Navigate** (direct launch into `/navigate?bookId=...` A* 3D wayfinding).

## 5. Persistent Conversations & Security

- Authenticated conversations persist to `public.chat_sessions` and `public.chat_messages` under strict parent-session RLS policies (`supabase/migrations/202612090007_ai_assistant_hardening.sql`).
- Safe XSS-free rendering is enforced via `SafeMarkdown.tsx` (React JSX nodes only, zero `dangerouslySetInnerHTML`).
- Prompt injections inside user queries or retrieved catalog text are neutralized through explicit untrusted-data framing and strict system instructions.
- Public unauthenticated visitors on `/assistant` see an explicit **Local Catalog Mode** preview with a **Sign In for Gemini AI** prompt; anonymous requests to the Edge Function itself strictly return HTTP `401`.

## 6. Known Limitations

- Non-streaming JSON responses are used instead of SSE chunks so tool-calling validation and PostgreSQL citation checks remain deterministic and resilient to Free-tier retries.
- Direct Google AI Studio Free-tier quotas apply (`12 req/min` & `150 req/day` per user safeguarded locally; upstream quota spikes return explicit HTTP `429` retry guidance).
