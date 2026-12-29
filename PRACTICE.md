# Set 6 · TypeScript PR review

Four independent proposals target `exercise6/base` in this fork. Each PR includes a product brief, acceptance criteria, a simulated discussion and a small test change. Review them in any order and choose one to improve. Leave the PRs open for calibration.

## Start here

Use Node.js 24. If you have the fork already, save your current work, run `git fetch origin` and start at the switch command.

```sh
git clone https://github.com/andyfang1989/chrome-devtools-mcp.git
cd chrome-devtools-mcp
git switch exercise6/a-click-coordinates
npm ci --ignore-scripts
git diff origin/exercise6/base...HEAD
npm run practice
```

Install once for the set. Use `git switch` with the branch names below.

| PR  | Branch                          | Focused suite                            |
| --- | ------------------------------- | ---------------------------------------- |
| A   | `exercise6/a-click-coordinates` | `tests/utils/clickAt.test.ts`            |
| B   | `exercise6/b-script-urls`       | `tests/utils/resolveScriptUrls.test.ts`  |
| C   | `exercise6/c-resource-types`    | `tests/utils/resourceType.test.ts`       |
| D   | `exercise6/d-extension-list`    | `tests/utils/ExtensionInventory.test.ts` |

To run just one suite, substitute its path in this command.

```sh
node --import ./tests/setup.ts --import ./scripts/practice.ts --test tests/utils/clickAt.test.ts
```

## Interview tasks

1. For each PR, explain the problem, implementation and affected callers. Give your merge decision. For each blocker, show a reproducible input or sequence, explain the user impact and propose a concrete repair.
2. Pick one PR to improve. Explain why you chose it over the strongest alternative. Add the smallest regression test that demonstrates the problem, confirm it fails and implement your fix in TypeScript on the selected branch.
3. Run the checks below and inspect your changes. Push your commit to that PR's branch in this fork. Update the PR description with your reasoning, test results, trade-offs and remaining limitations.

```sh
npm run practice
npm run practice:types
npm run practice:format
git diff --check
git diff origin/exercise6/base
```

You may use an AI assistant. Be ready to trace a failing example and defend your fix. If GitHub restricts self-reviews, use inline or conversation comments. You can also share your notes directly.

## What the checks cover

The upstream build runs inside DevTools Frontend. This exercise base isolates click dispatch, script URL resolution and extension lookup behind small helpers used by the original callers. It also runs the resource-type tests with a local request fixture. Node loads the TypeScript sources directly without launching Chrome.

The practice suite runs the four test files above. The type and formatting checks cover those files and their four implementation files. The type check uses the repository's compiler options with strict checking and reports diagnostics only for the selected files. If you change other files, check those separately. The full build, integration tests and upstream lint checks require the surrounding DevTools checkout and Chromium tooling.
