# Chat

A real-time team chat built with [Golara](https://github.com/samehelhawary/golara-framework),
a Go web framework modelled on Laravel, on its **Katana starter kit**. Signed-in
users talk in one room: messages arrive as they are sent, the sidebar shows
who is online, and you can see when someone is typing. It runs on Golara's
own WebSocket server, so there is no third-party service to sign up for.

![The chat running: two users, presence, typing and live messages](.github/assets/preview.gif)

**Watch it being built.** Every character was typed live in VS Code, from
an empty folder to two users chatting:

- [The whole build](https://github.com/samehelhawary/golara-demo-chat/releases/download/video/chat.mp4) (32 min, MP4). Waits for installs are trimmed.
- [A 90-second cut](https://github.com/samehelhawary/golara-demo-chat/releases/download/video/chat-build-and-run.mp4): the build at 60× speed, then the app running.

Built with **golara v1.6.1** and its `contrib/wsserver` and `contrib/pusher`
modules (see `go.mod`). You need Go 1.27 or later and Node.js 22 or later.

## What it shows

| Feature | Where |
|---|---|
| Golara's WebSocket server, started with `ws:start` | `bootstrap/app.go` |
| A presence channel and who may join it | `bootstrap/app.go` (`WithBroadcasting`) |
| A broadcast event, sent to everyone except the sender | `app/events/message_sent.go`, `app/http/controllers/chat_controller.go` |
| A Katana page, with a pusher-js client bundled by Vite | `resources/views/chat.katana.html`, `resources/js/chat.js` |
| Typing indicators as client events, with no server round trip | `resources/js/chat.js` |
| Registration with email verification, from the starter kit | `routes/auth.go`, `resources/views/auth` |
| A Strata model, a migration, a factory and a seeder | `app/models/message.go`, `database/` |
| Feature tests that fake events and assert the message was broadcast | `tests/feature/chat_test.go` |

## Run it

```sh
cp .env.example .env
go run ./cmd/app key:generate
npm install && npm run build
go run ./cmd/app migrate --seed   # three users
go run ./cmd/app ws:start --host 127.0.0.1   # the WebSocket server, on port 6001
go run ./cmd/app serve            # in a second terminal: http://localhost:8000
go test ./...
```

Open two browser windows (one of them private) and sign in as
`maya@example.com` and `omar@example.com`, both with the password
`password`. Then open **Chat** in each.

---

The rest of this README is the starter kit's own.

## Getting started

```sh
go run ./cmd/app migrate        # create the SQLite database tables
golara serve ./cmd/app --watch  # serve on http://localhost:8000, rebuilding on changes
go test ./...                   # run the tests
```

`go run ./cmd/app <command>` runs a console command (`list` shows them all);
`go run ./cmd/app` alone serves HTTP.

### With Docker

```sh
golara dock:install             # compose.yaml with PostgreSQL, Redis and Mailpit
golara dock up -d               # serve on http://localhost:8000, rebuilding on changes
golara dock app migrate         # console commands run in the container
golara dock test
```

## Layout

| Path | What |
|---|---|
| `cmd/app` | the binary: serves HTTP or runs console commands |
| `bootstrap` | `App()` configures the application; `providers.go` lists the service providers |
| `app/http/controllers` | HTTP controllers |
| `app/models` | Strata models (`golara gen models app/models` after editing them) |
| `app/providers` | service providers |
| `config` | configuration that `.env` cannot express |
| `database/migrations`, `factories`, `seeders` | schema and test data |
| `resources/views` | Katana templates (`golara gen views` compiles them) |
| `routes` | web, API and console routes |
| `tests/feature`, `tests/unit` | tests |

Generate code with `golara make:*` (`golara make:model Post -mfc`,
`golara make:controller PostController --resource`, …).

## Authentication

Registration, login, password reset, email verification, password
confirmation and profile management live in `app/http/controllers/auth`,
`app/http/controllers/profile_controller.go`, `routes/auth.go` and
`resources/views/{auth,profile,layouts}`. They are yours to change.
In development, mail goes to the log (`MAIL_MAILER=log`).
