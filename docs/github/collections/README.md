# GitHub Copilot Collections

This folder contains **curated and optimized** collections of GitHub Copilot agents, instructions, and prompts organized around specific themes, workflows, or use cases.

**✅ All collections have been cleaned and optimized for StormCom's tech stack:**
- Next.js 16.1.6 (App Router, Turbopack, React 19)
- React 19.2.3 (Server Components, Server Actions)
- TypeScript 5.9.3
- shadcn-ui (30+ components, New York style)
- Tailwind CSS v4
- Prisma 6.19.0 + PostgreSQL
- NextAuth 4.24 + Resend
- Playwright + Vitest

**🔍 Deduplication Results:**
- ❌ 8 exact duplicates removed (already in `.github/agents/`)
- ❌ 14 irrelevant items filtered (Angular, Vue, Azure, C#, Python, Java, Go, MS-SQL)
- ✅ 52 unique relevant artifacts installed to `.github/` subdirectories
- ✅ 21 items removed from collections, reducing clutter

---

## 📦 Collections Overview

| Collection | Items | Status | Description |
|------------|-------|--------|-------------|
| **[frontend-web-dev.md](./frontend-web-dev.md)** | 7 | ✅ Cleaned | React 19, Next.js 16, TypeScript, Tailwind, shadcn, Playwright testing |
| **[testing-automation.md](./testing-automation.md)** | 7 | ✅ Cleaned | TDD workflow, Playwright TypeScript, test generation prompts |
| **[database-data-management.md](./database-data-management.md)** | 5 | ✅ Cleaned | PostgreSQL code review, query optimization, Prisma best practices |
| **[security-best-practices.md](./security-best-practices.md)** | 6 | ✅ All Relevant | OWASP security, accessibility (WCAG), performance, code quality |
| **[software-engineering-team.md](./software-engineering-team.md)** | 4 | ✅ Cleaned | Product manager, architect, technical writer, responsible AI agents |
| **[devops-oncall.md](./devops-oncall.md)** | 3 | ✅ Cleaned | Docker best practices, DevOps principles, multi-stage Dockerfiles |
| **[project-planning.md](./project-planning.md)** | 15 | ✅ Cleaned | Implementation plans, PRD generation, GitHub issue creation, technical spikes |
| **[copilot-sdk.md](./copilot-sdk.md)** | 2 | ✅ Cleaned | Node.js/TypeScript SDK instructions (C#/Go/Python removed) |
| **[typescript-mcp-development.md](./typescript-mcp-development.md)** | 3 | ✅ All Relevant | TypeScript MCP server development, generator prompts |

**Total:** 52 items across 9 collections

---

## 🚀 How to Use Collections

### In VS Code (Recommended)

1. **Open this repository in VS Code**
2. **Restart VS Code** to load new agents/instructions/prompts
3. **Browse collections** in `.github/collections/` folder
4. **Reference collection items** in Copilot Chat:
   ```
   @implementation-plan Plan the multi-currency feature
   #postgresql-code-review Review this Prisma query
   #create-implementation-plan Generate implementation plan
   ```

---

**Last Updated:** February 8, 2026  
**Source:** [github/awesome-copilot](https://github.com/github/awesome-copilot)  
**Optimized For:** StormCom (Next.js 16 + React 19 + PostgreSQL + shadcn)
