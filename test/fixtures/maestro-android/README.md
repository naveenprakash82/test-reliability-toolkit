# Maestro Android report regression fixtures

These reports come from [GitHub Actions run 50358998397](https://github.com/naveenprakash82/test-reliability-toolkit/actions/runs/50358998397) on December 18, 2026, using Maestro 2.14.0 and an Android API 34 emulator. The Android Settings flow was executed once successfully and once with a deliberately failing visibility assertion.

The only edit to the XML is replacement of the runner's absolute path with `flow/settings.yaml`. Suite and test identity, status attributes, outcome nodes, times, timestamps, and properties are retained. The expected JSON is the archived batch output, unchanged.

These fixtures verify ingestion and outcome reporting for the tested configuration. The intentional failure is not evidence of application flakiness. The run does not establish other-platform compatibility or independent adoption.

Original archive SHA-256: `300612c301200d93e9df26c16eaa43e707163e40f8b6ab7c9d35128c1f4c048e`.
