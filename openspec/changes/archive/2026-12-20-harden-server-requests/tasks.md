# Tasks

## 1. Server

- [x] 1.1 Give `AppHandler` a `timeout` of 30 seconds; verify with tests that half a request, a body shorter than its length and an idle connection are closed, and that an event stream outlives the timeout
- [x] 1.2 Check `Host` on every request and `Origin` on POST and PUT in `handler.py`, with the names from `AppServer.answers_to`; verify with tests for addresses, localhost, the machine's name, a given name, another name, a malformed `Host`, a page of this server and of another origin
- [x] 1.3 Add `--allow-host` to `cli.py` and pass it to `AppServer`; verify with a test that the option is repeatable and reaches the server

## 2. Documents

- [x] 2.1 Write ADR-6HR7N7Y5 with `python3 dev/new_adr.py`; verify with `python3 dev/check_adr.py`
- [x] 2.2 Bring `README.md` in step: the option, and the `Host` a reverse proxy passes on
- [x] 2.3 Run `python3 dev/verify.py`

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
