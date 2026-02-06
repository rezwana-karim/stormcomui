---
description: |
  This workflow performs research to  provides industry insights and competitive analysis.
  Reviews recent code, issues, PRs, industry news, and trends to create comprehensive
  research reports. Covers related products, research papers, market opportunities,
  business analysis, and new ideas. Creates GitHub discussions with findings to inform
  strategic decision-making.

on:
  schedule:
    # Every week, Monday (fuzzy scheduling to distribute load)
    - cron: "0 6 * * 1"
  workflow_dispatch:

  stop-after: +1mo # workflow will no longer trigger after 1 month. Remove this and recompile to run indefinitely

permissions:
  contents: read
  discussions: read
  issues: read
  actions: read
  pull-requests: read
  security-events: read

network:
  allowed:
    - defaults
    - news.ycombinator.com
    - vercel.com
    - nextjs.org
    - arxiv.org
    - scholar.google.com
    - google.com
    - bing.com
    - api.github.com
    - raw.githubusercontent.com

safe-outputs:
  create-discussion:
    title-prefix: "${{ github.workflow }}"
    category: "ideas"
  github-token: "${{ secrets.GH_AW_GITHUB_TOKEN }}"

tools:
  github:
    toolsets: [all]
  web-fetch:

timeout-minutes: 15

env:
  GH_AW_MODEL_AGENT_COPILOT: "gpt-4.1"
  GH_AW_MODEL_DETECTION_COPILOT: "gpt-5-mini"

# Custom deterministic steps that run BEFORE the agent (runs outside the agent sandbox)
steps:
  - name: Checkout repository
    uses: actions/checkout@v4
    with:
      fetch-depth: 1
      persist-credentials: true

  - name: Configure Git credentials
    working-directory: ${{ github.workspace }}
    env:
      REPO_NAME: ${{ github.repository }}
      SERVER_URL: ${{ github.server_url }}
    run: |
      set -euo pipefail
      cd "${GITHUB_WORKSPACE:-$PWD}"
      if [ -d .git ]; then
        git config --global user.email "github-actions[bot]@users.noreply.github.com"
        git config --global user.name "github-actions[bot]"
        SERVER_URL_STRIPPED="${SERVER_URL#https://}"
        git remote set-url origin "https://x-access-token:${{ github.token }}@${SERVER_URL_STRIPPED}/${REPO_NAME}.git"
        echo "Git configured in $GITHUB_WORKSPACE"
      else
        echo "Warning: ${GITHUB_WORKSPACE} does not appear to be a git repository; skipping git remote configuration" >&2
      fi

# Post-execution deterministic steps (runs outside the agent sandbox) to ensure artifacts are available for safe-output processing
post-steps:
  - name: Download agent output artifact (primary)
    continue-on-error: true
    uses: actions/download-artifact@v6
    with:
      name: agent-output
      path: /tmp/gh-aw/safeoutputs/

  - name: Download safe-output artifact (fallback)
    continue-on-error: true
    uses: actions/download-artifact@v6
    with:
      name: safe-output
      path: /tmp/gh-aw/safeoutputs/

  - name: Setup agent output environment variable (robust)
    run: |
      set -euo pipefail
      mkdir -p /tmp/gh-aw/safeoutputs/
      if [ -f /tmp/gh-aw/safeoutputs/agent_output.json ]; then
        echo "GH_AW_AGENT_OUTPUT=/tmp/gh-aw/safeoutputs/agent_output.json" >> "$GITHUB_ENV"
      elif [ -f /tmp/gh-aw/safeoutputs/outputs.jsonl ]; then
        cp /tmp/gh-aw/safeoutputs/outputs.jsonl /tmp/gh-aw/safeoutputs/agent_output.json || true
        echo "GH_AW_AGENT_OUTPUT=/tmp/gh-aw/safeoutputs/agent_output.json" >> "$GITHUB_ENV"
      else
        echo "GH_AW_AGENT_OUTPUT=/tmp/gh-aw/safeoutputs/agent_output.json" >> "$GITHUB_ENV"
        echo "Warning: no agent output found in /tmp/gh-aw/safeoutputs/" >&2
      fi

---

# Weekly Research

## Job Description

Do a deep research investigation in ${{ github.repository }} repository, and the related industry in general.

- Read selections of the latest code, issues and PRs for this repo.
- Read latest trends and news from the software industry news source on the Web.

Create a new GitHub discussion with title starting with "${{ github.workflow }}" containing a markdown report with

- Interesting news about the area related to this software project.
- Related products and competitive analysis
- Related research papers
- New ideas
- Market opportunities
- Business analysis
- Enjoyable anecdotes

Only a new discussion should be created, no existing discussions should be adjusted.

At the end of the report list write a collapsed section with the following:
- All search queries (web, issues, pulls, content) you used
- All bash commands you executed
- All MCP tools you used