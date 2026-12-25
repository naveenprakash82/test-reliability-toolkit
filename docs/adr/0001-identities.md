# ADR 0001: Preserve test and run identities

**Status:** Proposed for maintainer review in PR #16.

**Decision:** Preserve exact nonblank strings across adapters, raw records, batch and manifest. Keep the existing human-readable composite separator for reporter-derived IDs; reject a component tuple if splitting the composite cannot recover the original parts.

**Alternatives:** Trimming and case-folding are convenient for input mistakes, but may coalesce distinct tests or runs. JSON tuple IDs would avoid delimiter ambiguity, but change the existing public ID format and dependency mapping files.

**Trade-off:** Spelling, whitespace, path, and Unicode representation differences are distinct. Some unusual reporter names are rejected. A future versioned structured-identity format could support all names without breaking mappings silently. XML parsing itself follows XML attribute normalization rules; the adapter performs no additional trimming. The previous batch/JUnit trimming behavior changes; callers should explicitly normalize their own input only when they intend to equate IDs.
