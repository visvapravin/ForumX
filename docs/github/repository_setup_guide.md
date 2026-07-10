# ForumX Repository Setup & DevOps Guide

This document provides a comprehensive guide for repository management, git workflow, branch protection rules, labels, milestones, projects, and CI/CD structures for the ForumX monorepo.

---

## Repository Structure

The monorepo organizes the client, api, database, deployment, and documentation modules under the following root-level directories:

```
ForumX/
├── .github/                  # Actions workflows and templates
├── backend/                  # Maven Spring Boot 3 backend project
├── frontend/                 # Vite React 18 frontend project
├── database/                 # SQL schemas and migration scripts
├── docker/                   # Docker Compose and Dockerfile configurations
├── scripts/                  # Shell and PowerShell setup scripts
├── docs/                     # Technical specifications and guides
│   └── github/               # Git and Repository configurations
├── README.md                 # Project Overview
├── CONTRIBUTING.md           # Developer guidelines
├── SECURITY.md               # Security vulnerabilities policy
└── LICENSE                   # Project License
```

---

## Initial Git Setup

To set up the repository for the first time, run the following commands in the monorepo root folder:

```bash
# Initialize git repository
git init

# Add remote GitHub repository
git remote add origin https://github.com/visvapravin/ForumX.git

# Create base branches
git checkout -b develop
git checkout -b dev/backend-visva

# Stage all files
git add .

# Commit initial setup
git commit -m "chore(repo): initial repository setup"

# Push branches to remote origin
git push -u origin main
git push -u origin develop
git push -u origin dev/backend-visva
```

---

## Hybrid Git Flow Strategy

We employ a **Hybrid Git Flow** strategy to allow developers to work isolated on feature branches, integrate into team developer branches, test collectively in `develop`, and deploy from `main`.

### Long-Lived Branches
1. **`main`**: Represents the stable production-ready state of the system.
2. **`develop`**: The integration branch where all tested developer code converges.
3. **`dev/backend-visva`**: Long-lived developer branch for Visva (Backend).
4. **`dev/frontend-<developer>`**: Long-lived developer branches for Frontend.
5. **`dev/fullstack-<developer>`**: Long-lived developer branches for Full Stack.

### Short-Lived Feature Branches
Features are developed inside short-lived branches branched off the active developer branches:
- `feature/authentication`: JWT integration
- `feature/questions`: Q&A implementation
- `feature/answers`: Answer submission
- `feature/comments`: Discussion commentaries
- `feature/voting`: Upvote/Downvote algorithms
- `feature/bookmarks`: Save questions
- `feature/notifications`: Push/Email notifications
- `feature/search`: PostgreSQL search indexing
- `feature/admin`: Admin dashboards
- `feature/file-upload`: Image attachments

### Bugfix Branches
- `bugfix/login`: Login credentials bugs
- `bugfix/jwt`: JWT validation errors
- `bugfix/search`: Query failures

### Hotfix Branches
- `hotfix/security`: Patching JWT signing vulnerabilities
- `hotfix/database`: Repairing critical database locks

---

## Developer Workflow

```
1. Checkout Feature Branch off dev/backend-visva
   git checkout dev/backend-visva
   git pull origin dev/backend-visva
   git checkout -b feature/authentication

2. Develop & Commit Changes (Conventional Commits)
   git commit -m "feat(auth): implement JWT token provider"

3. Push Feature Branch
   git push -u origin feature/authentication

4. Submit Pull Request to dev/backend-visva
   (Reviewed by peers, builds checked, and merged)

5. Submit Pull Request from dev/backend-visva to develop
   (Integration tests executed, merged to develop)

6. Submit Pull Request from develop to main
   (Production release testing completed, merged to main)
```

---

## Pull Requests & Merge Policy

### PR Rules
- Every PR must utilize the provided `pull_request_template.md`.
- No PR can be merged without at least one approved code review from the respective owner (`CODEOWNERS`).
- No PR can be merged with failing build workflows.

### Merge Strategy
- **Feature Branches to Developer Branches**: Squash and Merge (keeps history linear and clean).
- **Developer Branches to develop**: Merge Commit (preserves development history).
- **develop to main**: Merge Commit (clean release boundary).

---

## Branch Protection Rules

Configure these rules on GitHub (`Settings` -> `Branches`):

### Rule for `main`
- **Branch name pattern**: `main`
- [x] **Require a pull request before merging**
  - [x] **Require approvals** (Minimum: `1`)
- [x] **Require status checks to pass before merging**
  - Require branches to be up-to-date before merging
- [x] **Restrict force pushes** (Block force push)
- [x] **Restrict deletions** (Block delete)

### Rule for `develop`
- **Branch name pattern**: `develop`
- [x] **Require a pull request before merging**
  - [x] **Require status checks to pass before merging**
- [x] **Restrict force pushes** (Block force push)

---

## GitHub Labels

We recommend establishing the following labels on the GitHub repository:

| Label Name | Color Code | Description |
| :--- | :--- | :--- |
| `bug` | `#d73a4a` | An issue or defect in the code |
| `feature` | `#a2eeef` | New feature requests |
| `backend` | `#7057ff` | Backend-specific development |
| `frontend` | `#1d76db` | Frontend-specific development |
| `documentation` | `#0075ca` | Changes to documentation or specifications |
| `security` | `#000000` | Security vulnerabilities or patches |
| `enhancement` | `#a2eeef` | Optimization or enhancement of existing features |
| `good first issue` | `#7057ff` | Suitable for onboarding new developers |
| `help wanted` | `#008672` | Extra attention required |
| `high priority` | `#b60205` | Immediate action required |
| `low priority` | `#cfd3d7` | Backlog item |

---

## GitHub Project Board (Kanban)

Configure a GitHub Project with the following workflow columns:
1. **Backlog**: Unscheduled features and tasks.
2. **Todo**: Tasks assigned for the current sprint/milestone.
3. **In Progress**: Active development task.
4. **Code Review**: Awaiting pull request review and approval.
5. **Testing**: Deployment to dev/staging environment and manual verification.
6. **Done**: Successfully integrated into the target branch.

---

## Milestones

We recommend tracking progress via these release milestones:
1. **Authentication**: Sign up, Login, JWT tokens, Multi-tenancy resolution.
2. **Question Module**: Create, update, read, delete questions.
3. **Answer Module**: Answer creation and management.
4. **Comment Module**: Comment threads on questions/answers.
5. **Vote Module**: Upvotes and downvotes logic.
6. **Bookmark Module**: Saving posts to user profiles.
7. **Notification Module**: In-app notifications and email alerts.
8. **Search Module**: Search queries on text bodies.
9. **Admin Module**: Moderation tools and stats.
10. **Deployment**: Dockerization and production cloud setup.

---

## Release Strategy

1. When a milestone is completed, `develop` is frozen.
2. A release candidate is verified.
3. A PR is opened from `develop` into `main`.
4. Once merged, create a Git Tag (e.g. `v0.1.0`) on `main`.

---

## Hotfix Strategy

1. Branch off `main` to `hotfix/security-issue`.
2. Commit the fix and test locally.
3. Open a PR back into `main` and `develop` concurrently.
4. Once merged, tag a patch release (e.g. `v0.1.1`).

---

## Future CI/CD Plan

We configured placeholder actions in `.github/workflows/`:
- **`backend-build.yml`**: Compiles source code on every push to verify build integrity.
- **`backend-test.yml`**: Executes JUnit tests automatically on PRs.
- **`codeql.yml`**: Runs GitHub Static Analysis and Security Vulnerability scans.

---

## Current Recommendation

> [!IMPORTANT]
> The backend code is currently under active development and has NOT been fully unit/integration tested.
> **Do NOT merge or push the current backend code directly to `main` or `develop`.**
> Keep active backend development in **`dev/backend-visva`**.
> Work on new features inside individual short-lived **`feature/*`** branches. Feature branches must be pull-requested and merged into **`dev/backend-visva`** first. Once the backend module undergoes complete verification, it should be integrated into **`develop`** and eventually **`main`**.
