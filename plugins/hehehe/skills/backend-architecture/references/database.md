# Database access policy

Use the least surprising tool for each access pattern:

- Commands and state changes: prefer the project's ORM, with an explicit transaction boundary.
- Ordinary entity reads: use the ORM when it remains clear and efficient.
- Complex joins, aggregates, reporting, bulk reads, or performance-critical projections: use the ORM's query/core API or bound raw SQL.
- Raw SQL must be parameterized, kept in a repository or query-service boundary, mapped to an explicit result type, and covered by focused tests.
- Never build SQL by concatenating user-controlled values.
- Keep schema changes in an explicit migration and document deployment order, compatibility, and rollback risk.
- Do not access the database directly from routers/controllers or domain policies.

When the project has no ORM, do not introduce one solely to satisfy this policy. Preserve the established data layer and record the exception.

- For a new TypeScript or Python backend with relational state, default to an ORM for writes while keeping an escape hatch for complex reads.
- For Go, follow the established data layer; `database/sql`, `pgx`, and generated SQL such as `sqlc` are first-class choices and do not require adding an ORM.
