# Amiach Website

Next.js 16 (App Router) marketing site for Amiach Technologies, deployed on **Dokploy** with **Nixpacks**.

## Toolchain (pinned)

| Tool    | Version | Where it is pinned                                   |
| ------- | ------- | ---------------------------------------------------- |
| Node.js | 22.x    | `.nvmrc`, `package.json#engines`, `nixpacks.toml`    |
| pnpm    | 9.15.9  | `package.json#packageManager` (used via Corepack)    |

**pnpm is the only package manager for this repo.** `pnpm-lock.yaml` is the single source of truth.
Do not commit `package-lock.json`, `yarn.lock` or `bun.lock` (they are git-ignored). Nixpacks picks the
package manager from whichever lockfile is present, so a second or stale lockfile breaks production builds.

```bash
corepack enable          # once per machine; makes `pnpm` resolve to the pinned 9.15.9
pnpm install
pnpm dev                 # http://localhost:3000
```

## Scripts

| Command             | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| `pnpm dev`          | Development server                                        |
| `pnpm build`        | Production build                                          |
| `pnpm start`        | Production server on `0.0.0.0:$PORT` (default `3000`)     |
| `pnpm lint`         | ESLint (`eslint .`)                                        |
| `pnpm typecheck`    | TypeScript (`tsc --noEmit`)                               |

## Environment variables

See `.env.example`. Copy it to `.env.local` for local development.

| Variable                           | Needed at       | Notes                                                                 |
| ---------------------------------- | --------------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` | **build time**  | Contact form key. `NEXT_PUBLIC_*` values are inlined by `next build`, so changing it needs a rebuild/redeploy. |
| `PORT`                             | runtime         | Optional. Defaults to `3000`. Must match the container port in Dokploy. |

## Updating dependencies (the workflow that keeps deploys green)

1. Change versions **with pnpm**, never by hand-editing `package.json` alone:
   ```bash
   pnpm add next@<version> && pnpm add -D eslint-config-next@<same version>
   # or: pnpm update <pkg>
   ```
   Keep `next` and `eslint-config-next` on the same version.
2. Commit `package.json` **and** `pnpm-lock.yaml` together, in the same commit.
3. Verify locally exactly as CI and Nixpacks will:
   ```bash
   pnpm install --frozen-lockfile
   pnpm typecheck
   pnpm lint
   pnpm build
   ```
4. Open a PR. The **CI** workflow (`.github/workflows/ci.yml`) runs the same steps on Node 22 + pnpm 9.15.9
   and fails on an out-of-date lockfile (`ERR_PNPM_OUTDATED_LOCKFILE`) before it reaches Dokploy.

Never "fix" a lockfile error by switching to `--no-frozen-lockfile` in the build. Regenerate the lockfile with `pnpm install` and commit it.

## Deploying on Dokploy (Nixpacks)

Build configuration lives in `nixpacks.toml`:

- Provider: Node, Node.js 22.
- Install: Nixpacks default, `corepack enable && pnpm i --frozen-lockfile` (Corepack activates the pnpm version from `packageManager`).
- Build: `pnpm run build`.
- Start: `pnpm run start` → `next start --hostname 0.0.0.0` (listens on `$PORT`, default `3000`).

Dokploy application settings:

1. **General → Build Type:** `Nixpacks`. Source: this repo, branch `main`, build path `/`.
2. **Environment:** set `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` (available during the build). Optionally `PORT=3000`.
3. **Domains:** container port **3000** (or whatever `PORT` is set to).
4. **Deploy.** In the build log confirm `pnpm i --frozen-lockfile` succeeds and the `next build` route table prints.

`.dockerignore` keeps local artefacts (`node_modules`, `.next`, `.env*`, tooling state) out of the image build context.

### Known, harmless build warning

`UndefinedVar: Usage of undefined variable '$NIXPACKS_PATH'` is a BuildKit lint warning about the Dockerfile that
Nixpacks generates itself (`ENV NIXPACKS_PATH=...:$NIXPACKS_PATH` on first use). It does not affect the build or the
runtime `PATH`, and there is no supported Nixpacks setting that removes it. Ignore it.
