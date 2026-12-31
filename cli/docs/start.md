# How do I start?

You go from an empty folder to an agent that asks you before it writes. It takes about ten minutes,
most of them a download.

Everything runs on your computer. You need no account, no key and no money.

## What you need

- **macOS or Linux.**
- **Docker, running,** with Docker Engine 25 or later and Compose 2.24.7 or later. `docker version` and `docker compose version` say which you have.
- **Node** 22.18 or later, and **pnpm**.
- **`aikuora`,** the command. This line installs it:

<!-- x-release-please-start-version -->

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/aikuora/kit/releases/download/cli-v0.8.0/aikuora-installer.sh | sh
```

<!-- x-release-please-end -->

Open a new terminal after that. The same line, with a newer version, updates it.

## 1. Make a project

```sh
mkdir records
cd records
aikuora init
```

You get three folders. `aikuora/` holds a small project that works:

| File | What it says |
|---|---|
| `connectors/records.ts`, `connectors/sales.ts` | Which systems may be called, and with which calls |
| `tools/save.ts` | What the agent can do: save a text as a record |
| `tools/list-sales.ts` | What the agent can read: a shop's sales, by month |
| `components/sale.ts` | A part of your app that the agent may show: one sale |
| `agents/assistant.ts` | The agent: its model, and what it is told |
| `index.ts` | The list of what the project has |

It also leaves `AGENTS.md`, which tells a coding agent to read this guide.

The systems are `records.example` and `sales.example`. They do not exist, so nothing you do here can
reach a real one. `systems/sales/` is a small server with 500 made-up sales. `apps/web/` is a small web
app, where a person talks to the agent.

## 2. Run it

Stay in the same folder.

```sh
aikuora dev
```

The first time, it downloads the engine that runs your project. Then it shows what the project wants
to do, and asks you:

```text
Version 1 runs. Until you approve this, it may not:

  The tool save wants to write to records.example.
    It will send: text
    The call: POST /records, with text in the body (records.create)
    It needs no key here.

  The tool list_sales wants to read from sales.example.
    It will send: nothing but the call itself
    The call: GET /sales (sales.list)
    It needs no key here.

On this machine, calls to records go to a stand-in system, never to records.example.
On this machine, calls to sales go to the test system sales, never to sales.example.
Approve these changes? [y/N] y
Approved: version 1 may do this.
```

Type `y`. You have not sent anything yet. You only said that one tool may **ask** to send a record, and
that the other may read the sales.

**A stand-in system** is a small server that comes with `aikuora dev`. It answers yes to every call, so
you can try a write with no harm.

## 3. Approve your first write

Now talk to the agent. Type after the `>`:

```text
> save my first record
tool: save {"text":"my first record"}
waits: POST /records {"text":"my first record"} (host records.example)
       Saves a record with the given text
If you approve it, it goes to a stand-in system, never to records.example.
Approve this call? [y/N] y
Approved: it is sent.
tool succeeded: {"saved":"my first record"}
agent: {"saved":"my first record"}
turn ended: answered
```

A **test model** answers here, so you need no key. It only repeats what the tool gave.

Read the line that starts with `waits`. It is the exact call, with every value it sends. Nothing left
your computer before your `y`.

Try it again, and answer `n`:

```text
> save another record
tool: save {"text":"another record"}
waits: POST /records {"text":"another record"} (host records.example)
       Saves a record with the given text
If you approve it, it goes to a stand-in system, never to records.example.
Approve this call? [y/N] n
Rejected: nothing is sent.
tool failed: rejected {"tool":"save"}
agent: {"code":"rejected","parameters":{"tool":"save"}}
turn ended: answered
```

That is what Aikuora is for: an agent does the work, and a person decides each write.

## 4. Count many rows

This agent may also write **scripts**: small Python programs that call its tools and add up what they
give. A real model writes them by itself. The test model does not, so write one for it:

```text
> /run_script {"script": "len(list_sales(month=3)['sales'])"}
script:
       len(list_sales(month=3)['sales'])
script succeeded: {"printed":"","value":79}
agent: {"printed":"","value":79}
turn ended: answered
```

The script read every sale of March. The model got only the answer, 79. Reading waits for no one, and a
write inside a script waits for you, as in step 3.

## 5. Approve many writes at once

A script can ask for many writes together, with `together`. You see them all in one list, and answer once:

```text
> /run_script {"script": "len(together(save, [{'text': f'record {n}'} for n in range(1, 4)]))"}
script:
       len(together(save, [{'text': f'record {n}'} for n in range(1, 4)]))
waits: one list of 3 calls (host records.example)
       Saves a record with the given text
    1. POST /records {"text":"record 1"}
    2. POST /records {"text":"record 2"}
    3. POST /records {"text":"record 3"}
If you approve them, they go to a stand-in system, never to records.example.
Approve these 3 calls? A number, such as 2 or 5-7, takes calls out. [y/N] 2
Approve 2 of these 3 calls, without 2? A number takes one out or puts it back. [y/N] y
Approved: it sends 2 of 3, one after another.
script succeeded: {"printed":"","value":3}
agent: {"printed":"","value":3}
turn ended: answered
```

Type `2` to take the second one out, and `y` to send the other two. Nothing leaves before your `y`. The
script gets a result for each write, also for the one you took out, so it still counts 3.

## 6. See it in your own app

`aikuora dev` also runs the web app in `apps/web/`. It prints `apps/web runs: open …`, with its
address. Open it, and choose **Sign in**. You talk to the same agent there, as a person who uses your app.

An agent can answer with a table or with a part of your app, and not only with words. A real model does
it by itself. The test model does not, so write it in the page's box:

```txt
/show {"content": [{"kind": "collection", "title": "Sales", "columns": ["product", "units"], "rows": [["Lamp", 2], ["Chair", 5]]}]}
```

And one sale, which the app draws in its own way:

```txt
/show {"content": [{"kind": "sale", "data": {"id": 7, "day": "2026-03-02", "product": "Lamp", "city": "Lima", "units": 2, "cents": 4990}}]}
```

Under each one, the test model says `{"shown":true}`, which is what the engine told it.

Ask for many writes there too:

```txt
/run_script {"script": "len(together(save, [{'text': f'record {n}'} for n in range(1, 4)]))"}
```

The page shows the three writes, each with a checkbox. Take the mark off one, and choose **Approve**: only
the other two are sent.

`apps/web/page.ts` says how each one looks. Nothing an agent sends can change that look, or run code in
the page.

## 7. Change something

Leave `aikuora dev` running. Open `aikuora/tools/save.ts` in your editor, change its `description`,
and save the file. `aikuora dev` deploys it at once. If the change lets a tool do more than before, it
asks you again.

To stop, press Ctrl-C. Your data stays for the next time.

## Where to go next

`aikuora docs` lists every page. `aikuora docs run` prints this one's neighbor.

| Page | It answers |
|---|---|
| `run` | What can I do while `aikuora dev` runs? |
| `application` | How does a program run my project in place of a terminal? |
| `project` | How do I call my own system, and write my own tool? |
| `agents` | How do I write an agent, and use a real model? |
| `app` | How does my own app talk to the agent? |

`project` and `agents` come with your project's packages, once `aikuora dev` or `pnpm install` has
installed them. `app` comes with the package an app uses.

## What Aikuora cannot do yet

- **No hosted service.** A project runs on your computer, or on an engine you run yourself.
- **No work without a person.** An agent answers a message. It cannot start on a schedule, or when
  another system calls it.
- **No rules that approve for you.** A person answers each write.
- **No Windows.**

## When something fails

`…` stands for something of yours.

| What you read | What to do |
|---|---|
| `Docker is not running, or not installed` | Start Docker, and run `aikuora dev` again |
| `Docker Engine here is …, and aikuora dev needs 25 or later` | Update Docker |
| `Docker Compose here is …, and aikuora dev needs 2.24.7 or later` | Update Docker |
| `no project here` | Go to the folder that holds `aikuora/`. If you have none, run `aikuora init` |
| `… already exists: aikuora init never writes over what a folder holds` | This folder has a project. Use another folder |
| `pnpm is not installed` | Install pnpm |
| `pnpm refuses a Node outside the range` | Update Node |
| `pnpm could not download …` | If that package was just published, try again in a few minutes. If not, check its name and version in your `package.json`, and that you may read it if it is private |
| `pnpm install failed` with any other error | It is pnpm's own error. Read what pnpm says above it. `No matching version found` may also be a package just published: try again in a few minutes |
| `Docker cannot write in this project's folder` | Move the project to a folder inside your home folder |
| `This waits for a person, who answers it from a terminal` | Run `aikuora dev` in a terminal of your own, and answer there |
