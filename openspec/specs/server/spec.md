# server Specification

## Purpose

The malzeit server is the program a user starts on their own machine or on a shared server at
work. It serves the browser app to everyone who opens its address, without needing anything
installed beyond Python 3.

## Requirements

### Requirement: Start with nothing but Python
The server SHALL start from a start script on a machine that has Python 3.9 or later and no
other packages installed. There SHALL be a start script for Windows and one for Linux and
macOS.

#### Scenario: Start on a clean Python installation
- **WHEN** a user runs the start script on a machine with Python 3.9 or later and no packages installed with pip
- **THEN** the server starts and serves the app

### Requirement: Listen on the network
By default the server SHALL listen on all network interfaces on port 8080, so that other
machines can open the app. Command-line options SHALL set another port and another listen
address.

#### Scenario: Default address
- **WHEN** the server starts without options
- **THEN** it accepts connections on port 8080 on every network interface of the machine

#### Scenario: Another port
- **WHEN** the server starts with the option `--port 9000`
- **THEN** it accepts connections on port 9000

#### Scenario: Only this machine
- **WHEN** the server starts with the option `--host 127.0.0.1`
- **THEN** it accepts connections only from the same machine

#### Scenario: Port already in use
- **WHEN** the server starts and the port is already taken
- **THEN** it exits with a message that names the port and the option to choose another, and without a stack trace

### Requirement: Print the addresses to share
On start the server SHALL print the address to open on the same machine and, when it listens
on all interfaces, one address for each IPv4 address of the machine's network interfaces.

#### Scenario: Addresses after start
- **WHEN** the server starts without options on a machine whose network address is 192.168.1.20
- **THEN** it prints `http://localhost:8080/` and `http://192.168.1.20:8080/`

### Requirement: Serve the app
The server SHALL answer `GET /` with the app's page and serve the app's files with content
types the browser accepts for them. A path that matches no file SHALL get status 404.

#### Scenario: Open the app
- **WHEN** a browser opens the server's address
- **THEN** it receives the app's page and every file the page loads

#### Scenario: Unknown path
- **WHEN** a client requests `/no-such-file.js`
- **THEN** the server answers with status 404

### Requirement: Serve only the app's files
The server SHALL NOT return any file outside the folder of the built app, whatever the
requested path.

#### Scenario: Path that leaves the app folder
- **WHEN** a client requests `/../server/main.py` or an encoded form of it such as `/%2e%2e/server/main.py`
- **THEN** the server answers with status 404 and returns no file content

### Requirement: Explain a missing build
When the built app is missing, the server SHALL exit with a message that says how to build it.

#### Scenario: Started before building
- **WHEN** the server starts and the folder of the built app does not exist
- **THEN** it exits with a message that names the build command

### Requirement: No requests to the outside
Neither the server nor the app it serves SHALL make requests to any host other than the
server itself (ADR-6HK9Y204).

#### Scenario: Load the app
- **WHEN** a browser loads the app
- **THEN** every request the page makes goes to the server it was loaded from

### Requirement: Stop cleanly
The server SHALL stop when the user presses Ctrl+C in its terminal, without printing a stack
trace.

#### Scenario: Ctrl+C
- **WHEN** the user presses Ctrl+C in the terminal that runs the server
- **THEN** the server stops, prints that it stopped, and the port is free again
