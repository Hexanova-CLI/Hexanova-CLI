import { claudeCode } from './claude-code.js';

/** Add an agent by adding a file next to this one and listing it here. See CONTRIBUTING.md. */
export const agents = [claudeCode()];

export function findAgent(id) {
  const agent = agents.find((a) => a.id === id);
  if (!agent)
    throw new Error(`No hook for "${id ?? ''}" yet. Available: ${agents.map((a) => a.id).join(', ')}. For any other agent, use "hexanova run -- <command>".`);
  return agent;
}
