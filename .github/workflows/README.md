# GitHub Agentic Workflows

This directory contains GitHub Agentic Workflows (gh-aw) that automate various tasks using AI agents.

## Workflows

### Weekly Research Workflow

**File**: `weekly-research.md`  
**Compiled**: `weekly-research.lock.yml`

This workflow performs automated weekly research to provide industry insights and competitive analysis.

#### Configuration

- **Schedule**: Runs every Monday at 6:00 AM UTC
- **Engine**: GitHub Copilot
- **Models**:
  - Agent Model: `gpt-4.1` (for main research and analysis)
  - Detection Model: `gpt-5-mini` (for content detection and filtering)
- **Timeout**: 15 minutes
- **Stop After**: 1 month (configurable in workflow file)

#### What It Does

The workflow performs comprehensive research including:

1. **Repository Analysis**
   - Reviews latest code changes
   - Analyzes recent issues and pull requests
   - Identifies patterns and trends

2. **Industry Research**
   - Scans software industry news sources
   - Tracks relevant web trends
   - Monitors competitor activity

3. **Academic Research**
   - Searches for related research papers
   - Reviews academic publications on arXiv and Google Scholar

4. **Business Intelligence**
   - Identifies market opportunities
   - Performs competitive analysis
   - Generates new ideas and insights

#### Output

Creates a new GitHub Discussion with:
- Title prefix: "Weekly Research"
- Category: "ideas"
- Comprehensive markdown report containing:
  - Industry news and trends
  - Related products and competitive analysis
  - Research papers and academic findings
  - New ideas and opportunities
  - Market analysis
  - Tool usage summary (in collapsed section)

#### Manual Trigger

You can manually trigger the workflow:

1. Go to Actions tab in GitHub
2. Select "Weekly Research" workflow
3. Click "Run workflow"
4. Select branch and click "Run workflow"

#### Modifying the Workflow

To modify the workflow:

1. Edit the source file: `.github/workflows/weekly-research.md`
2. Compile the workflow:
   ```bash
   gh aw compile weekly-research
   ```
3. Commit both the `.md` and `.lock.yml` files

**Important**: Never manually edit the `.lock.yml` file - it's auto-generated.

#### Network Access

The workflow has access to the following domains:
- news.ycombinator.com (Hacker News)
- vercel.com (Vercel platform)
- nextjs.org (Next.js documentation)
- arxiv.org (Research papers)
- scholar.google.com (Google Scholar)
- api.github.com (GitHub API)
- raw.githubusercontent.com (GitHub raw content)

#### Required Secrets

- `GH_AW_GITHUB_TOKEN`: GitHub personal access token with discussion write permissions

## Tools and Technologies

### GitHub Agentic Workflows (gh-aw)

Version: **v0.42.7**

GitHub Agentic Workflows is a framework for creating AI-powered automation workflows in GitHub Actions.

#### Installation

```bash
curl -sL https://raw.githubusercontent.com/github/gh-aw/main/install-gh-aw.sh | bash
```

#### Verify Installation

```bash
gh aw version
```

#### Common Commands

```bash
# Compile a workflow
gh aw compile <workflow-name>

# Validate a workflow
gh aw compile <workflow-name> --validate

# View workflow logs
gh aw logs <workflow-name>

# Audit a workflow run
gh aw audit <run-id>
```

## File Structure

```
.github/workflows/
├── README.md                    # This file
├── weekly-research.md           # Workflow source (edit this)
├── weekly-research.lock.yml     # Compiled workflow (auto-generated)
├── agentics/                    # Additional workflow configurations
├── agentics-maintenance.yml     # Maintenance workflow
└── copilot-setup-steps.yml      # Setup workflow
```

## References

- [GitHub Agentic Workflows Documentation](https://github.com/github/gh-aw)
- [Creating Workflows Guide](https://raw.githubusercontent.com/github/gh-aw/main/create.md)
- [Workflow Examples](https://github.github.io/gh-aw/examples/)

## Contributing

When adding or modifying workflows:

1. Follow the [create.md](https://raw.githubusercontent.com/github/gh-aw/main/create.md) guide
2. Always compile workflows before committing
3. Ensure `.gitattributes` includes: `.github/workflows/*.lock.yml linguist-generated=true merge=ours`
4. Commit both `.md` and `.lock.yml` files together
5. Test workflows using `workflow_dispatch` before relying on scheduled runs
