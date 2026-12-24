/* Facts about the command-line tool. lib/docs.test.ts compares them with the tool itself. */

export const COMMANDS: { command: string; text: string; example?: string }[] = [
  { command: 'hexanova', text: 'Opens the full-screen menu. In a pipe, in CI or in a small window it prints the help text instead.' },
  { command: 'hexanova setup claude-code', text: 'Adds the Claude Code hooks. In a terminal that can show it, this opens the guided setup first. To skip that:', example: 'hexanova setup claude-code --plain' },
  { command: 'hexanova run -- <command>', text: 'Starts any command and holds the lock until it exits. You get the exit code of that command.', example: 'hexanova run -- codex' },
  { command: 'hexanova status', text: 'Shows whether the lock is on, which sessions hold it, and your limits. To read it from a script:', example: 'hexanova status --json' },
  { command: 'hexanova off', text: 'Releases the lock now and puts your settings back. The lock can come on again with your next prompt.' },
  { command: 'hexanova config', text: 'Shows your limits. Give a name and a value to change one.', example: 'hexanova config minBattery 30' },
  { command: 'hexanova doctor', text: 'Checks that this computer is supported. It exits with code 1 if it is not.' },
  { command: 'hexanova permit', text: 'macOS only. Allows the closed-lid setting, and asks for your password once.' },
  { command: 'hexanova remove claude-code', text: 'Removes the hooks and leaves the rest of your Claude Code settings alone.' },
  { command: 'hexanova uninstall', text: 'Restores your settings, then removes the hooks, the saved state and the macOS permission.' },
];

export const LIMITS = {
  minBattery: { min: 5, max: 95, default: 20, unit: '%', text: 'Release the lock when the battery is at or below this level and not charging.' },
  maxHours: { min: 0.25, max: 24, default: 8, unit: ' h', text: 'Release the lock when one task has been running for this long.' },
};

export const VARIABLES: { name: string; text: string }[] = [
  { name: 'HEXANOVA_DRY_RUN=1', text: 'Runs everything except the power changes. Good for a first look.' },
  { name: 'HEXANOVA_PLAIN=1', text: 'Always prints plain text instead of the full-screen view.' },
  { name: 'HEXANOVA_STILL=1', text: 'Turns off all motion in the full-screen view.' },
  { name: 'HEXANOVA_HOME', text: 'Keeps the state in another folder. The default is .hexanova in your home directory.' },
];

export const TOPICS: [id: string, title: string][] = [
  ['quick-start', 'Quick start'], ['menu', 'The full-screen menu'], ['agents', 'Connect an agent'], ['lid', 'Closing the lid'],
  ['limits', 'Limits'], ['commands', 'Commands'], ['scripts', 'Scripts and settings'], ['files', 'Files it keeps'], ['problems', 'Fix a problem'], ['remove', 'Remove it'],
];
