# qiaojin npm release test

This public rehearsal repository contains a package and one scoped dependency:

- `qiaojin-release-test`
- `@qiaojin-release/protocol`

`build-candidate.yml` builds the demo and packs the two `dist/` directories. `publish-ng.yml` only downloads the accepted GitHub Release assets, shows the exact preview, waits for the `npm-production` approval, and publishes through GitHub OIDC.

The default `main` branch keeps only the manual-dispatch entry workflow. The complete workflow runs from the `npm` branch.
