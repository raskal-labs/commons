# Commons contract runner — GameCube

Use /lab/commons-codex-20261202-run/codex-commons exec "Execute the issued contract..." on GameCube.
The host-owned launcher selects a named Codex permission profile rather than unrestricted execution. The current isolated review checkout and its Git metadata are writable; root filesystem reads are denied except minimal runtime paths and explicitly granted Codex executable and Godot tools. The network proxy is enabled with only loopback literals allowlisted. Production paths, authentication files and other project workspaces are not granted. No push, deployment or production access is authorized by this runner.

For disposable local server tests, explicitly set NO_PROXY=127.0.0.1,localhost,::1 and no_proxy to the same value. The default proxy environment otherwise intercepts Node fetch calls to the test server. Use a fresh temporary directory for TMPDIR and COMMONS_WEB_ROOT. The installed dependencies are available in the clone; package downloads remain outside this profile. For Godot exports copy the existing matching template to disposable XDG_DATA_HOME; Godot 4.7.2 is on the runner PATH.

Sandbox probe on 2026-12-02: 10/10 npm tests passed with the loopback proxy exclusion; Git index update succeeded; live history and auth file unreadable and live checkout unwritable; Godot version confirmed. Retain independent verification of receipts even when the agent can commit and run tests itself.
