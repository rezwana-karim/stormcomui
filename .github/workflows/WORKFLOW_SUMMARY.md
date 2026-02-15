# GitHub Agentic Workflows Summary

## Installed Workflows

### 1. Codebase Analyzer
**File**: `.github/workflows/codebase-analyzer.md`  
**Purpose**: Daily analysis of codebase to identify refactoring opportunities  
**Schedule**: Daily at 12:52 UTC (automatically scattered)  
**Manual Trigger**: `gh aw run codebase-analyzer`

**What it does**:
- Scans 624+ TypeScript files in `src/`
- Identifies semantic function extraction opportunities
- Finds component decomposition needs
- Detects code quality issues
- Suggests TypeScript type improvements
- Creates 0-3 GitHub issues per run
- Auto-expires issues after 14 days

**Documentation**: [README-CODEBASE-ANALYZER.md](README-CODEBASE-ANALYZER.md)

## Quick Commands

```bash
# List all workflows
gh aw list

# Compile a workflow after editing
gh aw compile <workflow-name>

# Run a workflow manually
gh aw run <workflow-name>

# View workflow logs
gh aw logs <workflow-name>

# Debug a failed run
gh aw audit <run-id>
```

## File Structure

```
.github/
├── aw/
│   └── actions-lock.json          # Action versions lock file
└── workflows/
    ├── codebase-analyzer.md       # Workflow definition (editable)
    ├── codebase-analyzer.lock.yml # Compiled GitHub Actions (auto-generated)
    ├── README-CODEBASE-ANALYZER.md # Workflow documentation
    └── WORKFLOW_SUMMARY.md        # This file
```

## Adding New Workflows

1. Create a new markdown file: `.github/workflows/<name>.md`
2. Define frontmatter configuration
3. Write AI agent instructions
4. Compile: `gh aw compile <name>`
5. Commit both `.md` and `.lock.yml` files

## Resources

- [GitHub Agentic Workflows Documentation](https://github.github.com/gh-aw/)
- [gh-aw Repository](https://github.com/github/gh-aw)
- [Comprehensive Guide](https://raw.githubusercontent.com/github/gh-aw/main/.github/aw/github-agentic-workflows.md)
