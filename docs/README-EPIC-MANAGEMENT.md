# Epic Issue Management Documentation

This directory contains comprehensive documentation for managing Epic issues with sub-issues in GitHub, including structured approaches for pull requests and team collaboration.

## 📖 Documentation Overview

### Quick Start
Start here if you're new to Epic issue management:
1. **[Epic Quick Reference](./epic-quick-reference.md)** - Quick lookup guide for daily use
2. **[Best Practices](./best-practices-epic-issues.md)** - Original best practices overview

### Complete Guides
Comprehensive documentation for deep understanding:
- **[Epic Issue & PR Workflow Guide](./epic-issue-pr-workflow-guide.md)** - Complete guide covering:
  - Epic issue structure and templates
  - Three-tier branching strategy
  - Pull request workflows (4 different patterns)
  - Issue and PR templates
  - Best practices and anti-patterns
  - Automation with GitHub Actions
  - Real-world examples from 3 different epics

### Visual Learning
Diagrams and visual representations:
- **[Epic Workflow Diagrams](./epic-workflow-diagrams.md)** - 10 visual diagrams including:
  - Branch strategy diagrams
  - Sequence diagrams for PR workflows
  - State flow diagrams
  - Decision trees
  - Team collaboration flows

## 🎯 Use Cases

### I want to...

#### Create a new Epic
1. Read: [Epic Quick Reference - Creating an Epic](./epic-quick-reference.md#creating-an-epic)
2. Use template: `.github/ISSUE_TEMPLATE/epic.yml`
3. Follow: [Epic Issue Structure](./epic-issue-pr-workflow-guide.md#epic-issue-structure)

#### Work on a sub-issue
1. Read: [Epic Quick Reference - Working on Sub-Issues](./epic-quick-reference.md#working-on-sub-issues)
2. Use template: `.github/ISSUE_TEMPLATE/sub-issue.yml`
3. Follow: [Sub-Issue PR Workflow](./epic-issue-pr-workflow-guide.md#workflow-1-sub-issue-pr--epic-branch)

#### Merge an Epic to main
1. Read: [Epic Quick Reference - Merging Epic to Main](./epic-quick-reference.md#merging-epic-to-main)
2. Follow: [Epic PR Workflow](./epic-issue-pr-workflow-guide.md#workflow-2-epic-pr--main-branch)
3. Review: [Epic PR Checklist](./epic-issue-pr-workflow-guide.md#workflow-2-epic-pr--main-branch)

#### Understand the branching strategy
1. View: [Three-Tier Branch Strategy Diagram](./epic-workflow-diagrams.md#1-three-tier-branch-strategy)
2. Read: [Branching Strategy Guide](./epic-issue-pr-workflow-guide.md#branching-strategy)

#### Set up automation
1. Review: [GitHub Actions Workflow](./epic-issue-pr-workflow-guide.md#github-actions-workflow-for-epic-management)
2. Install: `.github/workflows/epic-progress-tracker.yml` (already in place)
3. Understand: [Epic Progress Tracking Automation Diagram](./epic-workflow-diagrams.md#7-epic-progress-tracking-automation)

## 🔧 GitHub Templates

All templates are ready to use:

### Issue Templates
Located in `.github/ISSUE_TEMPLATE/`:
- **`epic.yml`** - For creating new Epic issues
- **`sub-issue.yml`** - For creating sub-issues within an Epic

### PR Template
Located in `.github/`:
- **`PULL_REQUEST_TEMPLATE.md`** - Standardized PR description format

### GitHub Actions
Located in `.github/workflows/`:
- **`epic-progress-tracker.yml`** - Automated progress tracking and labeling

## 📊 Workflow Diagrams

The documentation includes 10 comprehensive diagrams (view in [epic-workflow-diagrams.md](./epic-workflow-diagrams.md)):

1. **Three-Tier Branch Strategy** - Hierarchical branch relationships
2. **Sub-Issue PR Workflow** - Sequence diagram for sub-issue merges
3. **Epic PR Workflow** - Complete epic integration process
4. **Epic Lifecycle Timeline** - Gantt chart showing realistic timelines
5. **Issue State Flow** - State machine for issue lifecycle
6. **PR Merge Strategy Decision Tree** - When to use which merge strategy
7. **Epic Progress Tracking Automation** - How automation works
8. **Team Collaboration Workflow** - Multi-developer coordination
9. **Decision Matrix** - When to use Epics vs. regular issues
10. **Branch Protection and CI/CD Flow** - Testing requirements by branch type

## 🎓 Learning Path

### Beginner
1. Start with [Best Practices](./best-practices-epic-issues.md)
2. Review [Three-Tier Branch Strategy diagram](./epic-workflow-diagrams.md#1-three-tier-branch-strategy)
3. Use [Epic Quick Reference](./epic-quick-reference.md) for daily tasks

### Intermediate
1. Study [Complete Workflow Guide](./epic-issue-pr-workflow-guide.md)
2. Review all [Visual Diagrams](./epic-workflow-diagrams.md)
3. Understand [Automation setup](./epic-issue-pr-workflow-guide.md#automation--tools)

### Advanced
1. Customize [GitHub Actions workflow](./epic-issue-pr-workflow-guide.md#github-actions-workflow-for-epic-management)
2. Study [Real-World Examples](./epic-issue-pr-workflow-guide.md#real-world-examples)
3. Adapt templates to your team's needs

## 🛠️ Quick Commands

Essential git commands for Epic management:

```bash
# Create epic branch
git checkout -b epic/204-theme-editor

# Create sub-issue branch
git checkout -b epic/204/201-autosave

# Update epic with main
git checkout epic/204-theme-editor && git pull origin main

# View epic progress
git log main..epic/204-theme-editor --oneline
```

See [Git Commands Cheat Sheet](./epic-quick-reference.md#git-commands-cheat-sheet) for more.

## 📝 Best Practices Summary

### DO ✅
- Break epics into 3-10 sub-issues (1-5 days each)
- Keep epic branch synced with main regularly
- Write small, focused PRs (< 500 lines)
- Use descriptive branch and PR names
- Link issues in PR descriptions
- Delete branches after merging

### DON'T ❌
- Create epics for work < 2 weeks
- Let epic branch diverge > 1 week from main
- Create PRs > 1000 lines
- Self-merge without approval
- Skip integration testing
- Leave stale branches

Full list in [Best Practices section](./epic-issue-pr-workflow-guide.md#best-practices).

## 🤝 Contributing

To improve this documentation:
1. Identify gaps or unclear sections
2. Propose changes via PR
3. Update relevant diagrams in [epic-workflow-diagrams.md](./epic-workflow-diagrams.md)
4. Keep [Quick Reference](./epic-quick-reference.md) concise

## 📚 Related Resources

### Repository-Specific
- `.github/prompts/breakdown-epic-pm.prompt.md` - Epic PRD creation prompt
- `.github/prompts/breakdown-epic-arch.prompt.md` - Epic architecture specification prompt
- `.github/prompts/create-github-issues-feature-from-implementation-plan.prompt.md` - Issue creation from plans
- `.github/agents/se-product-manager-advisor.agent.md` - Product management guidance

### External Resources
- [GitHub Docs: About Issues](https://docs.github.com/en/issues)
- [GitHub Docs: About Pull Requests](https://docs.github.com/en/pull-requests)
- [GitHub CLI Documentation](https://cli.github.com/manual/)
- [Atlassian: Git Branching Strategies](https://www.atlassian.com/git/tutorials/comparing-workflows)

## 🔄 Documentation Versions

- **v1.0** (2026-02-08) - Initial comprehensive documentation
  - Complete workflow guide
  - Visual diagrams
  - Quick reference
  - GitHub templates
  - Automation workflows

---

**Maintained by**: StormCom Engineering Team  
**Last Updated**: 2026-02-08  
**Questions?**: Open an issue with label `documentation`
