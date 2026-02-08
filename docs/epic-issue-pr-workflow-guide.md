# Epic Issue Management & Pull Request Workflow Guide

## Table of Contents

1. [Introduction](#introduction)
2. [Epic Issue Structure](#epic-issue-structure)
3. [Branching Strategy](#branching-strategy)
4. [Pull Request Workflows](#pull-request-workflows)
5. [Issue & PR Templates](#issue--pr-templates)
6. [Best Practices](#best-practices)
7. [Automation & Tools](#automation--tools)
8. [Real-World Examples](#real-world-examples)

## Introduction

This guide provides a comprehensive approach to managing Epic issues with sub-issues in GitHub repositories, with a particular focus on creating, managing, and merging pull requests in a structured and maintainable way.

### What is an Epic Issue?

An Epic Issue is a large body of work that:
- Takes more than 1-2 weeks to complete
- Encompasses multiple related features or tasks
- Requires coordination across multiple developers
- Benefits from incremental delivery and review
- Can be broken down into smaller, independent sub-issues

### Why Use Epic-Based Workflows?

- **Better Planning**: Break large features into manageable chunks
- **Parallel Development**: Multiple developers can work simultaneously
- **Incremental Review**: Smaller PRs are easier to review thoroughly
- **Risk Mitigation**: Issues can be caught and fixed earlier
- **Clear Progress Tracking**: Visual representation of epic completion
- **Flexible Delivery**: Ship parts of the epic independently

## Epic Issue Structure

### Epic Issue Template

```markdown
# [EPIC] Feature Name

## Overview
[2-3 sentence description of the epic and its business value]

## Business Value
- **User Impact**: [How many users affected, what improvement]
- **Revenue Impact**: [Conversion, retention, cost savings metrics]
- **Strategic Alignment**: [How this supports company goals]

## Success Metrics
- **Metric 1**: Target X%, measured via [tool/method]
- **Metric 2**: Target Y units, measured via [tool/method]

## Sub-Issues

### Phase 1: Foundation (Week 1-2)
- [ ] #XXX - [Sub-task name] - @assignee (Est: 3 days) `priority:high`
- [ ] #XXX - [Sub-task name] - @assignee (Est: 2 days) `priority:high`

### Phase 2: Core Features (Week 3-4)
- [ ] #XXX - [Sub-task name] - @assignee (Est: 4 days) `priority:medium`
- [ ] #XXX - [Sub-task name] - @assignee (Est: 3 days) `priority:medium`

### Phase 3: Enhancement (Week 5-6)
- [ ] #XXX - [Sub-task name] - @assignee (Est: 2 days) `priority:low`
- [ ] #XXX - [Sub-task name] - @assignee (Est: 3 days) `priority:low`

## Progress Tracking
- **Total Sub-Issues**: X
- **Completed**: X (X%)
- **In Progress**: X
- **Blocked**: X
- **Not Started**: X

## Dependencies
- **External Dependencies**: [APIs, services, tools needed]
- **Internal Dependencies**: [Other epics or features this depends on]
- **Blocks**: [What is waiting on this epic to complete]

## Definition of Done
- [ ] All sub-issues completed and verified
- [ ] Integration testing passed
- [ ] Performance benchmarks met (specify thresholds)
- [ ] Security review completed
- [ ] Documentation updated (user guide + technical docs)
- [ ] Stakeholder demo completed and approved
- [ ] Monitoring and alerting configured

## Technical Notes
[Architecture decisions, technical constraints, or important implementation details]

## Related Documentation
- Product Spec: [link]
- Architecture Design: [link]
- API Documentation: [link]
```

### Sub-Issue Template

```markdown
# [Sub-Issue] Brief Description

**Parent Epic**: #XXX [Epic Name]
**Phase**: Phase X
**Priority**: high/medium/low
**Estimate**: X days

## User Story
As a [specific user type]
I want [specific capability]
So that [measurable outcome]

## Context
- **Why needed**: [Business driver]
- **Current workflow**: [How it's done now]
- **Pain point**: [Specific problem with data]
- **Success metric**: [Measurement with target]

## Acceptance Criteria
- [ ] User can [specific testable action]
- [ ] System responds [specific behavior with expected outcome]
- [ ] Performance: [specific requirement]
- [ ] Error handling: [expected behavior]

## Technical Requirements
- **Files to modify**: [list of files]
- **New dependencies**: [if any]
- **Database changes**: [if any]
- **API changes**: [if any]

## Definition of Done
- [ ] Code implemented following project conventions
- [ ] Unit tests written (≥85% coverage)
- [ ] Integration tests pass
- [ ] Code reviewed and approved
- [ ] Documentation updated
- [ ] All acceptance criteria verified
- [ ] PR merged to epic branch

## Dependencies
- **Depends on**: #YYY [must be completed first]
- **Blocks**: #ZZZ [waiting on this]
- **Related**: #AAA [connected issues]

## Testing Notes
[Specific testing scenarios or edge cases to consider]
```

## Branching Strategy

### Three-Tier Branch Strategy

This strategy provides isolation, incremental integration, and safe deployment.

```
main (production)
  ↑
  └── epic/epic-name (integration branch)
        ↑
        ├── epic/epic-name/feature-1 (sub-issue branch)
        ├── epic/epic-name/feature-2 (sub-issue branch)
        └── epic/epic-name/feature-3 (sub-issue branch)
```

### Branch Naming Conventions

```
# Epic Integration Branch
epic/{issue-number}-{short-description}
Example: epic/204-theme-editor

# Sub-Issue Feature Branches
epic/{epic-number}/{sub-issue-number}-{short-description}
Example: epic/204/201-autosave-functionality

# Alternative: More descriptive
feature/{epic-number}-{sub-issue-number}-{description}
Example: feature/204-201-implement-autosave
```

### Branch Lifecycle

1. **Epic Branch Creation**
   ```bash
   # Create epic branch from main
   git checkout main
   git pull origin main
   git checkout -b epic/204-theme-editor
   git push -u origin epic/204-theme-editor
   ```

2. **Sub-Issue Branch Creation**
   ```bash
   # Create sub-issue branch from epic branch
   git checkout epic/204-theme-editor
   git pull origin epic/204-theme-editor
   git checkout -b epic/204/201-autosave
   git push -u origin epic/204/201-autosave
   ```

3. **Keeping Branches Updated**
   ```bash
   # Update epic branch with main changes
   git checkout epic/204-theme-editor
   git pull origin main
   git push origin epic/204-theme-editor

   # Update sub-issue branch with epic changes
   git checkout epic/204/201-autosave
   git pull origin epic/204-theme-editor
   git push origin epic/204/201-autosave
   ```

## Pull Request Workflows

### Workflow 1: Sub-Issue PR → Epic Branch

This is the most common workflow for individual sub-issues.

**When to Use**: 
- Individual sub-issue is complete
- Feature is self-contained
- Ready for review by team members

**Process**:

1. **Create PR from Sub-Issue Branch to Epic Branch**
   ```markdown
   Title: feat(epic-204): Implement autosave functionality (#201)
   
   Base: epic/204-theme-editor
   Compare: epic/204/201-autosave
   ```

2. **PR Template for Sub-Issue**
   ```markdown
   ## Related Issues
   - Closes #201
   - Part of #204
   
   ## Changes
   ### Added
   - Autosave hook with configurable intervals
   - Debounced save mechanism
   - Visual indicator for save status
   
   ### Modified
   - Editor context to include autosave state
   - Editor toolbar to display save status
   
   ## Testing
   - [ ] Unit tests for autosave hook
   - [ ] Integration test for save flow
   - [ ] Manual testing completed
   
   ## Checklist
   - [ ] Code follows project style guidelines
   - [ ] Self-review completed
   - [ ] Comments added for complex logic
   - [ ] Documentation updated
   - [ ] Tests pass locally
   - [ ] No breaking changes
   
   ## Screenshots
   [If UI changes, include before/after screenshots]
   
   ## Notes for Reviewers
   [Any specific areas to focus on or context needed]
   ```

3. **Review Process**
   - Assign 1-2 reviewers familiar with the epic
   - Address feedback and update PR
   - Ensure CI/CD checks pass
   - Get approval from at least one reviewer

4. **Merge to Epic Branch**
   - Use "Squash and merge" for clean history
   - Delete source branch after merge
   - Update progress in epic issue

### Workflow 2: Epic PR → Main Branch

This workflow integrates the complete epic into the main branch.

**When to Use**:
- All sub-issues are complete and merged to epic branch
- Epic DOD (Definition of Done) is satisfied
- Integration testing is complete
- Ready for production deployment

**Process**:

1. **Prepare Epic Branch**
   ```bash
   # Ensure epic branch is up to date with main
   git checkout epic/204-theme-editor
   git pull origin main
   # Resolve any conflicts
   git push origin epic/204-theme-editor
   ```

2. **Create Epic PR to Main**
   ```markdown
   Title: [EPIC] Theme Editor (#204)
   
   Base: main
   Compare: epic/204-theme-editor
   ```

3. **PR Template for Epic**
   ```markdown
   ## Epic Summary
   Closes #204
   
   This epic implements a comprehensive theme editor with the following capabilities:
   - Real-time preview
   - Autosave functionality
   - Drag-and-drop section reordering
   - Block-level editing
   - Undo/redo support
   
   ## Completed Sub-Issues
   - ✅ #201 - Autosave functionality
   - ✅ #202 - Drag-and-drop reordering
   - ✅ #203 - Block-level editing
   - ✅ #205 - Undo/redo support
   
   ## Changes Overview
   ### Added
   - 10 new editor components
   - Zustand store with undo/redo
   - Theme settings panel
   - Section management system
   
   ### Modified
   - Editor layout for split-pane view
   - API routes for theme updates
   - Type definitions for theme schema
   
   ## Testing
   - [x] All unit tests pass (coverage: 87%)
   - [x] Integration tests pass
   - [x] E2E tests pass
   - [x] Manual testing completed
   - [x] Performance benchmarks met (< 100ms save time)
   - [x] Accessibility audit passed (WCAG 2.1 AA)
   
   ## Deployment Notes
   - No database migrations required
   - No breaking API changes
   - Feature flag: `ENABLE_THEME_EDITOR` (default: true)
   
   ## Rollback Plan
   - Disable feature flag if issues arise
   - Epic branch available for quick revert
   
   ## Documentation
   - [x] User guide updated
   - [x] Technical documentation added
   - [x] API documentation updated
   - [x] Architecture decision records created
   
   ## Success Metrics
   - Target: 90% of users complete theme edit within 5 minutes
   - Measurement: Analytics tracking implemented
   
   ## Screenshots/Demo
   [Link to demo video or screenshots showing key features]
   ```

4. **Extended Review Process**
   - Require 2+ approvals from senior developers
   - Product owner review and approval
   - QA sign-off
   - Security review (if applicable)

5. **Merge to Main**
   - Use "Create a merge commit" to preserve epic history
   - Tag the release (e.g., `v2.1.0-theme-editor`)
   - Update changelog
   - Deploy to production

### Workflow 3: Urgent Hotfix on Epic Branch

**When to Use**:
- Critical bug discovered in epic branch
- Blocking other sub-issues
- Needs immediate fix

**Process**:

1. **Create Hotfix Branch**
   ```bash
   git checkout epic/204-theme-editor
   git checkout -b hotfix/epic-204-critical-bug
   ```

2. **Create Quick PR**
   ```markdown
   Title: hotfix(epic-204): Fix critical autosave bug
   
   Base: epic/204-theme-editor
   Compare: hotfix/epic-204-critical-bug
   ```

3. **Fast-Track Review**
   - Single approval required
   - Focus on fix verification
   - Quick merge and delete branch

### Workflow 4: Independent Sub-Issue to Main (Advanced)

**When to Use**:
- Sub-issue is completely independent
- Can be deployed without other epic features
- Provides immediate value

**Process**:

1. **Create Branch from Main**
   ```bash
   git checkout main
   git checkout -b feature/201-autosave-standalone
   ```

2. **Create PR to Main**
   ```markdown
   Title: feat: Add autosave functionality (part of epic #204)
   
   Base: main
   Compare: feature/201-autosave-standalone
   ```

3. **After Merge**
   ```bash
   # Cherry-pick to epic branch
   git checkout epic/204-theme-editor
   git cherry-pick <commit-hash>
   git push origin epic/204-theme-editor
   ```

## Issue & PR Templates

### GitHub Issue Template: Epic

Create `.github/ISSUE_TEMPLATE/epic.yml`:

```yaml
name: Epic Issue
description: Create a new epic for large features or initiatives
title: "[EPIC] "
labels: ["epic", "size: large"]
body:
  - type: markdown
    attributes:
      value: |
        ## Epic Issue Template
        
        Use this template for features that will take more than 1-2 weeks and require multiple sub-issues.

  - type: input
    id: epic-name
    attributes:
      label: Epic Name
      description: A clear, concise name for this epic
      placeholder: ex. Theme Editor Implementation
    validations:
      required: true

  - type: textarea
    id: overview
    attributes:
      label: Overview
      description: Brief description of the epic and its business value
      placeholder: This epic implements a comprehensive theme editor that allows users to...
    validations:
      required: true

  - type: textarea
    id: business-value
    attributes:
      label: Business Value
      description: |
        Describe the business impact:
        - User Impact
        - Revenue Impact
        - Strategic Alignment
      placeholder: |
        - User Impact: 10,000 store owners can customize their storefronts
        - Revenue Impact: Expected 20% increase in premium tier conversions
        - Strategic Alignment: Supports Q2 goal of product differentiation
    validations:
      required: true

  - type: textarea
    id: success-metrics
    attributes:
      label: Success Metrics
      description: How will you measure success?
      placeholder: |
        - 90% of users complete theme edit within 5 minutes
        - < 100ms autosave response time
        - 85% satisfaction score in user feedback
    validations:
      required: true

  - type: textarea
    id: sub-issues
    attributes:
      label: Sub-Issues (will be created after epic is approved)
      description: List planned sub-issues organized by phase
      placeholder: |
        ### Phase 1: Foundation
        - Setup editor infrastructure
        - Implement preview system
        
        ### Phase 2: Core Features
        - Autosave functionality
        - Section management
    validations:
      required: false

  - type: dropdown
    id: priority
    attributes:
      label: Priority
      description: What is the priority of this epic?
      options:
        - high
        - medium
        - low
    validations:
      required: true

  - type: input
    id: estimate
    attributes:
      label: Estimated Duration
      description: Total estimated time in weeks
      placeholder: ex. 6 weeks
    validations:
      required: true

  - type: textarea
    id: dependencies
    attributes:
      label: Dependencies
      description: List any dependencies or blockers
      placeholder: |
        - Depends on API redesign (#XXX)
        - Blocks checkout improvements (#YYY)
    validations:
      required: false

  - type: checkboxes
    id: dod
    attributes:
      label: Definition of Done
      description: Criteria that must be met to consider this epic complete
      options:
        - label: All sub-issues completed and verified
        - label: Integration testing passed
        - label: Performance benchmarks met
        - label: Security review completed
        - label: Documentation updated
        - label: Stakeholder demo approved
        - label: Monitoring configured
```

### GitHub Issue Template: Sub-Issue

Create `.github/ISSUE_TEMPLATE/sub-issue.yml`:

```yaml
name: Sub-Issue (Epic Feature)
description: Create a sub-issue for an existing epic
title: "[Sub-Issue] "
labels: ["sub-issue"]
body:
  - type: markdown
    attributes:
      value: |
        ## Sub-Issue Template
        
        This template is for creating tasks that are part of a larger epic.

  - type: input
    id: parent-epic
    attributes:
      label: Parent Epic Issue Number
      description: The epic issue number this belongs to
      placeholder: ex. #204
    validations:
      required: true

  - type: input
    id: phase
    attributes:
      label: Phase
      description: Which phase of the epic is this part of?
      placeholder: ex. Phase 1
    validations:
      required: true

  - type: dropdown
    id: priority
    attributes:
      label: Priority
      description: Priority level within the epic
      options:
        - high
        - medium
        - low
    validations:
      required: true

  - type: textarea
    id: user-story
    attributes:
      label: User Story
      description: Describe the user story
      placeholder: |
        As a [user type]
        I want [capability]
        So that [outcome]
    validations:
      required: true

  - type: textarea
    id: acceptance-criteria
    attributes:
      label: Acceptance Criteria
      description: Testable criteria for completion
      placeholder: |
        - [ ] User can perform action X
        - [ ] System responds with behavior Y
        - [ ] Performance meets threshold Z
    validations:
      required: true

  - type: textarea
    id: technical-requirements
    attributes:
      label: Technical Requirements
      description: Technical details and constraints
      placeholder: |
        - Files to modify: editor-context.tsx, editor-store.ts
        - New dependencies: react-use-debounce
        - API changes: POST /api/themes/:id/autosave
    validations:
      required: false

  - type: input
    id: estimate
    attributes:
      label: Estimated Effort
      description: Time estimate in days
      placeholder: ex. 3 days
    validations:
      required: true

  - type: textarea
    id: dependencies
    attributes:
      label: Dependencies
      description: What must be completed before this can start?
      placeholder: |
        - Depends on: #201
        - Blocks: #203
    validations:
      required: false
```

### GitHub PR Template

Create `.github/PULL_REQUEST_TEMPLATE.md`:

```markdown
## PR Type
<!-- Mark the appropriate type -->
- [ ] Sub-Issue PR (targets epic branch)
- [ ] Epic PR (targets main branch)
- [ ] Hotfix PR
- [ ] Independent feature

## Related Issues
<!-- Link all related issues -->
- Closes #
- Part of #
- Related to #

## Changes
### Added
- 

### Modified
- 

### Removed
- 

## Testing
<!-- Check all that apply -->
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed
- [ ] Performance testing completed (if applicable)
- [ ] Security testing completed (if applicable)

### Test Coverage
- Current coverage: ___%
- Previous coverage: ___%

## Deployment
<!-- If applicable -->
- [ ] Database migrations included
- [ ] Environment variables added/changed
- [ ] Feature flags configured
- [ ] Rollback plan documented

## Documentation
<!-- Check all that apply -->
- [ ] Code comments added
- [ ] README updated
- [ ] API documentation updated
- [ ] User guide updated
- [ ] Architecture decision recorded

## Checklist
<!-- Ensure all items are complete -->
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] No breaking changes (or documented)
- [ ] All tests pass locally
- [ ] Build succeeds without warnings
- [ ] No security vulnerabilities introduced

## Screenshots/Demo
<!-- Include for UI changes -->

## Notes for Reviewers
<!-- Any specific areas to focus on or context needed -->

## Post-Merge Actions
<!-- What needs to happen after this is merged? -->
- [ ] Update epic issue progress
- [ ] Deploy to staging
- [ ] Run integration tests
- [ ] Update related documentation
```

## Best Practices

### 1. Epic Planning

**DO**:
- ✅ Break epics into 3-10 sub-issues maximum
- ✅ Each sub-issue should be completable in 1-5 days
- ✅ Order sub-issues by dependency and priority
- ✅ Assign owners for each sub-issue upfront
- ✅ Define clear success metrics for the epic
- ✅ Create a technical design document before starting
- ✅ Set up monitoring and observability before launch

**DON'T**:
- ❌ Create epics for work that can be done in < 2 weeks
- ❌ Start coding before sub-issues are defined
- ❌ Mix unrelated features in the same epic
- ❌ Leave sub-issues unassigned
- ❌ Skip integration testing between sub-issues

### 2. Branch Management

**DO**:
- ✅ Keep epic branch in sync with main regularly
- ✅ Delete sub-issue branches after merging
- ✅ Use descriptive branch names
- ✅ Protect epic and main branches with branch rules
- ✅ Resolve conflicts immediately when they occur
- ✅ Tag releases when merging epics to main

**DON'T**:
- ❌ Work directly on the epic branch
- ❌ Let epic branch diverge too far from main
- ❌ Merge without testing the integrated changes
- ❌ Use ambiguous branch names
- ❌ Leave stale branches for more than a week after merge

### 3. Pull Request Management

**DO**:
- ✅ Keep PRs small and focused (< 500 lines changed)
- ✅ Write descriptive PR titles and descriptions
- ✅ Link related issues in PR description
- ✅ Request reviews from relevant team members
- ✅ Respond to review comments promptly
- ✅ Resolve conversations before merging
- ✅ Test locally before requesting review
- ✅ Update PR description as implementation evolves

**DON'T**:
- ❌ Create PRs with > 1000 lines changed
- ❌ Submit PRs with failing tests
- ❌ Self-merge without approval
- ❌ Leave review comments unaddressed
- ❌ Merge with unresolved conversations
- ❌ Force push after reviews have started

### 4. Code Review Guidelines

**For Reviewers**:
- Focus on correctness, maintainability, and adherence to standards
- Provide constructive feedback with examples
- Approve quickly if minor changes are needed
- Block merge only for critical issues
- Distinguish between must-fix and nice-to-have comments
- Test the changes locally for complex features

**For Authors**:
- Self-review before requesting reviews
- Provide context for complex changes
- Be responsive to feedback
- Ask questions if feedback is unclear
- Thank reviewers for their time
- Update the PR based on feedback promptly

### 5. Communication

**DO**:
- ✅ Update epic issue with regular progress reports
- ✅ Notify team when blocking issues arise
- ✅ Document decisions in epic or sub-issue comments
- ✅ Share demos or screenshots of UI changes
- ✅ Mention relevant team members in discussions
- ✅ Use GitHub Discussions for broader conversations

**DON'T**:
- ❌ Leave team members uninformed about blockers
- ❌ Make major architectural decisions without discussion
- ❌ Close issues without explanation
- ❌ Merge breaking changes without warning
- ❌ Ignore feedback from stakeholders

### 6. Merge Strategies

**Squash and Merge** (Recommended for sub-issues):
- Pros: Clean history, single commit per feature
- Cons: Loses granular commit history
- Use for: Sub-issue PRs to epic branch

**Create a Merge Commit** (Recommended for epics):
- Pros: Preserves full history, shows epic structure
- Cons: More commits in history
- Use for: Epic PRs to main branch

**Rebase and Merge**:
- Pros: Linear history, preserves individual commits
- Cons: Can be confusing for large PRs
- Use for: Rarely, when commit history is important

## Automation & Tools

### GitHub Actions Workflow for Epic Management

Create `.github/workflows/epic-progress-tracker.yml`:

```yaml
name: Epic Management

on:
  issues:
    types: [opened, edited, closed]
  pull_request:
    # Note: merged pull requests trigger the "closed" event with pull_request.merged == true
    types: [opened, closed]

jobs:
  update-epic-progress:
    runs-on: ubuntu-latest
    if: contains(github.event.issue.labels.*.name, 'sub-issue') || contains(github.event.pull_request.labels.*.name, 'sub-issue')
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Update Epic Progress
        uses: actions/github-script@v7
        with:
          script: |
            const issue = context.payload.issue || context.payload.pull_request;
            const body = issue.body || '';
            
            // Extract parent epic number from sub-issue body
            const epicMatch = body.match(/#(\d+)/);
            if (!epicMatch) return;
            
            const epicNumber = epicMatch[1];
            
            // Get epic issue
            const { data: epic } = await github.rest.issues.get({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: epicNumber
            });
            
            // Count sub-issues
            const { data: allIssues } = await github.rest.issues.listForRepo({
              owner: context.repo.owner,
              repo: context.repo.repo,
              labels: 'sub-issue',
              state: 'all'
            });
            
            const subIssues = allIssues.filter(i => 
              i.body && i.body.includes(`#${epicNumber}`)
            );
            
            const total = subIssues.length;
            const completed = subIssues.filter(i => i.state === 'closed').length;
            const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            // Update epic with progress
            const progressRegex = /## Progress Tracking[\s\S]*?(?=##|$)/;
            const newProgress = `## Progress Tracking
- **Total Sub-Issues**: ${total}
- **Completed**: ${completed} (${percentage}%)
- **In Progress**: ${total - completed}
- **Not Started**: 0

`;
            
            const newBody = epic.body.replace(
              progressRegex,
              newProgress
            );
            
            await github.rest.issues.update({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: epicNumber,
              body: newBody
            });

  label-sub-issue-prs:
    runs-on: ubuntu-latest
    if: github.event.pull_request && github.event.action == 'opened'
    steps:
      - name: Label PRs for Sub-Issues
        uses: actions/github-script@v7
        with:
          script: |
            const pr = context.payload.pull_request;
            const body = pr.body || '';
            
            // Check if PR mentions a sub-issue
            if (body.includes('sub-issue') || body.includes('Sub-Issue')) {
              await github.rest.issues.addLabels({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: pr.number,
                labels: ['sub-issue-pr']
              });
            }
            
            // Check if PR mentions an epic
            if (body.includes('epic') || body.includes('Epic')) {
              await github.rest.issues.addLabels({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: pr.number,
                labels: ['epic-pr']
              });
            }

  close-sub-issues-on-epic-pr-merge:
    runs-on: ubuntu-latest
    if: |
      github.event.pull_request &&
      github.event.action == 'closed' &&
      github.event.pull_request.merged == true &&
      contains(github.event.pull_request.labels.*.name, 'epic-pr')
    steps:
      - name: Close Completed Sub-Issues
        uses: actions/github-script@v7
        with:
          script: |
            const pr = context.payload.pull_request;
            const body = pr.body || '';
            
            // Extract epic number
            const epicMatch = body.match(/Closes #(\d+)/);
            if (!epicMatch) return;
            
            const epicNumber = epicMatch[1];
            
            // Get all sub-issues for this epic
            const { data: allIssues } = await github.rest.issues.listForRepo({
              owner: context.repo.owner,
              repo: context.repo.repo,
              labels: 'sub-issue',
              state: 'open'
            });
            
            const subIssues = allIssues.filter(i => 
              i.body && i.body.includes(`#${epicNumber}`)
            );
            
            // Close all open sub-issues
            for (const issue of subIssues) {
              await github.rest.issues.update({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: issue.number,
                state: 'closed'
              });
              
              await github.rest.issues.createComment({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: issue.number,
                body: `Closed automatically as parent epic #${epicNumber} was merged.`
              });
            }
```

### Useful Git Commands

```bash
# View all branches for an epic
git branch -a | grep "epic/204"

# See changes between epic branch and main
git diff main...epic/204-theme-editor

# List commits unique to epic branch
git log main..epic/204-theme-editor --oneline

# Find when a file was changed in epic
git log epic/204-theme-editor -- path/to/file.ts

# Cherry-pick specific commit to another branch
git cherry-pick <commit-hash>

# Rebase sub-issue branch on updated epic branch
git checkout epic/204/201-autosave
git rebase epic/204-theme-editor

# Interactive rebase to clean up commits
git rebase -i HEAD~5

# View all PRs for an epic (using GitHub CLI)
gh pr list --label "epic-204"

# View epic progress (using GitHub CLI)
gh issue view 204

# Create sub-issue branch from epic branch
gh repo clone owner/repo
cd repo
git checkout epic/204-theme-editor
git checkout -b epic/204/205-new-feature
git push -u origin epic/204/205-new-feature
gh pr create --base epic/204-theme-editor --title "feat: new feature"
```

### GitHub CLI Aliases

Add to `~/.config/gh/config.yml`:

```yaml
aliases:
  epic-create: |
    issue create --label "epic,size: large" --template "epic.yml"
  
  sub-create: |
    issue create --label "sub-issue" --template "sub-issue.yml"
  
  epic-view: |
    !gh issue view "$1" && gh issue list --label "sub-issue" --search "in:body #$1"
  
  epic-progress: |
    !gh issue list --label "sub-issue" --search "in:body #$1" --json number,title,state --template '{{range .}}{{.number}} {{.title}} [{{.state}}]{{"\n"}}{{end}}'
```

Usage:
```bash
gh epic-create
gh sub-create
gh epic-view 204
gh epic-progress 204
```

## Real-World Examples

### Example 1: Theme Editor Epic (#204)

**Context**: Building a complete theme editor for a SaaS platform.

**Epic Structure**:
- Epic Issue: #204
- Epic Branch: `epic/204-theme-editor`
- Duration: 6 weeks
- Team Size: 4 developers

**Sub-Issues**:

| # | Title | Branch | Days | Status |
|---|-------|--------|------|--------|
| 201 | Autosave functionality | epic/204/201-autosave | 3 | ✅ Merged |
| 202 | Drag-and-drop reordering | epic/204/202-dnd | 4 | ✅ Merged |
| 203 | Block-level editing | epic/204/203-blocks | 5 | ✅ Merged |
| 205 | Undo/redo support | epic/204/205-undo-redo | 3 | ✅ Merged |
| 206 | Theme settings panel | epic/204/206-settings | 4 | ✅ Merged |
| 207 | Color picker component | epic/204/207-colors | 2 | ✅ Merged |

**PR Timeline**:

1. Week 1-2: PRs #301, #302 (autosave, DnD) merged to epic branch
2. Week 3-4: PRs #303, #304 (blocks, undo) merged to epic branch
3. Week 5: PRs #305, #306 (settings, colors) merged to epic branch
4. Week 6: Integration testing, bug fixes
5. Week 6 end: Epic PR #350 merged to main

**Lessons Learned**:
- Keeping epic branch in sync with main prevented major merge conflicts
- Small, focused PRs (avg 350 lines) made reviews faster
- Daily standups about epic progress kept team aligned
- Early integration testing caught issues before final merge

### Example 2: API Redesign Epic (#180)

**Context**: Redesigning API endpoints for better performance.

**Epic Structure**:
- Epic Issue: #180
- Epic Branch: `epic/180-api-redesign`
- Duration: 8 weeks
- Team Size: 3 backend developers

**Unique Challenges**:
- Breaking changes required
- Database migrations needed
- Multiple dependent services

**Strategy Used**:
- Feature flags for new API endpoints
- Parallel running of old and new APIs
- Gradual migration of clients
- Independent sub-issues could deploy to main

**Sub-Issues Deployed Independently**:
- #181: New authentication flow (week 2) → deployed to main directly
- #185: Improved caching layer (week 4) → deployed to main directly

**Sub-Issues Kept in Epic Branch**:
- #182: Breaking changes to user endpoints → stayed in epic until complete
- #183: Database schema migration → stayed in epic until complete

**Final Integration**:
- Week 7: Epic PR created after all sub-issues complete
- Week 8: Staged rollout with feature flags
- Post-launch: Old API deprecated after 2 months

### Example 3: Mobile App Support Epic (#150)

**Context**: Adding mobile app support to web-only platform.

**Epic Structure**:
- Epic Issue: #150
- Epic Branch: `epic/150-mobile-support`
- Duration: 10 weeks
- Team Size: 5 developers (2 mobile, 3 backend)

**Unique Approach**:
- Separate mobile and backend tracks
- Mobile track branched from epic independently
- Backend sub-issues merged to epic first
- Mobile integration happened in final phase

**Branch Structure**:
```
main
  └── epic/150-mobile-support
        ├── epic/150/backend-151-api-adaptation
        ├── epic/150/backend-152-push-notifications
        ├── epic/150/mobile-153-ios-app
        └── epic/150/mobile-154-android-app
```

**Coordination**:
- Weekly integration meetings
- Shared API contract defined upfront
- Backend deployed first, mobile followed
- Beta testing with subset of users

## Conclusion

Managing Epic issues with sub-issues requires:

1. **Clear Planning**: Break work into manageable chunks with clear dependencies
2. **Structured Branching**: Use three-tier branch strategy for isolation and integration
3. **Disciplined PRs**: Keep PRs focused, well-documented, and thoroughly reviewed
4. **Consistent Communication**: Update progress regularly and involve stakeholders
5. **Automation**: Use GitHub Actions to track progress and maintain consistency
6. **Flexibility**: Adapt the process to your team's needs and constraints

By following these practices, you'll be able to:
- Deliver large features incrementally and safely
- Enable parallel development across team members
- Maintain high code quality through focused reviews
- Track progress transparently for all stakeholders
- Reduce risk through early integration and testing
- Learn and improve continuously from each epic

Remember: The goal is not perfection, but continuous improvement. Start with the basics, and evolve your process as your team grows and learns.

## Additional Resources

- [GitHub Docs: About Issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/about-issues)
- [GitHub Docs: About Pull Requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests)
- [GitHub Docs: About Branches](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-branches)
- [GitHub CLI Documentation](https://cli.github.com/manual/)
- [Atlassian: Git Branching Strategy](https://www.atlassian.com/git/tutorials/comparing-workflows)

---

*Last Updated: 2026-02-08*
*Version: 1.0*
*Maintained by: StormCom Engineering Team*
