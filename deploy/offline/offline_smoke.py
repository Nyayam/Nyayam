"""T-OFF-01 at skeleton level (W02-07; baseline §12A.6). Runs inside the ``offline-runner`` container.

The runner sits on the same internal networks as the stack. It checks, from the inside:
1. the API is live and ready (database reachable);
2. the proxy serves the frontend with the production CSP and routes ``/healthz`` to the API;
3. nothing can reach the internet from these networks (DNS and TCP egress both fail).

Standard library only: the runner image is a digest-pinned Python base image with nothing installed.
Exit code 0 only if every check passes. Later weeks extend this to the full citizen journey.
"""

from __future__ import annotations

import json
import socket
import sys
import urllib.request

EXPECTED_CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; "
    "frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
)
TIMEOUT = 5


def get(url: str) -> tuple[int, dict[str, str], str]:
    with urllib.request.urlopen(url, timeout=TIMEOUT) as response:  # noqa: S310 - fixed internal URLs
        return response.status, dict(response.headers), response.read().decode("utf-8", "replace")


def check_api() -> list[tuple[str, bool, str]]:
    status, _, body = get("http://api:8000/healthz")
    results = [("api /healthz", status == 200 and json.loads(body) == {"status": "ok"}, body)]
    status, _, body = get("http://api:8000/readyz")
    ready = json.loads(body)
    results.append(("api /readyz", status == 200 and ready == {"status": "ready", "checks": {"database": True}}, body))
    return results


def check_proxy() -> list[tuple[str, bool, str]]:
    status, headers, body = get("http://proxy:8080/")
    csp = headers.get("Content-Security-Policy", "")
    results = [
        ("proxy / serves the frontend", status == 200 and 'id="root"' in body, f"status={status}"),
        ("proxy / sends the production CSP", csp == EXPECTED_CSP, csp),
    ]
    status, _, body = get("http://proxy:8080/healthz")
    results.append(("proxy /healthz reaches the API", status == 200 and json.loads(body) == {"status": "ok"}, body))
    return results


def blocked(name: str, attempt: object) -> tuple[str, bool, str]:
    try:
        attempt()  # type: ignore[operator]
    except OSError as error:
        return (f"egress blocked: {name}", True, type(error).__name__)
    return (f"egress blocked: {name}", False, "REACHABLE - architecture defect (baseline §12A.1 rule 7)")


def check_egress() -> list[tuple[str, bool, str]]:
    return [
        blocked("DNS example.org", lambda: socket.getaddrinfo("example.org", 443)),
        blocked("DNS huggingface.co", lambda: socket.getaddrinfo("huggingface.co", 443)),
        blocked("TCP 1.1.1.1:443", lambda: socket.create_connection(("1.1.1.1", 443), timeout=TIMEOUT).close()),
        blocked("TCP 8.8.8.8:53", lambda: socket.create_connection(("8.8.8.8", 53), timeout=TIMEOUT).close()),
    ]


def main() -> int:
    results: list[tuple[str, bool, str]] = []
    for group in (check_api, check_proxy, check_egress):
        try:
            results.extend(group())
        except Exception as error:  # report the failing group instead of a traceback
            results.append((group.__name__, False, f"{type(error).__name__}: {error}"))
    for name, ok, detail in results:
        print(f"{'PASS' if ok else 'FAIL'}  {name}  [{detail.strip()[:120]}]")
    passed = all(ok for _, ok, _ in results)
    print(f"T-OFF-01 (skeleton): {'PASS' if passed else 'FAIL'} ({sum(ok for _, ok, _ in results)}/{len(results)})")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
