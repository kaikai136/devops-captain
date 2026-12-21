"""Run with PyYAML installed and CADDY_BIN pointing to a Caddy 2 binary.

Uses temporary storage and loopback ports; never installs a trusted root CA.
"""

import http.client
import json
import os
from pathlib import Path
import shutil
import socket
import ssl
import subprocess
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import yaml


COMPOSE_DIR = Path(__file__).resolve().parents[1]
DEPLOY = COMPOSE_DIR.parent
CADDY = os.environ.get("CADDY_BIN") or shutil.which("caddy")


def free_port():
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


class Upstream(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({
            "host": self.headers.get("Host"),
            "proto": self.headers.get("X-Forwarded-Proto"),
            "path": self.path,
        }).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


@unittest.skipUnless(CADDY, "Install Caddy 2 or set CADDY_BIN")
class InternalHttpsTests(unittest.TestCase):
    def test_compose_certificate_proxy_redirect_and_restart(self):
        self.check_compose("localhost")

    def test_compose_ip_certificate_behind_nat_without_sni(self):
        self.check_compose("192.0.2.15")

    def check_compose(self, host):
        self.check_deployment((COMPOSE_DIR / "Caddyfile.internal").read_text(encoding="utf-8"), host, redirects=True)

    def test_kubernetes_certificate_proxy_and_restart(self):
        self.check_kubernetes("localhost")

    def test_kubernetes_ip_certificate_behind_nat_without_sni(self):
        self.check_kubernetes("192.0.2.15")

    def check_kubernetes(self, host):
        config = yaml.safe_load((DEPLOY / "k8s/configmap.yaml").read_text(encoding="utf-8"))
        self.check_deployment(config["data"]["Caddyfile"], host, redirects=False)

    def check_deployment(self, source, host, *, redirects):
        with tempfile.TemporaryDirectory(prefix="devops-https-") as directory:
            root = Path(directory)
            upstream = ThreadingHTTPServer(("127.0.0.1", 0), Upstream)
            thread = threading.Thread(target=upstream.serve_forever, daemon=True)
            thread.start()
            try:
                self.exercise_proxy(root, source, upstream.server_port, host, redirects)
            finally:
                upstream.shutdown()
                upstream.server_close()
                thread.join(timeout=5)

    def exercise_proxy(self, root, source, upstream_port, host, redirects):
        caddyfile = root / "Caddyfile"
        caddyfile.write_text(source, encoding="utf-8")
        env = {**os.environ, "DOMAIN": host}
        adapted = subprocess.run(
            [CADDY, "adapt", "--config", str(caddyfile), "--adapter", "caddyfile"],
            env=env, capture_output=True, text=True, check=True, timeout=30,
        )
        config = json.loads(adapted.stdout)
        https_port, http_port = free_port(), free_port()
        while https_port == http_port:
            http_port = free_port()
        config["admin"] = {"disabled": True}
        config["storage"] = {"module": "file_system", "root": str(root / "data")}
        config["apps"]["http"].update(http_port=http_port, https_port=https_port)
        for server in config["apps"]["http"]["servers"].values():
            server["listen"] = [f"127.0.0.1:{https_port}"]

        def use_test_upstream(value):
            if isinstance(value, dict):
                if value.get("handler") == "reverse_proxy":
                    value["upstreams"] = [{"dial": f"127.0.0.1:{upstream_port}"}]
                for child in value.values():
                    use_test_upstream(child)
            elif isinstance(value, list):
                for child in value:
                    use_test_upstream(child)

        use_test_upstream(config)
        config_path = root / "caddy.json"
        config_path.write_text(json.dumps(config), encoding="utf-8")
        root_certificate = root / "data/pki/authorities/local/root.crt"
        original_root = None
        for attempt in range(2):
            with (root / f"run-{attempt}.log").open("w") as log:
                process = subprocess.Popen(
                    [CADDY, "run", "--config", str(config_path)], env=env,
                    stdout=log, stderr=log,
                    creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
                )
                try:
                    deadline = time.monotonic() + 20
                    while True:
                        if process.poll() is not None:
                            self.fail("Caddy exited: " + (root / f"run-{attempt}.log").read_text())
                        try:
                            context = ssl.create_default_context(cafile=str(root_certificate))
                            response = self.request(https_port, context, host)
                            break
                        except (OSError, http.client.HTTPException):
                            if time.monotonic() >= deadline:
                                raise
                            time.sleep(0.1)
                    self.assertEqual(response["proto"], "https")
                    self.assertEqual(response["host"], f"{host}:{https_port}")
                    self.assertEqual(response["path"], "/api/health/?probe=1")
                    if host == "localhost":
                        self.check_generic_ip_access(https_port, root_certificate)
                    with self.assertRaises(ssl.SSLCertVerificationError):
                        self.request(https_port, ssl.create_default_context(), host)
                    current_root = root_certificate.read_bytes()
                    if original_root is not None:
                        self.assertEqual(current_root, original_root, "Restart replaced the trusted CA")
                    original_root = current_root
                    if redirects:
                        connection = http.client.HTTPConnection("127.0.0.1", http_port, timeout=3)
                        try:
                            connection.request("GET", "/api/health/", headers={"Host": host})
                            result = connection.getresponse()
                            self.assertEqual(result.status, 308)
                            # Caddy's internal test listener maps to the normal external HTTPS port.
                            self.assertEqual(result.getheader("Location"), f"https://{host}/api/health/")
                        finally:
                            connection.close()
                    else:
                        # The Kubernetes sidecar must leave Nginx's HTTP port alone.
                        with socket.socket() as probe:
                            self.assertNotEqual(probe.connect_ex(("127.0.0.1", http_port)), 0)
                finally:
                    process.terminate()
                    try:
                        process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait(timeout=5)

    def check_generic_ip_access(self, port, root_certificate):
        verified = ssl.create_default_context(cafile=str(root_certificate))
        with self.assertRaises(ssl.SSLCertVerificationError):
            self.request(port, verified, "192.0.2.15")

        # Keep CA verification enabled while modeling a client accepting the name mismatch.
        verified.check_hostname = False
        certificates = []
        for address in ("localhost", "192.0.2.15", "192.0.2.16"):
            with socket.create_connection(("127.0.0.1", port), timeout=3) as raw:
                with verified.wrap_socket(raw, server_hostname=address) as connection:
                    certificates.append(connection.getpeercert(binary_form=True))
            response = self.request(port, verified, address)
            self.assertEqual(response["host"], f"{address}:{port}")
        self.assertEqual(certificates[1:], [certificates[0], certificates[0]])

    def request(self, port, context, host):
        # Model NAT: the transport address differs from the external certificate name.
        # Python omits SNI for IP literals but still verifies the IP SAN.
        with socket.create_connection(("127.0.0.1", port), timeout=3) as raw:
            with context.wrap_socket(raw, server_hostname=host) as connection:
                # The trusted edge must replace a client-supplied forwarded scheme.
                connection.sendall((
                    f"GET /api/health/?probe=1 HTTP/1.1\r\nHost: {host}:{port}\r\n"
                    "X-Forwarded-Proto: http\r\nConnection: close\r\n\r\n"
                ).encode())
                response = http.client.HTTPResponse(connection)
                response.begin()
                self.assertEqual(response.status, 200)
                return json.loads(response.read())


if __name__ == "__main__":
    unittest.main()
