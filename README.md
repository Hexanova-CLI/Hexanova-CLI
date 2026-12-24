<div align="center">

<a href="https://hexanova.cloud"><img src="assets/banner.svg" alt="HEXANOVA. Close the lid. Your agent keeps working." width="100%"></a>

<br>

[![Tests](https://github.com/Hexanova-CLI/Hexanova-CLI/actions/workflows/test.yml/badge.svg)](https://github.com/Hexanova-CLI/Hexanova-CLI/actions/workflows/test.yml)
[![Website](https://img.shields.io/badge/website-hexanova.cloud-c6f53b?labelColor=100b1f)](https://hexanova.cloud)
[![Node 20+](https://img.shields.io/badge/node-20%2B-c6f53b?labelColor=100b1f)](#install)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-c6f53b?labelColor=100b1f)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-c6f53b?labelColor=100b1f)](LICENSE)

**[Website](https://hexanova.cloud)** &nbsp;·&nbsp; **[Docs](https://hexanova.cloud/docs/)** &nbsp;·&nbsp; **[Install](#install)** &nbsp;·&nbsp; **[How it works](#how-it-works)** &nbsp;·&nbsp; **[Support](#support)** &nbsp;·&nbsp; **[Robinhood Chain](#robinhood-chain)**

</div>

> [!IMPORTANT]
> **HEXANOVA is planned to launch on Robinhood Chain. It has not launched yet.**
> The contract address (CA), the X account and every other official link will be published only at **[hexanova.cloud](https://hexanova.cloud)**. Treat any address from anywhere else as fake. [Read more](#robinhood-chain)

## Your agent stops when your laptop sleeps

You hand a long task to a coding agent, close the lid and walk away. The laptop goes to sleep, and the task stops with it.

HEXANOVA holds a sleep lock while the agent works, even with the lid closed. When the agent finishes, crashes or reaches a limit you set, your own power settings come back.

<div align="center"><img src="assets/terminal.svg" alt="Example session: hexanova setup claude-code adds the hooks, hexanova run holds the lock for an agent, and hexanova status shows whether the laptop is held awake." width="760"></div>

| | |
| --- | --- |
| **Awake only while it matters** | The lock is held while a task runs. An idle session does not count. |
| **Your settings come back** | They are saved to disk before anything changes. If the guard is killed, a second process restores them. |
| **Limits you control** | The lock is released at 20% battery or after 8 hours. You can change both. |
| **Nothing to sign up for** | No account, no telemetry, no network requests, no runtime dependencies. |

> [!WARNING]
> **Do not put a working laptop in a bag.** It makes heat, and a bag traps it. HEXANOVA cannot tell where your laptop is. Leave it on a hard, open surface, or run `hexanova off` before you pack it.

## Install

You need [Node.js](https://nodejs.org) 20 or newer. Install HEXANOVA from npm:

```sh
npm install -g @hexanova/cli
hexanova
```

That opens the full-screen menu. **Start setup** checks your computer, lets you pick an agent and your limits, and changes nothing until you confirm on the last page.

<div align="center"><img src="assets/opening.gif" alt="The pixel-art opening of HEXANOVA: light draws a hexagon that becomes the helmet of a small night guard, a sleeping city appears, the guard dozes off on a closed laptop, and setup ends with a level-clear celebration." width="760"></div>

> [!NOTE]
> **Windows PowerShell says "running scripts is disabled on this system"?** That is about `npm` itself, which PowerShell blocks by default. Type `npm.cmd` instead, or use Command Prompt:
>
> ```sh
> npm.cmd install -g @hexanova/cli
> ```
>
> `hexanova` then works as usual. If PowerShell blocks it too, start it once as `hexanova.cmd`: it removes the blocked launcher, and `hexanova` works from then on.

Prefer plain commands, or writing a script?

```sh
hexanova doctor
hexanova setup claude-code --plain
```

With Git installed, you can also install straight from this repository: `npm install -g git+https://github.com/Hexanova-CLI/Hexanova-CLI.git`.

`doctor` checks that your computer is supported. `setup` adds the Claude Code hooks: restart open sessions afterwards. On macOS, also run `hexanova permit` once. See [Permissions](#permissions).

Using another agent? Wrap its command:

```sh
hexanova run -- codex
```

Want to look around first? Set `HEXANOVA_DRY_RUN=1` to try everything without changing a power setting.

## Commands

The [docs](https://hexanova.cloud/docs/) explain each command, the settings and common problems.

| Command | What it does |
| --- | --- |
| `hexanova` | Opens the full-screen menu: setup, a live view of the lock, limits and checks |
| `hexanova setup claude-code` | Adds hooks, so every Claude Code task holds the lock. Add `--plain` for text only |
| `hexanova run -- codex` | Holds the lock while any command runs |
| `hexanova status` | Shows whether the lock is on, and why |
| `hexanova off` | Releases the lock now |
| `hexanova config minBattery 30` | Releases the lock at 30% battery (default 20) |
| `hexanova config maxHours 4` | Releases the lock after 4 hours (default 8) |
| `hexanova doctor` | Checks that this computer is supported |
| `hexanova uninstall` | Restores settings, then removes hooks and saved state |

The full-screen view needs a terminal with 256 colors or more and at least 72 x 24 characters. Everywhere else, including pipes and CI, HEXANOVA prints plain text. Press `M` to turn motion off, or set `HEXANOVA_STILL=1`. `HEXANOVA_PLAIN=1` always gives you plain text.

To remove it completely, run `hexanova uninstall` first and `npm uninstall -g @hexanova/cli` second. In the other order, the hooks stay behind.

## How it works

```mermaid
flowchart LR
    A([You send a prompt]) --> B[Hook<br/>marks the session as working]
    B --> C[Guard<br/>saves your settings, blocks sleep]
    C --> D{{Task done, agent gone<br/>or limit reached?}}
    D -- no --> C
    D -- yes --> E([Your settings are restored])
```

1. **Hook.** Claude Code runs `hexanova hook claude-code` when you send a prompt and when the turn ends.
2. **Session.** Each session is a small file in `~/.hexanova/sessions` with its process id and start time. Several sessions share one lock.
3. **Sleep lock.** A background guard starts, saves your settings to `~/.hexanova/restore.json`, and blocks sleep:
   - Windows: sets the lid action and the sleep and hibernate timers in your power plan to "never" with `powercfg`.
   - macOS: runs `caffeinate`, and turns on `pmset disablesleep` if you gave permission.
   - Linux: holds a `systemd-inhibit` lock on the lid switch and idle sleep.
4. **Restore.** When no session is working, the guard puts the saved values back and exits. If you changed a setting in the meantime, your change is kept.

### When the lock is released

- The turn ends, the session closes, or the agent process dies.
- The battery is at or below `minBattery` and not charging. This is checked every 30 seconds.
- A task has been running for `maxHours`.
- You run `hexanova off`.

After a limit is reached, the lock stays off until your next prompt.

<details>
<summary><b>Known limits</b></summary>


- Releasing the lock hands control back to your normal sleep settings. On Windows a lid that is already closed is not a new event, so the laptop sleeps when its idle timer runs out. If your idle timer is "never", it stays on.
- A Claude Code turn that waits for your approval still counts as working, until a limit is reached.
- If the computer loses power while the lock is on, settings are restored the next time HEXANOVA runs: on the next Claude Code session or `hexanova status`.
- On Windows, switching power plans during a task can bring sleep back early.

</details>

## Support

Honest status, not a wish list:

- **Tested**: checked in real use, by a person or a real agent session.
- **Experimental**: the code and automated tests exist, but the full path has not been checked on real hardware.
- **Planned**: not written yet.

<!-- The website reads the two tables below, so this is the only place to edit them. -->

### Operating systems

<!-- support:os -->
| System | Status | Notes |
| --- | --- | --- |
| Windows 11 | Experimental | Saving and restoring power settings was checked on a real PC. Closing a physical lid was not. |
| macOS | Experimental | Needs `hexanova permit` once to cover a closed lid. |
| Linux with systemd | Experimental | Uses a logind lock. Some desktops may refuse it. |
<!-- /support:os -->

### Agents

<!-- support:agents -->
| Agent | Status | Notes |
| --- | --- | --- |
| Claude Code, with hooks | Tested | Lock on and off checked in a real session on Windows, in dry-run mode. |
| Codex CLI, with `hexanova run` | Experimental | Starts and exits correctly. A long task was not checked. |
| Any other command-line agent, with `hexanova run` | Experimental | Holds the lock until the command exits, even while it waits for you. |
| Codex CLI, with hooks | Planned | |
| Gemini CLI, with hooks | Planned | |
<!-- /support:agents -->

Have a laptop and ten minutes? [Report a real closed-lid test](CONTRIBUTING.md#report-a-real-laptop). That is how a system moves from Experimental to Tested.

## Permissions

| System | What HEXANOVA needs |
| --- | --- |
| Windows | No administrator rights. It edits your own power plan. |
| macOS | `hexanova permit` asks for your password once and adds `/etc/sudoers.d/hexanova`. The rule allows exactly two commands: `pmset -a disablesleep 0` and `pmset -a disablesleep 1`. |
| Linux | No root. logind decides whether your session may hold the lock. |

## Robinhood Chain

HEXANOVA is planned to launch on [Robinhood Chain](https://docs.robinhood.com/chain), an Ethereum layer 2 network. **It has not launched yet, and there is no contract address today.**

| What | Where to find it |
| --- | --- |
| Contract address (CA) | Only at [hexanova.cloud](https://hexanova.cloud) |
| X account | Only at [hexanova.cloud](https://hexanova.cloud) |
| Launch news and any other official link | Only at [hexanova.cloud](https://hexanova.cloud) |

**Stay safe:**

- Type `hexanova.cloud` yourself and check the spelling before you copy anything.
- This repository will never list a contract address. An address in an issue, a comment, a fork or a direct message is not ours.
- Nobody from HEXANOVA will ask for your seed phrase or private key.

The command-line tool is free, and it works without a wallet or a token. Nothing here is financial advice. HEXANOVA is an independent project and is not affiliated with or endorsed by Robinhood.

## Contributing

Bug reports, new agents and tests on real laptops are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

```sh
git clone https://github.com/Hexanova-CLI/Hexanova-CLI.git
cd Hexanova-CLI
npm test
```

## License

[MIT](LICENSE)

<div align="center"><br><b><a href="https://hexanova.cloud">hexanova.cloud</a></b><br>Good night. The agent has it from here.</div>
