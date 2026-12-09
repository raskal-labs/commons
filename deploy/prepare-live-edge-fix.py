#!/usr/bin/env python3
"""Prepare a minimal Commons route correction; never install or reload it."""
import argparse
import os
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('destination', type=Path)
args = parser.parse_args()
old = '@denied not header Remote-User raskal silvratik debug skye'
new = '@denied not header_regexp commonsResident Remote-User ^(raskal|silvratik|debug|skye)$'
text = args.source.read_text()
if text.count(old) != 1 or text.count('commons.raskal.io {') != 1:
    raise SystemExit('Unexpected route; inspect privately before preparing a patch.')
if 'import auth_gate_public' not in text or 'reverse_proxy 10.64.0.4:43124' not in text:
    raise SystemExit('Unexpected auth gate or production target; no patch prepared.')
fd = os.open(args.destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, 'w') as output:
    output.write(text.replace(old, new))
print('Prepared one matcher replacement; existing auth, upstream and credentials preserved.')
