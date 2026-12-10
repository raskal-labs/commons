# Genesis Garden server handoff check

Use this read-only check to verify the five public files from `Commons-Genesis-Garden-Server-Export-1.zip` after staging them on your server. It checks the final Garden directory URL, response media types and release hashes. It follows no redirects, so a redirect to a sign-in page or another origin is reported rather than treated as a Garden response. Gzip responses are verified after decompression.

Run from a machine with Python 3 and authorized access to the staging route. Use the final directory URL including the trailing slash. Exit status 0 means all five files matched. Exit status 1 means at least one check failed.

```sh
python3 check-garden-release.py https://your-server.example/garden/
```

This checks static delivery. Browser rendering, mobile input and frame timing are separate checks. This release remains single-player. The Forward+ project, source archives and screenshots belong outside the public web root.

The automated test uses the original verified server export and only serves it on localhost. It checks a nested staging path with and without gzip, and reproduces stale scene bytes, the wrong WebAssembly MIME type, a missing worklet and a redirect.

```sh
python3 test-local-faults.py /path/to/Commons-Genesis-Garden-Server-Export-1.zip
```
