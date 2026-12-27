# Scope, limitations and data safety

## What the toolkit can establish

- Outcomes and retry metadata for the documented reporter subsets; tested versions are listed in their individual guides.
- Missing observations versus recorded skips, observed failure frequency and duration coverage.
- A deterministic investigation ranking using an explicit component map. Its score is not a prediction, calibrated probability or root-cause diagnosis.

The tool does not collect telemetry, infer dependencies, retrieve remote CI artifacts, store history, establish provenance or automatically repair tests. A deliberately failing fixture only verifies ingestion and classification; it is not evidence of natural flakiness, adoption or production benefit. The public dataset evaluation is limited to the data and methodology described in the [evaluation](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/evaluation).

## Data safety

Reports are processed locally. There is no upload service. Treat test IDs, local paths, logs, dependency maps, stack traces, credentials and customer data as potentially sensitive. Only use data you are permitted to access; before sharing a reproduction publicly, create an invented minimal report or obtain explicit authorization. Report security issues through [SECURITY.md](../SECURITY.md).

The loader limits input bytes, validates UTF-8, rejects non-regular files and duplicate canonical paths, checks hard-link aliases on a best-effort basis, and restricts manifest paths to their directory. These checks are not a sandbox for hostile, concurrently modified filesystems. Do not accept reports from untrusted locations without controlling file permissions and writes. The XML parser never fetches remote DTDs or schemas; unsupported shapes fail with an error.

See [architecture](ARCHITECTURE.md) for details. AI-assisted changes remain subject to human review; see [CONTRIBUTING.md](../CONTRIBUTING.md).
