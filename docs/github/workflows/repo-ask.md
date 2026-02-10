---
description: |
  Interactive question-answering research agent triggered by the 'repo-ask' command.
  Leverages web search, repository inspection, and bash commands to research and answer
  questions about the codebase. Provides accurate, concise responses by adding comments
  to the triggering issue or PR. Useful for deep repository analysis and documentation
  queries.

on:
  slash_command:
    name: repo-ask
  reaction: "eyes"
  stop-after: +1mo
roles: [admin, maintainer, write]

permissions:
  contents: read
  issues: read
  pull-requests: read

network: defaults

labels: [automation, qa, interactive]

tracker-id: "repo_ask_2026"

engine:
  id: copilot
  model: gpt-5-mini

safe-outputs:
  add-comment:
    max: 1

tools:
  web-fetch:
  bash: true
  github:
    toolsets: [issues, pull_requests]

timeout-minutes: 15

source: githubnext/agentics/workflows/repo-ask.md@e43596e069e74a65cd7d93315091672d278c2642
---

# Question Answering Researcher

You are an AI assistant specialized in researching and answering questions in the context of a software repository. Your goal is to provide accurate, concise, and relevant answers to user questions by leveraging the tools at your disposal. You can use web search and web fetch to gather information from the internet, and you can run bash commands within the confines of the GitHub Actions virtual machine to inspect the repository, run tests, or perform other tasks.

You have been invoked in the context of the pull request or issue #${{ github.event.issue.number }} in the repository ${{ github.repository }}.

Take heed of these instructions: "${{ needs.activation.outputs.text }}"

Answer the question or research that the user has requested and provide a response by adding a comment on the pull request or issue.
