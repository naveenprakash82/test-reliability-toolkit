# Changelog

## Unreleased (candidate package version 1.1.0)

- Added local JUnit XML conversion, batch and manifest analysis, separate missing-run coverage, and report size limits.
- Verified controlled Maestro Android API 34 / 2.14.0 JUnit reports; verified native Jest 30.4.2 and Surefire 3.5.6 retry fixtures. Inconsistent Surefire 3.5.4 suite totals are rejected.
- Fixed Playwright JSON import when leaf suites omit `suites`. Verified Playwright 1.40.0, 1.50.0 and 1.66.1 reports and the browser demo.
- Playwright outcomes now respect `expectedStatus`: an expected failure is a pass, and an unexpected pass is a failure. Serial reruns with mixed completed outcomes retain flaky-pass evidence. Skipped retries preserve earlier completed passes or failures, and canceled retries do not erase completed failures; runs without completed attempts are skipped.
- Added an installable local tarball CLI and package smoke check. The npm package remains private/unpublished; the optional browser demo has its own dependency lockfile.
- Preserve exact test and run IDs; previous batch/JUnit trimming is removed. Ambiguous composite reporter identities (including names containing the reserved ` :: ` separator) reject the report with the exact components and report/run context.
- Added Windows CI, identity/dependency compatibility checks and reproducible pack and onboarding smoke tests.
- Unified bounded UTF-8 report loading and typed input/usage errors; added lint checks and precision-safe, corroborated hard-link checks.
- Consolidated documentation, added research references and architectural decision records, and recorded a reproducible public RAFT aggregate baseline comparison.
- Moved the optional browser demo from WebdriverIO to Playwright to resolve dependency advisories.
- Added a dependency-ranking comparison and example CI workflow for collecting native Playwright reports with provenance; rehearsed four reporter versions.
- Updated development-only minimatch and its glob dependency to resolve a security advisory.

The current candidate has not been released; see [draft release notes](docs/releases/v1.1.0.md).
