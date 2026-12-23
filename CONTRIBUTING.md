# Contributing

```sh
npm test                      # about 10 seconds, changes no power settings
HEXANOVA_DRY_RUN=1 node bin/hexanova.js run -- node -e "setTimeout(() => {}, 5000)"
```

There is nothing to build and nothing to install for the command-line tool. The website lives in `web/` and has its own `package.json`.

## Report a real laptop

1. Run `hexanova doctor`.
2. Start a task of about five minutes and close the lid.
3. Open the lid later and check that the task finished.
4. Run `hexanova status`, and check that your sleep settings are back.

Open an issue with your laptop model, OS version, the `doctor` output, and what happened. That is enough to change a row in the support table.

## Add an agent

Any command already works with `hexanova run -- <command>`. A hook is better because it releases the lock between tasks.

1. Copy `src/agents/claude-code.js` to `src/agents/<agent>.js`.
2. Return an object with these members:
   - `id`, `name`, `file`: the id people type, the display name, and the settings file you edit.
   - `installed()`, `install()`, `remove()`: `remove` must leave the user's file as it was before `install`.
   - `parse(payload)`: turn the agent's hook payload into `{ id, action }`, or `null`. `action` is `register`, `start`, `stop`, or `end`.
3. Add it to the list in `src/agents/index.js`.
4. Copy the tests in `test/agents.test.js`.
5. Add a row to the support table in `README.md`.

## Add an operating system

Add a file in `src/platform/` with `snapshot`, `acquire`, `release`, and `battery`. `release(snapshot)` must work in a new process, because the watchdog calls it after a crash.
