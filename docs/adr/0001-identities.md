# ADR 0001: Preserve test and run identities

**Status:** Proposed.

**Decision:** Preserve exact nonblank strings across adapters, raw records, batch and manifest. Keep the existing human-readable composite separator for reporter-derived IDs; reject a component tuple if splitting the composite cannot recover the original parts.

**Alternatives:** Trimming and case-folding are convenient for input mistakes, but may coalesce distinct tests or runs. JSON tuple IDs would avoid delimiter ambiguity, but change the existing public ID format and dependency mapping files.

**Trade-off:** Spelling, whitespace, path, and Unicode representation differences are distinct. Names containing the reserved separator ` :: ` (or overlapping it at a component boundary) cannot be represented unambiguously. Literal `::` without the reserved surrounding spaces remains valid where splitting recovers the original tuple. The converter fails the report and identifies the exact components; the CLI includes the report and run. Escaping or adding a structured prefix would change existing IDs or collide with arbitrary raw IDs and dependency mappings. A versioned, opt-in structured format would need an explicit migration. XML parsing itself follows XML attribute normalization rules; the adapter performs no additional trimming. The previous batch/JUnit trimming behavior changes; callers should explicitly normalize their own input only when they intend to equate IDs.
