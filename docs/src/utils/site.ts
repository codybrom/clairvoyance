// Facts about the project that appear in more than one place.

export const SITE_URL = "https://clairvoyance.fyi";
export const REPO_URL = "https://github.com/codybrom/clairvoyance";
export const AUTHOR = {
  name: "Cody Bromley",
  url: "https://github.com/codybrom",
};

export const DEFAULT_DESCRIPTION =
  "ESP for AI Coding. Agent skills on the philosophy of software design, grounded in decades of engineering experience.";

export const TAGLINE =
  "ESP for AI Coding — Agent skills on the philosophy of software design, grounded in decades of engineering experience.";

// What AgentSetupButton copies. The agent fetches the
// instructions and runs the install itself (see src/pages/agent-setup.md.ts).
export const AGENT_SETUP_URL = `${SITE_URL}/agent-setup.md`;
export const AGENT_SETUP_PROMPT = `Fetch and follow the instructions at ${AGENT_SETUP_URL} to install Clairvoyance for me.`;
