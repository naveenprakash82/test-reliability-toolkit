# ADR 0004: Separate toolkit and optional QA demos

**Status:** Proposed browser dependency change for maintainer review. The package separation is already implemented.

**Decision:** Package the CLI, analysis and reporter adapters with the small XML runtime dependency. Keep browser demos and their own lockfile separate. Replace the vulnerable optional WebdriverIO graph with pinned Playwright, preserving the existing fixture scenarios; leave the related consumer contract example outside the distributed core.

**Alternatives:** Shipping the full WebdriverIO suite would simplify demo setup, but increase the dependency graph for every toolkit user. Removing examples completely would lose useful separate engineering demonstrations. The existing WebdriverIO dependency graph had high-severity parser advisories; tested broad overrides broke Cheerio imports. Awaiting fixes leaves the demo audit unresolved. A pinned Playwright migration avoids those dependencies at the cost of changing the example framework.

**Trade-off:** The demos need their own browser installation and security review. The source scenarios and assertions are retained; the legacy implementation remains in Git history. The CI audit is blocking again. This is a proposed choice for maintainer review, not an assertion of Naveen's personal preference.
