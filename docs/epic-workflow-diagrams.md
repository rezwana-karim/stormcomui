# Epic Issue Workflow Diagrams

This document provides visual representations of the Epic issue and PR workflow.

## 1. Three-Tier Branch Strategy

```mermaid
graph TD
    A[main branch<br/>Production] --> B[epic/204-theme-editor<br/>Epic Integration Branch]
    B --> C[epic/204/201-autosave<br/>Sub-Issue Branch]
    B --> D[epic/204/202-dnd<br/>Sub-Issue Branch]
    B --> E[epic/204/203-blocks<br/>Sub-Issue Branch]
    
    style A fill:#2ea44f,stroke:#2ea44f,stroke-width:3px,color:#fff
    style B fill:#0969da,stroke:#0969da,stroke-width:2px,color:#fff
    style C fill:#8250df,stroke:#8250df,stroke-width:1px,color:#fff
    style D fill:#8250df,stroke:#8250df,stroke-width:1px,color:#fff
    style E fill:#8250df,stroke:#8250df,stroke-width:1px,color:#fff
```

## 2. Sub-Issue PR Workflow

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant SubBranch as Sub-Issue Branch
    participant EpicBranch as Epic Branch
    participant CI as CI/CD
    participant Review as Reviewers
    
    Dev->>SubBranch: Create branch from epic
    Dev->>SubBranch: Implement feature
    Dev->>SubBranch: Commit changes
    Dev->>SubBranch: Push to remote
    Dev->>EpicBranch: Open PR (Sub → Epic)
    EpicBranch->>CI: Run tests & checks
    CI-->>Dev: Report results
    Dev->>Review: Request review
    Review-->>Dev: Provide feedback
    Dev->>SubBranch: Address comments
    Review->>EpicBranch: Approve PR
    EpicBranch->>EpicBranch: Merge (squash)
    EpicBranch->>SubBranch: Delete branch
```

## 3. Epic PR Workflow

```mermaid
sequenceDiagram
    participant Team as Team
    participant EpicBranch as Epic Branch
    participant Main as Main Branch
    participant CI as CI/CD
    participant Stakeholders as Stakeholders
    
    Team->>EpicBranch: All sub-issues merged
    Team->>Main: Sync epic with main
    Team->>Main: Open PR (Epic → Main)
    Main->>CI: Run full test suite
    CI-->>Team: Report results
    Team->>Stakeholders: Request review
    Stakeholders->>Main: Integration testing
    Stakeholders->>Main: Approve PR
    Main->>Main: Merge (merge commit)
    Main->>EpicBranch: Delete epic branch
    Main->>Main: Tag release
    Main->>Main: Deploy to production
```

## 4. Epic Lifecycle Timeline

```mermaid
gantt
    title Epic Issue Lifecycle
    dateFormat YYYY-MM-DD
    section Planning
    Define Epic          :done, epic1, 2024-01-01, 2d
    Break into Sub-Issues:done, epic2, after epic1, 1d
    Create Epic Branch   :done, epic3, after epic2, 1d
    
    section Development
    Sub-Issue #201      :active, dev1, 2024-01-05, 3d
    Sub-Issue #202      :dev2, after dev1, 4d
    Sub-Issue #203      :dev3, after dev2, 5d
    Sub-Issue #204      :dev4, after dev1, 3d
    
    section Integration
    Integration Testing :test1, after dev3, 2d
    Bug Fixes          :test2, after test1, 2d
    
    section Deployment
    Epic PR Review     :deploy1, after test2, 2d
    Merge to Main      :milestone, deploy2, after deploy1, 1d
    Production Deploy  :deploy3, after deploy2, 1d
```

## 5. Issue State Flow

```mermaid
stateDiagram-v2
    [*] --> EpicCreated: Create Epic Issue
    EpicCreated --> SubIssuesPlanned: Break into Sub-Issues
    SubIssuesPlanned --> EpicBranchCreated: Create Epic Branch
    
    EpicBranchCreated --> SubIssue1: Create Sub-Issue #1
    EpicBranchCreated --> SubIssue2: Create Sub-Issue #2
    EpicBranchCreated --> SubIssue3: Create Sub-Issue #3
    
    SubIssue1 --> SubBranchCreated1: Create Branch
    SubBranchCreated1 --> Development1: Implement
    Development1 --> PRCreated1: Open PR
    PRCreated1 --> Reviewed1: Code Review
    Reviewed1 --> Development1: Changes Requested
    Reviewed1 --> Merged1: Approved
    Merged1 --> SubIssueClosed1: Close Issue
    
    SubIssue2 --> SubIssueClosed2: Similar Flow
    SubIssue3 --> SubIssueClosed3: Similar Flow
    
    SubIssueClosed1 --> AllSubIssuesDone: Check Progress
    SubIssueClosed2 --> AllSubIssuesDone
    SubIssueClosed3 --> AllSubIssuesDone
    
    AllSubIssuesDone --> EpicPRCreated: Create Epic PR
    EpicPRCreated --> EpicReviewed: Stakeholder Review
    EpicReviewed --> EpicPRCreated: Changes Requested
    EpicReviewed --> EpicMerged: Approved
    EpicMerged --> EpicClosed: Close Epic
    EpicClosed --> [*]: Complete
```

## 6. PR Merge Strategy Decision Tree

```mermaid
flowchart TD
    A[PR Ready to Merge] --> B{What type of PR?}
    B -->|Sub-Issue PR| C[Target: Epic Branch]
    B -->|Epic PR| D[Target: Main Branch]
    B -->|Hotfix PR| E[Target: Epic/Main]
    
    C --> F{Merge Strategy}
    F -->|Recommended| G[Squash and Merge]
    F -->|Alternative| H[Rebase and Merge]
    G --> I[Clean single commit]
    H --> J[Linear history]
    
    D --> K{Merge Strategy}
    K -->|Recommended| L[Create Merge Commit]
    K -->|Alternative| M[Squash and Merge]
    L --> N[Preserve epic structure]
    M --> O[Single epic commit]
    
    E --> P[Fast-track Review]
    P --> Q[Squash and Merge]
    
    style G fill:#2ea44f,stroke:#2ea44f,color:#fff
    style L fill:#2ea44f,stroke:#2ea44f,color:#fff
```

## 7. Epic Progress Tracking Automation

```mermaid
flowchart LR
    A[Sub-Issue Closed] --> B[GitHub Action Triggered]
    B --> C[Find Parent Epic]
    C --> D[Count Sub-Issues]
    D --> E{All Complete?}
    E -->|No| F[Update Progress %]
    E -->|Yes| G[Mark Epic Ready]
    F --> H[Add Comment to Epic]
    G --> I[Notify Team]
    
    J[Epic PR Merged] --> K[GitHub Action Triggered]
    K --> L[Find All Sub-Issues]
    L --> M[Close Open Sub-Issues]
    M --> N[Add Completion Comments]
    N --> O[Close Epic Issue]
    
    style E fill:#ffd700,stroke:#ffd700
    style G fill:#2ea44f,stroke:#2ea44f,color:#fff
    style O fill:#2ea44f,stroke:#2ea44f,color:#fff
```

## 8. Team Collaboration Workflow

```mermaid
graph LR
    PM[Product Manager<br/>Creates Epic] --> Dev1[Developer 1<br/>Sub-Issue #201]
    PM --> Dev2[Developer 2<br/>Sub-Issue #202]
    PM --> Dev3[Developer 3<br/>Sub-Issue #203]
    
    Dev1 --> PR1[PR to Epic Branch]
    Dev2 --> PR2[PR to Epic Branch]
    Dev3 --> PR3[PR to Epic Branch]
    
    PR1 --> Review[Code Review]
    PR2 --> Review
    PR3 --> Review
    
    Review --> Epic[Epic Branch<br/>Integration]
    Epic --> QA[QA Testing]
    QA --> EpicPR[Epic PR to Main]
    EpicPR --> Prod[Production Deploy]
    
    style PM fill:#ffd700,stroke:#ffd700
    style Epic fill:#0969da,stroke:#0969da,color:#fff
    style Prod fill:#2ea44f,stroke:#2ea44f,color:#fff
```

## 9. Decision Matrix: When to Use What

```mermaid
flowchart TD
    A[New Work Item] --> B{Size of Work?}
    B -->|< 1 week| C[Single Issue]
    B -->|1-2 weeks| D[Large Issue<br/>with Subtasks]
    B -->|> 2 weeks| E[Epic Issue]
    
    C --> F[Direct PR to Main]
    
    D --> G{Can be split?}
    G -->|Yes| H[Consider Epic]
    G -->|No| I[Single Large PR]
    
    E --> J[Create Epic Issue]
    J --> K[Break into Sub-Issues]
    K --> L[Create Epic Branch]
    L --> M[Multiple Sub-Issue PRs]
    M --> N[Epic PR to Main]
    
    style E fill:#ffd700,stroke:#ffd700
    style J fill:#ffd700,stroke:#ffd700
```

## 10. Branch Protection and CI/CD Flow

```mermaid
flowchart TD
    A[Push to Branch] --> B{Branch Type?}
    
    B -->|Sub-Issue| C[Run Unit Tests]
    C --> D[Run Linting]
    D --> E[Build Check]
    E --> F{All Pass?}
    F -->|Yes| G[Ready for Review]
    F -->|No| H[Fix Issues]
    H --> A
    
    B -->|Epic| I[Run Integration Tests]
    I --> J[Run Unit Tests]
    J --> K[Security Scan]
    K --> L{All Pass?}
    L -->|Yes| M[Ready for Epic PR]
    L -->|No| N[Fix Issues]
    N --> A
    
    B -->|Main| O[Full Test Suite]
    O --> P[Performance Tests]
    P --> Q[Security Audit]
    Q --> R[E2E Tests]
    R --> S{All Pass?}
    S -->|Yes| T[Deploy to Staging]
    S -->|No| U[Block Merge]
    T --> V[Manual Approval]
    V --> W[Deploy to Production]
    
    style G fill:#2ea44f,stroke:#2ea44f,color:#fff
    style M fill:#2ea44f,stroke:#2ea44f,color:#fff
    style W fill:#2ea44f,stroke:#2ea44f,color:#fff
```

## Usage Notes

### Diagram 1: Three-Tier Branch Strategy
- Shows the hierarchical relationship between main, epic, and sub-issue branches
- Colors indicate branch level (green=main, blue=epic, purple=sub-issue)

### Diagram 2: Sub-Issue PR Workflow
- Sequence of events when merging a sub-issue to epic branch
- Shows interaction between developer, branches, CI/CD, and reviewers

### Diagram 3: Epic PR Workflow
- Complete lifecycle of merging an epic to main
- Includes stakeholder involvement and deployment steps

### Diagram 4: Epic Lifecycle Timeline
- Gantt chart showing realistic timeline for a 6-week epic
- Demonstrates parallel development of sub-issues

### Diagram 5: Issue State Flow
- State machine diagram showing all possible states
- Useful for understanding issue lifecycle

### Diagram 6: PR Merge Strategy Decision Tree
- Helps decide which merge strategy to use
- Recommendations based on PR type

### Diagram 7: Epic Progress Tracking Automation
- Shows how GitHub Actions automate progress tracking
- Two main flows: sub-issue completion and epic completion

### Diagram 8: Team Collaboration Workflow
- Illustrates how multiple developers work on the same epic
- Shows convergence at review and integration points

### Diagram 9: Decision Matrix
- Quick reference for deciding when to use epics
- Based on work size and complexity

### Diagram 10: Branch Protection and CI/CD Flow
- Shows different CI/CD requirements for each branch type
- Illustrates progressive testing rigor

## Tips for Reading Diagrams

1. **Colors**: Used consistently across diagrams
   - Green: Production/Success
   - Blue: Epic-level
   - Purple: Sub-issue level
   - Yellow: Decision points
   - Red: Errors/Blocks

2. **Flow Direction**: Generally left-to-right or top-to-bottom

3. **Interactive Elements**: In GitHub, these Mermaid diagrams render interactively

4. **Customization**: Copy and modify these diagrams for your specific workflow
