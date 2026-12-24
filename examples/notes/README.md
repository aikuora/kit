# notes

An agent that keeps a user's notes. It may add a note, a write whose text travels as a declared
fact, the value the approval shows, so the write waits for a person to approve it; and it may list
the notes, a read that runs at once.

## What it holds

| Path | What it is |
|---|---|
| `aikuora/connectors/notes.ts` | The notes API: `create` (`POST /notes`, a write whose `text` is a fact in the body) and `list` (`GET /notes`, a read) |
| `aikuora/tools/add-note.ts` | `add_note`, which takes `{text}` and creates that note |
| `aikuora/tools/list-notes.ts` | `list_notes`, which takes nothing and answers the text of every note |
| `aikuora/providers/anthropic.ts` | The model provider `anthropic`, of the kind `anthropic` (the Messages API), whose key a project admin enters through a governance client |
| `aikuora/models/standard.ts` | The model `standard`: Claude Opus 5.5 (`claude-opus-5-5`) on that provider |
| `aikuora/agents/assistant.ts` | The agent `assistant`, on `standard`, which may use `add_note` and `list_notes` |
| `aikuora/index.ts` | The project: both tools and the agent |
| `apps/web/src/` | The web app's pages: its entry page and routes, with TanStack Router, and its screens, React components drawn with `@aikuora/ui`'s pieces (the chat's `ChatMessage`, `AgentTurn`, `Working` and `Composer`, and the `ApprovalCard`) from what they are given: signing in, signed out, after a sign-in that failed, or with the provider out of reach; the chat with the assistant, empty, answered, working, or unable to reach it; and each write it asks for, drawn in the chat from the platform's tree of its exact effect by `@aikuora/client/react`'s `Tree`, opening on the question and the values that leave, with the tool, the method and the address folded under "Details", waiting, being approved or rejected, approved, rejected, expired, failed once approved, or cancelled. Every text in them is drawn as text, never as markup. The pages reach only the app's own server and hold no token |
| `apps/web/server/` | The web app's server, on `node:http`: it serves the built pages under a strict content security policy with Trusted Types, signs the end user in at the provider, keeps their tokens in its own session, talks to the platform for them through `@aikuora/client`, relays their session's events to the page, and reads and answers, as them, the approvals of the writes the agent asks for |
| `systems/notes/` | The test system: the notes API the connector calls while the project is tried, on `node:http` with no dependency, which keeps the notes in memory |

`aikuora init -T notes` copies `aikuora/`, `apps/` and `systems/`.

## The web app

An end user signs in at the project's OIDC provider, chats with the agent `assistant` and signs
out. The app's server signs them in with the authorization code flow, PKCE and its own client
secret (oauth4webapi), asking for `openid`, `email`, which the page shows, and `offline_access`,
and keeps their ID and refresh tokens in its memory, behind an HttpOnly cookie that holds only the
session's id. It trades the ID token for a platform token at the project's token exchange, with
the secret a governance client showed the project admin when they added the app; it trades again a minute before that token expires, renewing the ID token first
with the refresh token when that one is about to expire too. Every platform call carries that
token, and the browser's `EventSource` reaches the session's events through the app's server,
which reads the platform's stream with it. Signing out revokes every platform token of the person
and ends the session. A sign-in the provider refused, or that came back without its pending
sign-in, ends on a page that says it failed, and one that found the provider out of reach on a
page that says so; both offer to try again.

Each write the agent asks for waits in the chat, where it asked, as a card drawn from the
platform's own tree of its exact effect: the question, the values that leave, the developers'
words, the tool, the method and the address under "Details", and Approve and Reject. The person
answers it through the app's server, which names the approval, the action node and the tree's
version, so only the effect they were shown is approved; after a reload the page reads where each
approval stands from its route, with the tree's version an answer names. The card then says
approved, with the agent's answer after it; rejected, with nothing sent, the agent saying so;
expired with no answer; failed, when the call failed once approved; or cancelled, when its access
was revoked before anyone answered.

A project admin adds the app through a governance client, by its client id at the provider, and is
shown its secret once; that secret goes in the setting `AIKUORA_APP_SECRET` of the app's server, and
never in the app's code or its pages. The server reads its settings once, when it starts, so a new
secret needs a restart:

| Setting | What it is |
|---|---|
| `AIKUORA_PLATFORM` | The platform's address |
| `AIKUORA_PROJECT` | The project's id |
| `AIKUORA_ISSUER` | The provider's issuer: https, or http only on this machine. The sign-in button names its host |
| `AIKUORA_CLIENT_ID` | The app's client id at the provider, whose redirect address is the app's address followed by `/callback` |
| `AIKUORA_CLIENT_SECRET` | The app's client secret at the provider |
| `AIKUORA_APP_SECRET` | The secret the project admin was shown |
| `PORT` | The port it listens on, `8080` when not set |
| `HOST` | Optional: the address it listens at, as `127.0.0.1` for this machine alone; every one when not set |
| `NOTES_ADDRESS` | Optional, the app's own: its address as a browser reaches it, https, or http only on this machine. `http://localhost:<PORT>` when not set, so a hosted app sets it |

With Node 22.18 or later, from `apps/web/`, one command builds the pages and starts the server:

```sh
pnpm install
pnpm run dev
```

A hosted app runs the two apart, `pnpm run build` and then `pnpm run start`.

`pnpm run test` runs the server's and the pages' tests.

## The test system

`systems/notes/` is the notes API: `POST /notes` with `{"text": ...}` keeps a note and `GET /notes`
lists them, each only with its key as the bearer credential. It holds them in memory, so they are
gone when it stops. Its settings are `NOTES_API_KEY`, the key it accepts, which it does not start
without; `PORT`, `8081` when not set; and `HOST`, `127.0.0.1` when not set, so only this machine
reaches it. With Node 22.18 or later and nothing to install, from `systems/notes/`:

```sh
NOTES_API_KEY=<any key> pnpm run dev
```

## How to run it

Deploy the project and govern it as for any project: `aikuora projects create`, then
`aikuora deploy` in the folder that holds `aikuora/`, which prints the changes that wait for a
project admin and `+ provider anthropic, kind anthropic (needs a key)`. Through a governance client,
the project admin approves the version's changes, enters the notes API's key and enters the key of
the provider `anthropic`. The project's id is the one `aikuora projects create` printed, also kept
in `aikuora/.aikuora/project.json`.

## On this repository's engine

From the repository's root, `cargo build -p cli` builds `aikuora` as `target/debug/aikuora`, and
`moon run engine:up` starts the engine this repository is tested against and prints the platform's
address, how to sign in, the notes API's key and a model provider's key to enter through a
governance client. After `aikuora login --operator <platform>`, from this folder, which
holds `aikuora/`:

```sh
aikuora projects create notes --oidc <issuer> --client-id aikuora-console
aikuora deploy
```

The engine serves no page, and this repository holds no governance client, the app a project admin
approves a version and enters its keys through: `aikuora deploy`'s answer says what waits for a
project admin. Nor does the engine run this web app: `moon run repo:notes-web-test` runs its tests,
`moon run repo:notes-web-build` builds its pages, and `moon run repo:notes-system-test` runs the
test system's tests.
