# protocol

The sealed credential format, the one wire type of the engine's that `cli` writes, so `cli` and
the engine's `vault`, which opens what it seals, cannot drift apart. It is a crate of `cli`, not a
unit, holding only the sealed format of the engine's own `protocol`. It serves flow 2, deploying a
project, where `aikuora projects create` seals each OIDC client secret.

## How it works

```mermaid
flowchart LR
  schema["contracts/engine/sealed.schema.json: the engine's published schema"]
  protocol["protocol: Sealed and sealed_info"]
  cli["cli: its sealer adapter"]
  protocol -- "generates exactly, and reads every example of" --> schema
  cli -- "writes a sealed secret with" --> protocol
```

**protocol** owns nothing. `Sealed` is the sealed credential format,
`{format, key, ticket, kind, enc, ciphertext}` with its bytes in unpadded base64url, of at most
`SEALED_MAX_BYTES`, where `kind` is present only on a model key; it reads only those fields and
refuses any other, and its JSON Schema is generated with schemars, as the engine generates the one
it publishes. `SEALED_FORMAT` is the format's version. `sealed_info` gives the HPKE `info` a
credential is sealed and opened with: the canonical JSON of
`{format, kind, name, project, purpose, ticket}`, keys sorted, without whitespace, `kind` only for
a model key. The AAD is empty. `Purpose` names what a sealed credential is for: `connector`,
`oidc-client` or `model`; `ProviderKind` names a model provider's API, `anthropic` or `openai`.
Interface: `Sealed`, `sealed_info`, `Purpose`, `ProviderKind`, `SEALED_FORMAT` and
`SEALED_MAX_BYTES`.

## Contracts

The published [sealed credential](../../contracts/engine/sealed.schema.json) format, which the engine
provides. Its contract tests, in `tests/sealed.rs`, check that `Sealed` generates the copy's schema
exactly, but for the version the engine sets, and reads and writes each of its examples unchanged,
which the schema accepts while it refuses a field it does not name.

## Use cases

```mermaid
sequenceDiagram
  participant C as cli
  participant P as protocol
  participant V as vault, in the engine
  C->>P: sealed_info(project, oidc-client, issuer, None, ticket)
  P-->>C: the info, as canonical JSON
  C->>C: seal the secret with HPKE and the info
  C->>V: a Sealed, through the platform
  V->>V: open it with the same info
```
