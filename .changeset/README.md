# Changesets

Each change to the published package gets a changeset: a short Markdown file that says which version bump it needs (patch, minor or major) and one line for the changelog.

```sh
bun run changeset
```

To release, from a clean `main`:

```sh
bun run version   # applies the changesets: bumps package.json and writes CHANGELOG.md
git commit -am "Release vX.Y.Z"
bun run release   # checks, builds, packs and tests the tarball, then publishes to npm
git push --follow-tags
```

`changeset publish` runs `npm publish`, which asks for your npm two-factor approval. There is no CI release: every release runs from this machine.
