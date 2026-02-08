# Agent Tool Configuration Fix Mapping

## Research Summary
Based on official GitHub Copilot documentation (VS Code 1.109+), here's the comprehensive mapping of incorrect → correct tool names.

## Tool Name Corrections

### Built-in Tools (Slash Prefix Remove)
| ❌ Incorrect (OLD) | ✅ Correct (NEW) | Description |
|---|---|---|
| `edit/editFiles` | `editFiles` OR `edit` | Apply edits to files |
| `search/codebase` | `codebase` | Code search in workspace |
| `search/changes` | `changes` | Source control changes |
| `search/searchResults` | `searchResults` | Get search results |
| `search/usages` | `usages` | Find references |
| `web/fetch` | `fetch` | Fetch web page content |
| `web/githubRepo` | `githubRepo` | GitHub repo search |
| `runCommands/terminalLastCommand` | `terminalLastCommand` | Last terminal command |
| `runCommands/terminalSelection` | `terminalSelection` | Selected terminal text |
| `execute/testFailure` | `testFailure` | Test failure info |
| `read/problems` | `problems` | Workspace issues |
| `vscode/vscodeAPI` | `vscodeAPI` | VS Code API help |
| `vscode/openSimpleBrowser` | `openSimpleBrowser` | Open integrated browser |
| `vscode/extensions` | `extensions` | Search extensions |
| `execute/runNotebookCell` | `runCell` | Run notebook cell |
| `read/getNotebookSummary` | `getNotebookSummary` | Get notebook summary |
| `read/readNotebookCellOutput` | `readNotebookCellOutput` | Read cell output |
| `vscode/getProjectSetupInfo` | `getProjectSetupInfo` | Project setup info |
| `vscode/installExtension` | `installExtension` | Install extension |
| `vscode/newWorkspace` | `newWorkspace` | Create workspace |

### Renamed/Updated Tools
| ❌ Incorrect (OLD) | ✅ Correct (NEW) | Reason |
|---|---|---|
| `terminalCommand` | `runInTerminal` | Renamed in VS Code 1.106+ |
| `todo` | `todos` | Pluralized for consistency |
| `github` | `githubRepo` OR `github/*` | Clarify if built-in or MCP |
| `microsoft.docs.mcp` | `microsoft-docs/*` | MCP pattern requires /* |

### Generic/Invalid Names (Need Replacement)
| ❌ Incorrect | ✅ Suggested Replacement | Notes |
|---|---|---|
| `vscode` | `vscodeAPI` | Too generic, use specific tool |
| `execute` | `runInTerminal` OR `runCommands` | Clarify execution type |
| `read` | Specific tool like `readFile`, `codebase` | Too generic |
| `edit` | `editFiles` OR keep `edit` toolset | Toolset is valid |
| `search` | Keep as toolset OR use specific | Toolset is valid |
| `web` | `fetch` | Too generic for built-in tool |
| `agent` | `runSubagent` | Correct tool name |
| `think` | Remove (not a real tool) | No such tool exists |
| `filesystem` | `readFile`, `listDirectory`, `createFile` | Use specific tools |
| `database` | Keep if extension-specific | PostgreSQL extension |

### MCP Server Patterns
| ❌ Incorrect | ✅ Correct | User's MCP Config |
|---|---|---|
| `playwright` | `playwright/*` | ✓ Configured |
| `next-devtools` | `next-devtools/*` | ✓ Configured |
| `shadcn` | `shadcn/*` | ✓ Configured |
| `sequentialthinking` | `sequentialthinking/*` | ✓ Configured |
| `github-mcp-server` | `github/*` OR `github-mcp/*` | ✓ Configured as HTTP |
| `vercel-mcp` | `vercel-mcp/*` | ⚠️ NOT in user config |
| `figma-dev-mode-mcp-server` | `figma-dev-mode-mcp-server/*` | ⚠️ NOT in user config |
| `memory` (standalone) | `memory/*` | ⚠️ NOT in user config |

### Extension-Specific Tools (Keep as-is if extension installed)
These are contribution points from VS Code extensions:
- `github.vscode-pull-request-github/*` - GitHub Pull Request extension
- `pgsql_*` tools - PostgreSQL extension
- `terraform` - Terraform extension (if installed)
- `Microsoft Docs` - Microsoft Docs MCP (check if installed)
- `azure_get_schema_for_Bicep` - Azure extension

## User's MCP Configuration
From GitHub repo settings:
```json
{
  "mcpServers": {
    "playwright": { "tools": ["*"] },
    "next-devtools": { "tools": ["*"] },
    "shadcn": { "tools": ["*"] },
    "sequentialthinking": { "tools": ["*"] },
    "github-mcp-server": { "tools": ["*"] }
  }
}
```

## Fix Priority
1. **HIGH**: Remove slash prefixes (edit/, search/, web/, etc.)
2. **HIGH**: Update renamed tools (terminalCommand → runInTerminal)
3. **MEDIUM**: Fix MCP patterns (add /* suffix where missing)
4. **MEDIUM**: Remove or replace generic/invalid tools
5. **LOW**: Verify extension-specific tools (if extension not installed, remove)

## Recommended Tool Sets for Common Agent Types

### Read-Only Research Agent
```yaml
tools: ['codebase', 'search', 'fetch', 'githubRepo', 'usages', 'changes']
```

### Implementation/Editing Agent
```yaml
tools: ['codebase', 'editFiles', 'search', 'runInTerminal', 'problems', 'githubRepo']
```

### Testing Agent
```yaml
tools: ['codebase', 'editFiles', 'findTestFiles', 'runTests', 'testFailure', 'runInTerminal']
```

### Documentation Agent
```yaml
tools: ['codebase', 'search', 'fetch', 'githubRepo', 'readFile']
```

### Agent with MCP Integration
```yaml
tools: 
  - 'codebase'
  - 'editFiles'
  - 'search'
  - 'playwright/*'           # All Playwright tools
  - 'next-devtools/*'        # All Next.js devtools
  - 'shadcn/*'               # All shadcn tools
  - 'sequentialthinking/*'   # Sequential thinking
  - 'github/*'               # All GitHub MCP tools
```
