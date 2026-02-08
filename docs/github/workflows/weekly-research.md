---
description: |
  This workflow performs research to provide industry insights and competitive analysis.
  Reviews recent code, issues, PRs, industry news, and trends to create comprehensive
  research reports. Covers related products, research papers, market opportunities,
  business analysis, and new ideas. Creates GitHub discussions with findings to inform
  strategic decision-making.

on:
  schedule:
    # Every week, Monday (fuzzy scheduling to distribute load)
    - cron: "weekly on monday"
  workflow_dispatch:

  stop-after: +1mo # workflow will no longer trigger after 1 month. Remove this and recompile to run indefinitely

permissions:
  contents: read
  discussions: read
  issues: read

network: defaults

labels: [automation, research, weekly]

tracker-id: "weekly_research_2026"

engine:
  id: copilot
  model: gpt-4.1

safe-outputs:
  create-discussion:
    title-prefix: "${{ github.workflow }}"
    category: "ideas"
    close-older-discussions: true

tools:
  github:
    toolsets: [discussions, issues]
  web-fetch:

timeout-minutes: 15

source: githubnext/agentics/workflows/weekly-research.md@e43596e069e74a65cd7d93315091672d278c2642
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

A new discussion will be created with your findings. Note: Older discussions with the same title prefix may be automatically closed to keep the discussion board organized.

At the end of the report list write a collapsed section with the following:
- All search queries (web, issues, pulls, content) you used
- All bash commands you executed
- All MCP tools you used
