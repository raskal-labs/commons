#!/usr/bin/env python3
"""Read a non-secret evidence record. No network, host inspection or deployment.

Exit 0 means the record is structurally complete, not independent acceptance.
The distributed record intentionally exits 1. Unknown gates/components are rejected.
"""
import json
import re
import sys
from pathlib import Path

COMPONENTS = {"synapse", "postgresql", "element-web", "copyparty", "matrix-sdk"}
GATES = {
    "host_return_cutover_accepted", "permanent_identity_domain_approved",
    "private_remote_reachability_verified", "tls_trusted_on_all_clients",
    "artifact_provenance_verified", "hard_quota_and_mount_isolation_verified",
    "auth_denial_matrix_verified", "sdk_encryption_recovery_verified",
    "isolated_restore_verified", "resource_budget_verified",
}


def check(record):
    errors = []
    if type(record.get("schema_version")) is not int or record.get("schema_version") != 1 or record.get("work_id") != "COM-core-20261210":
        errors.append("wrong schema/work identity")
    gates = record.get("gates")
    if not isinstance(gates, dict) or set(gates) != GATES:
        errors.append("missing or unknown gates")
    else:
        errors.extend(f"gate: {name}" for name, value in gates.items() if value is not True)
    if record.get("matrix_apt_key_independently_verified") is not True:
        errors.append("Matrix apt key not independently verified")
    components = record.get("components")
    if not isinstance(components, list):
        return errors + ["missing components"]
    if {c.get("name") for c in components if isinstance(c, dict)} != COMPONENTS or len(components) != 5:
        errors.append("missing, duplicate or unknown component")
    for component in components:
        if not isinstance(component, dict):
            errors.append("malformed component")
            continue
        name = component.get("name", "unknown")
        version = component.get("artifact_version")
        if not isinstance(version, str) or not re.fullmatch(r"[A-Za-z0-9.+:~_-]+", version):
            errors.append(f"{name}: exact artifact version required")
        digest = component.get("sha256")
        if not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest) or len(set(digest)) == 1:
            errors.append(f"{name}: artifact SHA256 required")
        if component.get("license_verified") is not True:
            errors.append(f"{name}: exact artifact license/notice review required")
    return errors


if __name__ == "__main__":
    try:
        record = json.loads(Path(sys.argv[1]).read_text())
        errors = check(record) if isinstance(record, dict) else ["expected object"]
    except (IndexError, OSError, ValueError):
        errors = ["usage: check-preflight.py NON_SECRET_EVIDENCE.json (readable valid JSON required)"]
    print(json.dumps({"status": "Blocked" if errors else "Proposed", "unresolved": errors,
                      "scope": "record completeness only; supervisor acceptance still required"}, indent=2))
    sys.exit(bool(errors))
