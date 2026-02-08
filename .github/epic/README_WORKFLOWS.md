# GitHub Workflow Documentation

This directory contains comprehensive guides for managing GitHub workflows, particularly for Epic issues and Pull Requests.

## 📚 Documentation Index

### Epic & Sub-Issue Workflow

| Document | Purpose | Audience |
|----------|---------|----------|
| [**EPIC_204_RESPONSE.md**](./EPIC_204_RESPONSE.md) | Direct answer to "Should I create a PR for Epic #204?" | Developers working on Theme Editor |
| [**EPIC_WORKFLOW_QUICK_REFERENCE.md**](./EPIC_WORKFLOW_QUICK_REFERENCE.md) | One-page cheat sheet for Epic workflows | Quick lookup reference |
| [**EPIC_WORKFLOW_GUIDE.md**](./EPIC_WORKFLOW_GUIDE.md) | Complete guide with examples and best practices | Comprehensive learning |
| [**EPIC_WORKFLOW_DIAGRAM.md**](./EPIC_WORKFLOW_DIAGRAM.md) | Visual diagrams and flowcharts | Visual learners |
| [**EPIC_204_TEMPLATE.md**](./EPIC_204_TEMPLATE.md) | Template for updating Epic #204 description | Issue maintainers |

---

## 🚀 Quick Start

### New to Epic Issues?
Start here: [EPIC_WORKFLOW_QUICK_REFERENCE.md](./EPIC_WORKFLOW_QUICK_REFERENCE.md)

### Working on Theme Editor (Epic #204)?
Read this: [EPIC_204_RESPONSE.md](./EPIC_204_RESPONSE.md)

### Need Visual Diagrams?
See: [EPIC_WORKFLOW_DIAGRAM.md](./EPIC_WORKFLOW_DIAGRAM.md)

### Want Complete Details?
Full guide: [EPIC_WORKFLOW_GUIDE.md](./EPIC_WORKFLOW_GUIDE.md)

---

## 🎯 The Golden Rule

> **Epic issues are for TRACKING only. Create separate PRs for each sub-issue, NOT a single PR for the Epic.**

### ❌ Don't Do This
```
Epic #204
  └── PR for Epic #204 (BAD!)
```

### ✅ Do This
```
Epic #204 (tracking only)
  ├── Issue #201 → PR #305
  ├── Issue #202 → PR #306
  └── Issue #203 → PR #307
```

---

## 📖 Common Scenarios

### Scenario 1: Starting a New Epic
1. Create Epic issue with task list
2. Create sub-issues for each work item
3. Link sub-issues in Epic description
4. **Do NOT** create a PR for the Epic

**See:** [EPIC_WORKFLOW_GUIDE.md - Epic Issue Setup](./EPIC_WORKFLOW_GUIDE.md#what-is-an-epic-issue)

### Scenario 2: Implementing a Sub-Issue
1. Create feature branch from `main`
2. Implement changes
3. Create PR with "Closes #XXX" (sub-issue number)
4. Reference Epic with "Part of #204"
5. Merge PR (auto-closes sub-issue)

**See:** [EPIC_204_RESPONSE.md - Step-by-Step](./EPIC_204_RESPONSE.md#step-by-step-implementation)

### Scenario 3: Handling Dependencies Between Sub-Issues
- **Preferred:** Merge sequentially (P0 → P1 → P2)
- **Alternative:** Base P2 on P1 branch, rebase onto `main` after P1 merges

**See:** [EPIC_204_RESPONSE.md - Dependencies](./EPIC_204_RESPONSE.md#what-about-dependencies)

### Scenario 4: Closing the Epic
1. Wait for all sub-issue PRs to merge
2. Verify all tasks are complete
3. Add summary comment
4. Manually close the Epic

**See:** [EPIC_WORKFLOW_GUIDE.md - Epic Closure](./EPIC_WORKFLOW_GUIDE.md#when-should-i-close-the-epic)

---

## 🔍 FAQ

### Q: Should I create a PR for an Epic issue?
**A:** No. Epic issues are for tracking only.

### Q: Can I work on multiple sub-issues in one PR?
**A:** Avoid it. Keep PRs focused on a single sub-issue.

### Q: Should sub-issue branches be based off each other?
**A:** Generally no. Base all on `main` for independent work.

### Q: When do I close the Epic?
**A:** Manually, after all sub-issues are complete and merged.

**More FAQs:** See [EPIC_WORKFLOW_GUIDE.md - FAQ Section](./EPIC_WORKFLOW_GUIDE.md#faq)

---

## 📊 Current Epic: Theme Editor (#204)

### Structure
```
Epic #204: Theme Editor Implementation
  ├── Issue #201: P0 Critical (Build, Autosave, Hygiene)
  ├── Issue #202: P1 High Priority (DnD, Sections, Settings)
  └── Issue #203: P2 Medium (Blocks, Media, Versions)
```

### Recommended Branch Names
```bash
feature/theme-editor-p0-#201
feature/theme-editor-p1-#202
feature/theme-editor-p2-#203
```

### PR Strategy
- Create separate PRs for #201, #202, #203
- Each PR closes its specific sub-issue
- Reference Epic in PR description: "Part of #204"
- No PR for Epic #204 itself

**Detailed Plan:** [EPIC_204_RESPONSE.md](./EPIC_204_RESPONSE.md)

---

## 🛠 Tools & Commands

### GitHub CLI Examples

```bash
# View Epic
gh issue view 204

# View Sub-Issue
gh issue view 201

# Create PR for Sub-Issue
gh pr create \
  --title "feat(editor): P0 critical fixes (#201)" \
  --body "Closes #201\n\nPart of #204"

# Check PR Status
gh pr status

# Close Epic (after all sub-issues complete)
gh issue close 204 --comment "All sub-issues complete"
```

### Git Workflow

```bash
# Start P0 work
git checkout main
git pull
git checkout -b feature/theme-editor-p0-#201

# After P0 merged, start P1
git checkout main
git pull
git checkout -b feature/theme-editor-p1-#202

# After P1 merged, start P2
git checkout main
git pull
git checkout -b feature/theme-editor-p2-#203
```

---

## 📝 Templates

### PR Description Template
```markdown
## Related Issue
Closes #XXX

## Summary
[Brief description]

## Changes
- [x] Change 1
- [x] Change 2

## Testing
- [ ] Tests pass
- [ ] Manually verified

## Epic Context
Part of #204 (Theme Editor Epic)
```

### Epic Issue Template
See: [EPIC_204_TEMPLATE.md](./EPIC_204_TEMPLATE.md)

---

## 🤝 Contributing

When contributing to Epic-tracked features:

1. ✅ Read the Epic issue for context
2. ✅ Pick a sub-issue to work on
3. ✅ Create feature branch from `main`
4. ✅ Create PR that closes the sub-issue
5. ✅ Reference the Epic in PR description
6. ❌ Do NOT create a PR for the Epic itself

---

## 📚 Additional Resources

### Internal Documentation
- [Copilot Setup Guide](./COPILOT_SETUP_COMPLETE.md)
- [Workflow Templates](./workflows/)
- [Agent Definitions](./agents/)

### External Resources
- [GitHub Issues Best Practices](https://docs.github.com/en/issues/tracking-your-work-with-issues/about-issues)
- [Linking PRs to Issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/linking-a-pull-request-to-an-issue)
- [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects)

---

## 📞 Questions?

- For Epic workflow questions: See [EPIC_WORKFLOW_GUIDE.md](./EPIC_WORKFLOW_GUIDE.md)
- For Theme Editor specific questions: See [EPIC_204_RESPONSE.md](./EPIC_204_RESPONSE.md)
- For quick reference: See [EPIC_WORKFLOW_QUICK_REFERENCE.md](./EPIC_WORKFLOW_QUICK_REFERENCE.md)

---

## 🔄 Document Updates

| Date | Document | Change |
|------|----------|--------|
| 2026-02-08 | All Epic docs | Initial creation |

---

**Last Updated:** 2026-02-08
**Maintainer:** Development Team
**Status:** ✅ Active
