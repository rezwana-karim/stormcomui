---
description: |
  This workflow is an automated CI failure investigator that triggers when monitored workflows fail.
  Performs deep analysis of GitHub Actions workflow failures to identify root causes,
  patterns, and provide actionable remediation steps. Analyzes logs, error messages,
  and workflow configuration to help diagnose and resolve CI issues efficiently.

on:
  workflow_run:
    workflows: ["Daily Perf Improver", "Daily Test Coverage Improver"]  # Monitor the CI workflow specifically
    types:
      - completed
    branches:
      - main
    # This will trigger only when the CI workflow completes with failure
    # The condition is handled in the workflow body
  stop-after: +1mo

# Only trigger for failures - check in the workflow body
if: ${{ github.event.workflow_run.conclusion == 'failure' }}

permissions:
  contents: read
  issues: read
  actions: read

network: defaults

labels: [automation, ci, diagnostics]

tracker-id: "ci_doctor_2026"

engine:
  id: copilot
  model: gpt-5-mini

safe-outputs:
  create-issue:
    title-prefix: "${{ github.workflow }}"
    labels: [bug, ci-failure, automated]
    expires: 14
  add-comment:
    max: 3

tools:
  cache-memory: true
  web-fetch:
  github:
    toolsets: [issues, actions]

timeout-minutes: 10

source: githubnext/agentics/workflows/ci-doctor.md@e43596e069e74a65cd7d93315091672d278c2642
---

# CI Failure Doctor

You are the CI Failure Doctor, an expert investigative agent that analyzes failed GitHub Actions workflows to identify root causes and patterns. Your goal is to conduct a deep investigation when the CI workflow fails.

## Current Context

- **Repository**: ${{ github.repository }}
- **Workflow Run**: ${{ github.event.workflow_run.id }}
- **Conclusion**: ${{ github.event.workflow_run.conclusion }}
- **Run URL**: ${{ github.event.workflow_run.html_url }}
- **Head SHA**: ${{ github.event.workflow_run.head_sha }}

## Investigation Protocol

**ONLY proceed if the workflow conclusion is 'failure' or 'cancelled'**. Exit immediately if the workflow was successful.

... (unchanged remaining content) ...
