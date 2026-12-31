# How does a program run my project in place of a terminal?

`aikuora dev --stdio` is `aikuora dev` for a program, such as an application with windows. The program
starts it, reads what happens, and sends what the person does. The engine, the project and the rules are
the ones the page `run` explains.

```sh
aikuora dev --stdio
```

Run it in the folder that holds `aikuora/`. `--connect` works here too.

## How they speak

Both sides write [JSON-RPC 2.0](https://www.jsonrpc.org/specification): one message per line, in UTF-8,
of at most 1 MiB. The program writes to the command's standard input and reads its standard output, where
there is nothing else. Standard error has words for a person who looks for a problem.

The program sends **requests**, each with an `id` of its own. The command answers each with a `result` or
an `error`. What happens in the project comes as **notifications**, which have no `id` and need no answer.

Every field of every message is in one file, a JSON Schema: `command.schema.json`. It comes with each
[release of `aikuora`](https://github.com/aikuora/kit/releases).

## Start: say which version you speak

The first request is `initialize`, with the versions of these messages that your program knows. Today
there is one, `1`. Nothing starts before the answer.

```text
> {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"versions":[1]}}
< {"jsonrpc":"2.0","id":1,"result":{"version":1,"command":"0.4.0"}}
```

If neither knows a version of the other, the error has the code `-32001`, and its `data` says the versions
of each. Then tell the person which one to update.

Within a version, messages only grow. Ignore a notification, a state or a field that you do not know.

## What your program can ask

| Method | Params | What it does | Result |
|---|---|---|---|
| `say` | `text`, and `agent` if you want | Sends a message to the agent. With `agent`, it starts a new conversation with that one | `session` |
| `answer` | `question`, `approve`, and `taken_out` for a list of calls | Answers a question that waits | `approved` |
| `key` | `name`, `key` | Sets a real key, as `aikuora keys set` does | `goes`: where its calls go now |
| `offer` | none | Sends again every question that waits | `questions`: their ids |
| `stop` | none | Stops the engine and keeps its data | Empty, once it stopped |

`key` can take a minute: a run that goes on ends first.

When your program ends, the command's input ends, and the engine stops too. It also stops if your program leaves 64 MiB of messages unread.

## What your program is told

| Method | What it tells |
|---|---|
| `engine` | The engine is `downloading`, `starting`, `running`, `stopping`, `stopped` or `failed` |
| `deploy` | Your project is `started`, `deployed`, `refused` or `failed`. When it deployed, `declares` has its agents, tools, connectors and models. When it failed, `output` is what the build printed, and `file` is the file to open. When it failed after your project was sent, the same version may still come to be `deployed` or `refused`, and is then told |
| `agent` | Who the messages go to, in `name`. `answers` says what answers for each agent now: `test_model`, `real_model`, or `unknown` while no call can leave the engine, a new version that changes it is made ready, or it is not known which version runs. Take any other value as `unknown`. The message is sent again when that changes, as after a key is set, and `name` may then be the same: the conversation goes on |
| `question` | Something waits for the person. Its `kind` is `changes`, what a version may newly do, `call`, one write, or `calls`, many writes that are answered once |
| `settled` | A question no longer waits. Take it off the screen |
| `clear` | The version runs, and none of its changes waits |
| `needs_person` | A coding agent started this run, so nobody here can answer |
| `held` | A write is not offered, because where it would go is not known now |
| `step` | A message, an answer, a tool or anything else that happened in a conversation. An `answer` that is a screen has it in `tree`, beside its whole text; `tree_refused` says that the engine refused one. `own` is `false` when an app started it |
| `approval` | A write that waited in an app was answered there |
| `conversation` | A real model answers now, so the next message starts a new conversation |
| `program` | An app or a test system is `ready` at its `address`, `ended` or `failed` |
| `printed` | What an app, a test system or `docker`, on the first download, printed, piece by piece |
| `key_needed` | A key has to be entered again |
| `trouble` | Something else failed, and the run goes on |

## Let the person decide

Show a question whole, and send `answer` only when the person chose. Show three things: what is sent, to
which host, and where it goes from here, which is in `goes`.
If a write that waits would go somewhere else, as after a key is set, it is asked again with a new `id`,
and `settled` names the old one. An answer to the old one is refused.

**A question of kind `calls` is a list.** `calls` has each call with its `id`, in the order they leave.
Show them all, let the person take some out, and send the ids of those in `taken_out`:

```text
> {"jsonrpc":"2.0","id":7,"method":"answer","params":{"question":"…","approve":true,"taken_out":["write-2"]}}
< {"jsonrpc":"2.0","id":7,"result":{"approved":true}}
```

- **To approve, always send `taken_out`,** even empty. Without it the answer is refused, and the question
  goes on waiting. So a program that does not know lists never approves one.
- To reject, `taken_out` is not needed. None of its calls is sent, and the script that asked for them ends.
- If every call is taken out, the list is rejected, and `approved` is `false`.
- `number` and `of` say which list this is, when there are several. `total_count` counts the calls of all of
  them. Each list is a question of its own, and its calls leave as soon as it is approved. When one is
  rejected, those that still wait are cancelled, and `settled` names each.
- If the list is asked again with a new `id`, its calls keep theirs. So you can keep what the person took
  out.

Only a person answers and enters keys. If a coding agent started the command, `initialize` answers with
`agent`, and `answer` and `key` are refused with the code `-32003`. The question goes on waiting.

A key travels only in its request. Do not write it in a log or in a file of yours.

## A whole program

[`tools/application/main.ts`](https://github.com/aikuora/kit/blob/main/tools/application/main.ts) is one,
in 65 lines of Node. It prints each notification, and sends what you type. For a list of calls,
`y write-2` approves it without that call.

## When something fails

`…` stands for something of yours. Each error has a `code` and a `message`.

| Code | What you read | What to do |
|---|---|---|
| `-32700` | `this is not JSON` | Write each message whole, in one line |
| `-32600` | `this is not a JSON-RPC 2.0 request` | Check `jsonrpc`, `id` and `method` |
| `-32601` | `there is no such method` | Use one of the methods above |
| `-32602` | `the params do not fit …` | Compare them with the schema |
| `-32000` | What failed, in words | Show it to the person |
| `-32001` | `this program was made for a mode …` | Update the one it names |
| `-32002` | `the first request is initialize` | Send `initialize` first, and once |
| `-32003` | `only a person answers and enters keys` | Start the command from a program that the person opened |
| `-32004` | `no question with this id waits for an answer` | Take it off the screen, or send `offer` |

| What you read | What to do |
|---|---|
| `the run ended before this was done` | The engine stopped. Start the command again |
