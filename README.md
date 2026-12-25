# boost-term

boost my terminal

## Setup

Requires [Bun](https://bun.sh) and tmux.

```sh
bun install
```

Add an alias to your shell config:

```sh
alias bstmux='bun --env-file=/dev/null ~/ghq/github.com/t-mario-y/boost-term/main.ts'
```

`--env-file=/dev/null` stops Bun from loading `.env` in the current directory,
which would otherwise leak into the tmux server started by `session:attach`.

## Development

```sh
bun run typecheck
bun run debug session:print # attach with the oven.bun-vscode extension
bun run bundle              # dist/bstmux.js
```
