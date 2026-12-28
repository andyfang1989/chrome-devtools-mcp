# Set 4 · TypeScript PR review

You are reviewing four independent changes to Chrome DevTools MCP. All four target `exercise4/base` in this fork. Each PR includes a short product brief, acceptance criteria and a simulated discussion. Treat the implementation and the author's claims as proposals.

## Get started

Use Node.js 24. From a new checkout, run the following commands. If you already have the fork, fetch it with `git fetch origin` and start at the switch command.

```sh
git clone https://github.com/andyfang1989/chrome-devtools-mcp.git
cd chrome-devtools-mcp
git switch exercise4/a-click-coordinates
npm ci --ignore-scripts
git diff origin/exercise4/base...HEAD
npm run practice
npm run practice:format
```

Dependencies are identical across branches. Switch between these branches with a clean working tree.

| PR  | Branch                            | Focused test under tests/utils  |
| --- | --------------------------------- | ------------------------------- |
| A   | `exercise4/a-click-coordinates`   | `clickCoordinates.test.ts`      |
| B   | `exercise4/b-resource-requests`   | `NetworkResourceLoader.test.ts` |
| C   | `exercise4/c-error-normalization` | `errorHandling.test.ts`         |
| D   | `exercise4/d-target-info`         | `TargetInfoReader.test.ts`      |

For one suite, substitute its file in this command.

```sh
node --import ./scripts/practice.ts --import ./tests/setup.ts --test tests/utils/clickCoordinates.test.ts
```

## Interview task

1. Review all four diffs against the shared base. For each, summarize the goal, implementation and affected callers. Write prioritized comments with concrete evidence, impact and a proposed repair where warranted. Give a merge decision.
2. Choose one PR to improve and explain the trade-off behind your choice. Work on that PR's branch in TypeScript. Add tests that protect the intended behavior. Check that the tests can detect the original problem.
3. Rerun the focused suite and formatting, then run `git diff --check`. Commit your changes and push to the same branch on this fork. Update its PR description with your reasoning, validation results and remaining limitations. Leave all PRs open for calibration.

GitHub limits formal self-reviews. Inline comments, PR conversation comments or a separate written review all work. Keep the review and any pushes inside this fork.

## What the checkout includes

The base isolates click parameters, network resource reads and browser target queries behind testable TypeScript modules. Follow their callers in the source tree. The standalone runner loads the TypeScript source directly, using the project's own Zod exports for the click schema. It runs the four utility suites and the existing network policy tests. The format command checks their source and test files. Pass any other changed files to Prettier separately.

The upstream mirror normally lives inside DevTools Frontend. Its full `npm run build`, `npm test`, `npm run check-format` and generation steps depend on that surrounding checkout and Chromium tooling. The focused commands here do not launch Chrome, generate the CLI or perform a full type check. Report which checks actually ran.
