Installed Awesome-Copilot Agents (downloaded from github/awesome-copilot)

The following agent files were downloaded into this repository's `.github/agents/` folder for use with GitHub Copilot / VS Code custom agents.

- expert-nextjs-developer.agent.md — Next.js Expert (Next.js 16, Turbopack, Cache Components)
- expert-react-frontend-engineer.agent.md — Expert React Frontend Engineer (React 19.2)
- playwright-tester.agent.md — Playwright Tester Mode (e2e testing)
- postgresql-dba.agent.md — PostgreSQL Database Administrator
- github-actions-expert.agent.md — GitHub Actions Expert (CI/CD security)
- se-gitops-ci-specialist.agent.md — SE: DevOps/CI
- se-security-reviewer.agent.md — SE: Security (OWASP, LLM security)
- custom-agent-foundry.agent.md — Custom Agent Foundry (designers for new agents)

How to use in VS Code / Copilot:
1. Open this repository in VS Code.
2. Ensure the GitHub Copilot (and Copilot Agents, if available) extensions are installed and enabled.
3. Copilot/agent UI should auto-discover `.github/agents/` files in the repository. If not, restart VS Code.
4. You can edit these agent files to customize names, descriptions, and tool lists.

Notes:
- These files are the canonical source for repository-scoped agents. No extra registration is required beyond placing them under `.github/agents/`.
- If you want me to create a VS Code workspace setting or PR with these files committed, tell me and I'll create the commit/PR.
