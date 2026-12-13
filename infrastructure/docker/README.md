# Optional Dedicated Engine Isolation

By default, Stockfish and Pikafish execute as bounded child OS processes inside the non-root `app` container (`ENGINE_MAX_CONCURRENT=1`, `ENGINE_THREADS=1`, `ENGINE_HASH_MB=32`).

If traffic grows beyond a single host or stricter cgroup isolation is required for analysis jobs, this directory will house the optional dedicated engine worker `Dockerfile.engine` and compose overlay profile introduced in Phase 3/7.
