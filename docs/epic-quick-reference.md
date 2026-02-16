# Epic Issue Management Quick Reference

A condensed guide for quick lookup during daily work with Epic issues and sub-issues.

## Quick Decision Tree

```
New work item?
├─ < 1 week → Single issue, direct PR to main
├─ 1-2 weeks → Large issue with checklist
└─ > 2 weeks → CREATE EPIC
```

## Creating an Epic

### 1. Use the Template
- Go to Issues → New Issue → "Epic Issue" template
- Fill required fields: name, overview, business value, metrics
- Set priority and estimate

### 2. Plan Sub-Issues
```markdown
Phase 1: Foundation (Week 1-2)
- [ ] Sub-task 1 (3 days)
- [ ] Sub-task 2 (2 days)

Phase 2: Core (Week 3-4)
- [ ] Sub-task 3 (4 days)
```

### 3. Create Epic Branch
```bash
git checkout main
git pull
git checkout -b epic/204-theme-editor
git push -u origin epic/204-theme-editor
```

## Working on Sub-Issues

### 1. Create Sub-Issue
- Use "Sub-Issue (Epic Feature)" template
- Link to parent epic: `#204`
- Set phase, priority, estimate

### 2. Create Branch from Epic
```bash
git checkout epic/204-theme-editor
git pull
git checkout -b epic/204/201-autosave
git push -u origin epic/204/201-autosave
```

### 3. Open PR to Epic Branch
```bash
gh pr create \
  --base epic/204-theme-editor \
  --title "feat(epic-204): Implement autosave" \
  --body "Closes #201, Part of #204"
```

### 4. After Merge
- Update epic issue progress
- Delete your branch
- Move to next sub-issue

## Merging Epic to Main

### Pre-Merge Checklist
- [ ] All sub-issues closed
- [ ] Integration tests pass
- [ ] Performance benchmarks met
- [ ] Documentation updated
- [ ] Stakeholder approval

### Create Epic PR
```bash
git checkout epic/204-theme-editor
git pull origin main  # Sync with main first
git push origin epic/204-theme-editor

gh pr create \
  --base main \
  --title "[EPIC] Theme Editor (#204)" \
  --body "Closes #204\n\nAll sub-issues completed..."
```

## Branch Naming Conventions

```
Epic Branch:
epic/{issue-number}-{short-description}
Example: epic/204-theme-editor

Sub-Issue Branch:
epic/{epic-number}/{sub-issue-number}-{description}
Example: epic/204/201-autosave
```

## Git Commands Cheat Sheet

### Keep Epic Updated
```bash
# Update epic with main changes
git checkout epic/204-theme-editor
git pull origin main
git push origin epic/204-theme-editor
```

### Update Sub-Issue with Epic
```bash
# Update sub-issue with epic changes
git checkout epic/204/201-autosave
git pull origin epic/204-theme-editor
git push origin epic/204/201-autosave
```

### View Epic Progress
```bash
# List all branches for epic
git branch -a | grep "epic/204"

# See changes between epic and main
git diff main...epic/204-theme-editor --stat

# List commits unique to epic
git log main..epic/204-theme-editor --oneline
```

### Cleanup After Merge
```bash
# Delete local epic branch
git branch -d epic/204-theme-editor

# Delete remote epic branch
git push origin --delete epic/204-theme-editor
```

## GitHub CLI Commands

### Epic Management
```bash
# View epic and its sub-issues
gh issue view 204

# List all sub-issues for an epic
gh issue list --label "sub-issue" --search "in:body #204"

# Create new sub-issue
gh issue create --label "sub-issue" --template "sub-issue.yml"
```

### PR Management
```bash
# List PRs for an epic
gh pr list --base epic/204-theme-editor

# View PR details
gh pr view 301

# Merge PR with squash
gh pr merge 301 --squash --delete-branch
```

## Merge Strategies

| PR Type | Target | Strategy | When |
|---------|--------|----------|------|
| Sub-Issue | Epic Branch | Squash | Keep epic branch clean |
| Epic | Main Branch | Merge Commit | Preserve epic history |
| Hotfix | Epic/Main | Squash | Quick fix |

## PR Size Guidelines

| Size | Lines Changed | Review Time | Action |
|------|---------------|-------------|--------|
| Small | < 200 | 15-30 min | Ideal ✅ |
| Medium | 200-500 | 30-60 min | Good |
| Large | 500-1000 | 1-2 hours | Consider splitting |
| X-Large | > 1000 | 2+ hours | Must split ❌ |

## Common Issues & Solutions

### Issue: Epic branch diverged from main
```bash
# Solution: Merge main into epic branch
git checkout epic/204-theme-editor
git pull origin main
# Resolve conflicts
git push origin epic/204-theme-editor
```

### Issue: Sub-issue branch outdated
```bash
# Solution: Update from epic
git checkout epic/204/201-autosave
git pull origin epic/204-theme-editor
git push origin epic/204/201-autosave
```

### Issue: Merge conflict in PR
```bash
# Solution: Update branch with target
git checkout epic/204/201-autosave
git pull origin epic/204-theme-editor
# Resolve conflicts in editor
git add .
git commit -m "Resolve merge conflicts"
git push origin epic/204/201-autosave
```

### Issue: Need to update PR after review
```bash
# Solution: Push more commits
git checkout epic/204/201-autosave
# Make changes
git add .
git commit -m "Address review comments"
git push origin epic/204/201-autosave
# PR updates automatically
```

### Issue: Wrong base branch for PR
```bash
# Solution: Use GitHub UI
# Go to PR → Edit → Change base branch
# Or close PR and create new one with correct base
```

## Label Reference

### Required Labels (Every Issue Needs)
- Component: `frontend`, `backend`, `infrastructure`
- Size: `size: small`, `size: medium`, `size: large`, `epic`
- Phase: `phase-1-mvp`, `phase-2-enhanced`

### Epic-Specific Labels
- `epic` - Main epic issue
- `sub-issue` - Sub-issue of an epic
- `epic-pr` - PR that merges epic to main
- `sub-issue-pr` - PR that merges sub-issue to epic
- `epic-related` - Any work related to an epic

### Priority Labels
- `priority: high` - Must complete ASAP
- `priority: medium` - Normal priority
- `priority: low` - Nice to have

## Review Checklist

### Sub-Issue PR Review
- [ ] Code follows project conventions
- [ ] Tests added and passing
- [ ] No breaking changes
- [ ] Documentation updated
- [ ] Small enough to review (< 500 lines)
- [ ] Linked to sub-issue and epic

### Epic PR Review
- [ ] All sub-issues closed
- [ ] Integration tests pass
- [ ] Performance acceptable
- [ ] Security review complete
- [ ] Documentation complete
- [ ] Stakeholder approval
- [ ] Deployment plan ready

## Automation Features

### Automatic Progress Tracking
- Epic progress updates when sub-issue closes
- Comment added to epic on sub-issue completion
- Progress percentage calculated automatically

### Automatic PR Labeling
- Size label based on lines changed
- Epic-related labels based on content
- Component labels based on files changed

### Automatic Cleanup
- Sub-issues closed when epic merges
- Comments added explaining closure
- Epic marked complete

## Best Practices Summary

### DO ✅
- Break epics into 3-10 sub-issues
- Keep sub-issues to 1-5 days each
- Update epic branch with main regularly
- Write descriptive PR titles
- Link issues in PR descriptions
- Request reviews promptly
- Delete branches after merge

### DON'T ❌
- Create epics for < 2 weeks work
- Let epic diverge > 1 week from main
- Create PRs > 1000 lines
- Self-merge without approval
- Leave branches for > 1 week after merge
- Skip integration testing

## Communication Templates

### Epic Kickoff Message
```markdown
🚀 **Epic #204 Started: Theme Editor**

**Duration**: 6 weeks
**Team**: @dev1, @dev2, @dev3

**Phases**:
- Phase 1 (Week 1-2): Foundation
- Phase 2 (Week 3-4): Core Features
- Phase 3 (Week 5-6): Enhancement

**Epic Branch**: `epic/204-theme-editor`

**Next Steps**:
- [ ] @dev1 - Start #201 (autosave)
- [ ] @dev2 - Start #202 (drag-drop)
- [ ] @dev3 - Review architecture doc

Let's ship it! 🎯
```

### Sub-Issue Completion Message
```markdown
✅ **Sub-Issue #201 Completed**

**Time**: 3 days (as estimated)
**PR**: #301 (merged to epic branch)

**What Changed**:
- Implemented autosave hook
- Added debouncing
- Created status indicator

**Next**: Moving to #202 (drag-drop)
```

### Epic Completion Message
```markdown
🎉 **Epic #204 Complete: Theme Editor**

**Stats**:
- Duration: 6 weeks (on time)
- Sub-Issues: 6/6 completed
- PRs: 7 total (6 sub-issues + 1 epic)
- Lines Changed: ~3,500

**Deployed**: v2.1.0-theme-editor

**Success Metrics**:
- ✅ 92% users complete edit < 5 min (target: 90%)
- ✅ 87ms avg save time (target: < 100ms)
- ✅ 89% satisfaction (target: 85%)

Great work, team! 🎊
```

## Resources

- **Full Guide**: [epic-issue-pr-workflow-guide.md](./epic-issue-pr-workflow-guide.md)
- **Visual Diagrams**: [epic-workflow-diagrams.md](./epic-workflow-diagrams.md)
- **GitHub Docs**: [About Issues](https://docs.github.com/en/issues)
- **Git Docs**: [About Branches](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging)

---

**Last Updated**: 2026-02-08  
**Version**: 1.0  
**Quick Access**: Bookmark this page for daily reference
