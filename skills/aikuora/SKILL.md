---
name: aikuora
description: Builds, runs and fixes projects on Aikuora, with its command `aikuora` and its packages @aikuora/sdk and @aikuora/client. Use it to give an AI agent tools that call other systems, to have a person approve each write before it is sent, to connect an app to such an agent, or whenever a folder holds `aikuora/` or the user names Aikuora.
license: Apache-2.0
metadata:
  source: https://github.com/aikuora/kit
---

# Build on Aikuora

Aikuora runs AI agents that act on other systems. Each write waits until a person approves exactly
what will be sent.

## Read before you write

You do not know Aikuora from memory. It is new, and it changes. Its guide comes with the version that
is installed, so read it there:

```sh
aikuora docs
aikuora docs start
```

The first line lists the pages. The second prints one. Neither needs the network.

| To do this | Read |
|---|---|
| Start from an empty folder, or know what Aikuora cannot do yet | `aikuora docs start` |
| Run the project, try it, connect a system, or read what the command shows | `aikuora docs run` |
| Write a program that runs the project in place of a terminal | `aikuora docs application` |
| Write a connector or a tool | `aikuora docs project` |
| Write an agent, or choose its model | `aikuora docs agents` |
| Connect an app: sign a person in, show a write that waits | `aikuora docs app` |

- `aikuora docs project`, `agents` and `app` appear only once their packages are installed: the first two
  after `aikuora init` and `pnpm install` in `aikuora/`, `app` after `pnpm add @aikuora/client` in the app's
  folder, such as `apps/web`.
- Read the page before you write the code it describes.
- If the page and your memory disagree, the page is right.
- If an option, a name or a field is on no page, it does not exist. Do not invent it.

If the shell cannot find `aikuora`, or it does not know `docs`, it is missing or old. This line installs
it, on macOS and Linux. Show it to the user before you run it:

<!-- x-release-please-start-version -->

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/aikuora/kit/releases/download/cli-v0.5.0/aikuora-installer.sh | sh
```

<!-- x-release-please-end -->

## Work in this order

1. Read `start`. Begin from the project it copies, not from an empty file.
2. Change one thing. Save.
3. Read what happened, before you change the next thing. The run is in the user's terminal, which you
   cannot see. It keeps the same text in `aikuora/.aikuora/dev/output/dev.log`.
4. Try it with the test model. It needs no key and costs nothing.
5. Say what works, and what waits for the user.

## What only the user does

Aikuora's promise is that a person approves each write. You are not that person.

- **They run `aikuora dev`**, in a terminal of their own, and leave it open. It takes answers only
  there. If it is not running, ask them to start it.
- **They answer every approval**, of a version's changes and of a write. Never answer one, not with a
  script, a pipe or a terminal you open. Tell them what waits, and stop until they answer.
- **They sign in.** Never sign in as them, in a terminal or in an app.
- **They enter each key**, with `aikuora keys set`. Never ask for a key in the chat. Never read one,
  and never write one in a file.
- **They order a deploy** to a real project.

If they reject something, ask what they want instead. Do not send it again.

## When something fails

1. Read the whole message.
2. Look for it at the end of the page about what you were doing. Each page lists its errors, and what
   to do about each.
3. If it is not there, show the message to the user. Do not guess around it.
