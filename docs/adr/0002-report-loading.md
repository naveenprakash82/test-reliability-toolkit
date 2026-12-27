# ADR 0002: One bounded local report loader

**Status:** Proposed.

**Decision:** Use one loader for standalone JSON/XML conversion, raw history commands, batch and manifest. Validate regular-file type and UTF-8; bound per-file and collection reads; hash raw bytes; reject duplicate resolved paths; corroborate a potential hard-link alias using exact BigInt device/inode metadata, link counts greater than one and a matching raw-byte digest. Manifest paths resolve relative to the manifest and must remain inside that directory. Use stable error codes and a separate usage error type.

**Alternatives:** Per-command fs reads are simple but previously differed in size limits, duplicate handling and error classification. A network-backed artifact service would add credential and trust boundaries outside the current scope.

**Trade-off:** The limits deliberately exclude some large reports. Synchronous reads suit a small local CLI; a streaming parser would support larger workloads but requires new resource and error handling. File IDs can exceed JavaScript’s safe integer range, and some filesystems expose incomplete or nonunique file IDs. Canonical-path checks remain authoritative; physical alias detection is best-effort. If a filesystem reports indistinguishable metadata and bytes for distinct linked files, the loader cannot distinguish them. The loader avoids unbounded reads and message-matching branches, but is not a sandbox for adversarial concurrent filesystem changes.
