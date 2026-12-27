#!/usr/bin/env python3
"""Prepare a deterministic, compact aggregate replay from the RAFT artifact."""
import csv
import hashlib
import io
import json
import sys
import tarfile
from collections import defaultdict
from pathlib import Path

SHA256 = "ab6ab05823c6453409832ec66aa13c1cb8e20b7c51747dfe9e849fa30d825f4c"
MEMBER = "Analysis and Processed Test Results/results-js.csv"
TRAIN = "01noThrottling.sh"
HOLDOUT = "02CPUThrottling.sh"


def prepare(archive):
    with archive.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != SHA256:
            raise ValueError("Unexpected RAFT archive SHA-256")
    rows = defaultdict(dict)
    with tarfile.open(archive, "r:gz") as tar:
        with io.TextIOWrapper(tar.extractfile(MEMBER), encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream):
                config = row["config"]
                if config not in (TRAIN, HOLDOUT):
                    continue
                key = (row["project"], row["sha"], row["testname"])
                if config in rows[key]:
                    raise ValueError("Duplicate aggregate key: " + str(key))
                runs, failures = int(row["runs"]), int(row["failures"])
                if not 0 <= failures <= runs or runs == 0:
                    raise ValueError("Invalid counts: " + str(key))
                rows[key][config] = {"runs": runs, "failures": failures}
    projects = defaultdict(list)
    for (project, revision, test_id), configs in sorted(rows.items()):
        if TRAIN in configs and HOLDOUT in configs:
            projects[(project, revision)].append({
                "testId": test_id, "train": configs[TRAIN], "holdout": configs[HOLDOUT]
            })
    # Workload criterion uses test counts, NOT outcomes, to bound memory.
    return [{"project": key[0], "revision": key[1], "tests": tests}
            for key, tests in sorted(projects.items()) if 10 <= len(tests) <= 100]


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 evaluation/prepare_raft.py <artifact.tgz>")
    json.dump(prepare(Path(sys.argv[1])), sys.stdout)
