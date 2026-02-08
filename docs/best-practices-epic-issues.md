## Best Practices for Working with Epic Issues and Sub-Issues in GitHub

> **📚 Comprehensive Guides Available**
> 
> This document provides a quick overview of best practices. For detailed guidance, see:
> - **[Epic Issue & PR Workflow Guide](./epic-issue-pr-workflow-guide.md)** - Complete guide with templates, examples, and automation
> - **[Epic Workflow Diagrams](./epic-workflow-diagrams.md)** - Visual representations of all workflows
> - **[Epic Quick Reference](./epic-quick-reference.md)** - Quick lookup for daily use
> 
> See also:
> - Issue Templates: `.github/ISSUE_TEMPLATE/epic.yml` and `.github/ISSUE_TEMPLATE/sub-issue.yml`
> - PR Template: `.github/PULL_REQUEST_TEMPLATE.md`
> - Automation: `.github/workflows/epic-progress-tracker.yml`

When dealing with an Epic Issue (like Issue #204) that encompasses multiple sub-issues (like Issues #201, #202, and #203), it's essential to follow a structured approach to ensure clarity, organization, and effective collaboration. Here are some best practices to consider:

### 1. **Create a Dedicated Branch for the Epic**
   - **Branch Naming**: Create a branch specifically for the Epic Issue, e.g., `feature/204-theme-editor-epic`. This branch will serve as the main integration point for all related sub-issues.
   - **Base Branch**: Ensure this branch is created from the `main` branch to keep it up to date with the latest changes.

### 2. **Open Pull Requests for Each Sub-Issue**
   - **Sub-Issue Branches**: For each sub-issue (e.g., #201, #202, #203), create separate branches from the Epic branch. For example:
     - `feature/204-201-autosave`
     - `feature/204-202-dnd`
     - `feature/204-203-block-level-editing`
   - **Pull Requests**: Open a pull request for each sub-issue branch targeting the Epic branch. This allows for focused reviews and discussions on each specific feature or fix.

### 3. **Link Pull Requests to the Epic Issue**
   - In the description of each sub-issue PR, reference the Epic Issue (e.g., `Related to #204`). This creates a clear connection between the sub-issues and the overarching Epic, making it easier for reviewers to understand the context.

### 4. **Regularly Update the Epic Issue**
   - As progress is made on the sub-issues, update the Epic Issue with status updates, links to PRs, and any relevant discussions. This keeps all stakeholders informed about the overall progress and any blockers.

### 5. **Merge Strategy**
   - Once all sub-issue PRs are approved and merged into the Epic branch, create a final PR to merge the Epic branch back into the `main` branch. This ensures that all related changes are consolidated and reviewed together.

### 6. **Use Labels and Milestones**
   - Utilize GitHub labels to categorize issues and PRs (e.g., `enhancement`, `type:epic`, `type:story`). This helps in filtering and tracking progress.
   - If your team uses milestones, consider adding a milestone for the Theme Editor to track the overall progress of the Epic and its sub-issues.

### 7. **Communicate with the Team**
   - Regularly communicate with your team about the status of the Epic and sub-issues. Use comments in the Epic Issue to ask for feedback or raise concerns.

### Conclusion
By following these best practices, you can effectively manage the development of features that are part of a larger Epic Issue. This structured approach not only enhances collaboration but also ensures that all changes are well-documented and easily traceable.