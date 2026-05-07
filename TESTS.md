# Tests

Run all checks:

```bash
npm run lint
npm test
```

## Automated Tests

- `tests/audit-engine.test.cjs` - downgrades Claude Team when the team is below the five-seat minimum.
- `tests/audit-engine.test.cjs` - refuses to manufacture savings for an already-efficient ChatGPT Plus stack.
- `tests/audit-engine.test.cjs` - routes Anthropic API Opus usage to Haiku for routine data workloads.
- `tests/audit-engine.test.cjs` - moves a small Cursor Business team down to Cursor Pro.
- `tests/audit-engine.test.cjs` - marks high-savings enterprise cleanup as Credex eligible.
- `tests/audit-engine.test.cjs` - catches overlapping coding assistants when per-developer AI spend is too high.

The test runner uses the TypeScript compiler API in-process because this Windows sandbox blocks spawned esbuild workers. CI still runs the same `npm test` command.
