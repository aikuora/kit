# What can I do while my project runs?

`aikuora dev` runs your project on your computer. You type in its terminal. It shows everything that
happens, and asks you before anything is written.

Run it in the folder that holds `aikuora/`:

```sh
aikuora dev
```

## What it does

1. It starts the engine, in Docker.
2. It builds and deploys your project. If nothing changed since the last time, it goes on with the version it had.
3. It shows what the project may newly do, and asks you.
4. It takes your messages to the agent.

After that, **each save deploys**. A change that does not build changes nothing: you see the error, and
the version before goes on.

## What you type

| You type | What happens |
|---|---|
| A message | It goes to the agent |
| `/save {"text": "Hello"}` | With no key, calls the tool `save` with that input |
| `/approve` | Shows again what waits for your approval |
| `/agent` | Lists the agents |
| `/agent planner` | Talks to the agent `planner` |
| `/help` | Shows these commands |
| Ctrl-C | Stops everything. Your data stays |

With no key, a **test model** answers. It does not think. It is there so you can try your tools. The
page `agents` says what it does, and how to use a real model.

## It asks three kinds of question

**What a version may do.** It asks when your code can do something new.

```text
Version 2 runs. Until you approve this, it may not:

  The tool save wants to write to records.example.
    It will send: author (new), text
    The call: POST /records, with author and text in the body (records.create)
    It needs no key here.
    Approved until now: POST /records to records.example, with text in the body

Approve these changes? [y/N]
```

`(new)` marks what you had not approved. Say no, and any tool that needs it is refused. Everything
approved before goes on.

**One write.** It asks every time.

```text
waits: POST /records {"text":"Hello"} (host records.example)
       Saves a record with the given text
If you approve it, it goes to a stand-in system, never to records.example.
Approve this call? [y/N]
```

Read three things: what is sent, to which host, and where it goes from here. The line in the middle is
only what the tool says of itself.

`y` approves. `n`, or only Enter, rejects. A rejected call is never sent.

**Many writes at once.** A script may ask for up to 200 calls of one tool together. You see each call
whole, with a number, and answer once.

```text
waits: one list of 3 calls (host records.example)
       Saves a record with the given text
    1. POST /records {"text":"first"}
    2. POST /records {"text":"second"}
    3. POST /records {"text":"third"}
If you approve them, they go to a stand-in system, never to records.example.
Approve these 3 calls? A number, such as 2 or 5-7, takes calls out. [y/N] 2
Approve 2 of these 3 calls, without 2? A number takes one out or puts it back. [y/N] y
```

- A number takes that call out. The same number puts it back.
- `y` approves the calls that are left. They leave one after another.
- `n`, or only Enter, rejects them all, and the script ends.

When the calls do not fit in one list, there are several, such as `list 1 of 3`. Each one has its own
question, which says its number. The calls of a list leave as soon as you approve it, even while another
list waits. Reject one, and the lists that still wait are cancelled too.

**Only a person should answer.** With no terminal, or when a coding agent says it started the run, the
question waits and nothing is sent.

This prevents accidents. It is not a wall: a program on your machine can open a terminal of its own, hide
what it is, or sign in as you. Do not set a real key while an agent works alone.

A program, such as an application with windows, can take the terminal's place: `aikuora docs application`
says how.

## Work with a coding agent

You keep `aikuora dev` open in a terminal of yours. The agent edits the files. Each save deploys, and
you answer what is asked.

The agent cannot see your terminal. It reads the same text in this file:

```text
aikuora/.aikuora/dev/output/dev.log
```

The file is new each time `aikuora dev` starts, and only you can read it. It holds what was typed and
what was sent, and never a key.

`aikuora init` also leaves a file named `AGENTS.md`. Coding agents read it first, and it sends them to
this guide.

## Where a call goes

Nothing reaches a real system until you want it to. For each connector, the first line that fits
decides:

| When | The call goes to |
|---|---|
| You gave `--connect` | Your own server |
| You entered its key | The real host |
| There is a folder `systems/<connector>/` | Your test system, in that folder |
| None of those | The stand-in system, which answers yes to every call |

The question always says which one.

### Use a server of mine

You have a server at port 4000, and a connector named `records`:

```sh
aikuora dev --connect records=http://localhost:4000
```

Repeat `--connect` for each connector. It works only with servers on this computer.

### Keep a test system beside the project

Make the folder `systems/records/`, with a `package.json` that has a `dev` script. `aikuora dev`
starts it. It must listen on `HOST` and `PORT`, which it reads from its environment. Each call
brings the test key, which is in `RECORDS_API_KEY`.

`aikuora init -T notes` makes a project that has one.

### Use the real system, or a real model

Leave `aikuora dev` running. In another terminal, in the same folder:

```sh
aikuora keys set records
```

Approve nothing in your app until the command ends: a write you approve meanwhile may go to the real
host. The same goes for one you approved just before, if your app asked for it with `toolCalls.request`.

It asks for the key, and does not show it. From then on, calls to `records` go to the real host. For a
model, give the kind of its provider: `aikuora keys set anthropic`, or `aikuora keys set openai`.

**A real key can write real data, and cost money.** Only a person should enter it. Never put one in
your code or in a chat.

## Add an app

Put your app in `apps/web/`, with a `package.json` that has a `dev` script. `aikuora dev` starts it with
its settings, and tells you its address. The page `app` shows a whole one.

If you start your app yourself, ask for its settings. Leave `aikuora dev` running, and in another
terminal:

```sh
aikuora apps add http://localhost:3000
```

It writes them to a file that only you can read, and says where. They are secrets: do not copy them
into your code.

A write that an app asks for is approved in the app. Here you only see it, on lines that start with
`[app session …]`.

## Start again from nothing

```sh
aikuora dev --reset
```

This removes the engine of this project, with its conversations, its approvals and its keys. Your code
stays. Do it also before you move the folder to another place.

## Every other command

You do not need these to work on your computer. They are for an **engine you run yourself**, which other
people use.

| Command | What it does |
|---|---|
| `aikuora init --template` | Lists the projects you can start from |
| `aikuora docs <page>` | Prints a page of this guide |
| `aikuora login --operator <address>` | Signs you in to an engine, as the person who runs it |
| `aikuora logout --operator <address>` | Forgets that sign-in |
| `aikuora projects create <name> --oidc <issuer> --client-id <id>` | Makes a project there. `--oidc` is where its people sign in |
| `aikuora deploy` | Sends your project there. A project admin approves what it may do |
| `aikuora sessions --limit 20` | Lists the last conversations |
| `aikuora trace <session>` | Shows the steps of one, without its texts |

The last four use the engine you signed in to. Two options change that:

- `--platform` gives another engine: `aikuora projects create <name> --platform <address>`,
  `aikuora deploy --platform <address>`, `aikuora sessions --platform <address>` and
  `aikuora trace <session> --platform <address>`.
- `--project` gives another project's id: `aikuora deploy --project <id>`,
  `aikuora sessions --project <id>` and `aikuora trace <session> --project <id>`.

## When something fails

`…` stands for something of yours.

| What you read | What to do |
|---|---|
| `the build failed` | Read the error above it. It names your file and the line |
| `aikuora dev already runs in this project, in another terminal` | Use that terminal, or stop it with Ctrl-C |
| `aikuora dev does not run in this project` | Start `aikuora dev` first, in this same folder |
| `aikuora dev is still busy with a run` | Answer the question that waits, then enter the key again. If `aikuora dev` also says the line below, do what that one says |
| `aikuora dev cannot tell whether an approved call is still leaving` | Your calls keep going where they went, and no new key works yet. Wait: it tries again by itself. If it goes on, stop `aikuora dev` and run `aikuora dev --reset`, which deletes the sessions and keys of this project's engine. Then start it again |
| `the version deployed declares no connector and no kind of model provider named …` | Use one of the names it lists |
| `… is not on this machine` | `--connect` takes only a server on this computer |
| `… ended. What it printed is in …` | Your app or your test system stopped. Read that file |
| `… did not start` | Read the rest of the line. Often its `package.json` is wrong |
| `This call is not offered for approval` | Its connector cannot be reached now. Read the error above, fix it and save |
| `the engine's sandbox ended` | Read what it said below. It isolates your project's code with Linux namespaces, and ends if your Docker does not let it. Update Docker, or ask who manages this computer if a policy forbids `SYS_ADMIN` in containers. Then stop `aikuora dev` with Ctrl-C and start it again |
| `docker compose … failed` | Read what Docker says below. If it is not clear, run `aikuora dev --reset` |
| `A coding agent started this run` | Start `aikuora dev` in a terminal of your own, not in one the agent opened |
| `tool failed` | The words after it are what your tool threw, or why the call was refused |
