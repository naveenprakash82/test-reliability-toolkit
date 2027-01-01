# Security policy

A local CLI for investigating inconsistent test results in CI; not a hosted service.

## Reporting security issues

Do not disclose vulnerabilities, credentials, or sensitive test artifacts in public issues. If the repository offers **Report a vulnerability** under its Security tab, use that private reporting form. Otherwise, contact the maintainer privately via [their GitHub profile](https://github.com/naveenprakash82) to arrange a secure channel before sharing details.

For repository administrators: enable private vulnerability reporting in Settings → Advanced Security (see [GitHub instructions](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository)), then verify that the reporting form is available.

For ordinary bugs and reproducible compatibility problems, open a GitHub issue with a synthetic example.

## Scope

No external service credentials are required for the documented synthetic examples. Do not run untrusted reports or third-party scripts in a privileged CI environment without reviewing their contents and permissions.
