# Domain Docs

Single-context repo: one glossary, `CONTEXT.md`, and one set of decisions, `docs/adr/`.

## Before exploring

Read `CONTEXT.md`, and the ADRs that touch the area you're about to work in.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `CONTEXT.md`, and steer clear of the synonyms it lists under _Avoid_.

If the concept you need isn't in the glossary, either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (token flow is two layers), but worth reopening because…_
