# DevOps Captain integration

The integrated desktop is named Fierfly. Workspace packages, routes, environment variables and data directories use `fierfly` / `FIERFLY`. Upstream source and documentation URLs retain their original addresses.

Source: https://github.com/abhee235/headlessos

Pinned revision: `88d747c1202d2502d7337069fca5e6564b62c2af` (MIT). The original LICENSE and third-party asset license files are retained. This directory vendors the client, server, shared schemas and upstream documentation; Electron packaging is not included.

Local modifications: platform session/inventory bootstrap, namespaced HTTP and WebSocket URLs, user-scoped sessions and wallpapers, disabled AI applications, internal-only Fastify entry point, Vite deployment base, workspace scripts, and boundary tests. The original server entry point is retained as reference and is not used in Captain.

The platform backend owns the runtime lifecycle; no separate server command is required. Platform Vite mounts the client in middleware mode on the same port. `captain:start` is retained only for standalone diagnostics. Use `npm run captain:build` for the browser client. Run server checks with `npm run build --workspace=server` and boundary tests with `npm run test:server -- tests/captain/bridge.test.ts`.

See ../../docs/host-desktop.md for setup, deployment, security boundaries and known limitations.
