# Contributing to ForumX

Thank you for contributing to ForumX! This document outlines our repository rules, branch strategy, commit conventions, and pull request guidelines to make collaboration smooth.

---

## Hybrid Git Flow Branch Strategy

We use a Hybrid Git Flow approach to maintain a stable, production-ready `main` branch while enabling active development:

### Long-lived Branches
- `main`: Production-ready, stable, fully tested code only.
- `develop`: Primary integration branch where code is tested before releases.
- `dev/backend-visva`: Active development branch for Backend (Visva).
- `dev/frontend-<developer>`: Active development branch for Frontend developers.
- `dev/fullstack-<developer>`: Active development branch for Full Stack developers.

### Short-lived Branches
- `feature/*`: For new feature work (e.g. `feature/authentication`, `feature/questions`).
- `bugfix/*`: For fixing verified bugs in develop/developer branches (e.g. `bugfix/login`).
- `hotfix/*`: For urgent production patches merging directly into main (e.g. `hotfix/security`).

---

## Branch Naming Conventions

Always name your branches using lowercase alphanumeric characters, separating words with hyphens:

```
[type]/[module-or-scope]-[short-description]
```

**Examples:**
- `feature/auth-jwt-implementation`
- `feature/questions-crud-api`
- `bugfix/login-refresh-token`
- `hotfix/db-connection-leak`

---

## Commit Naming Convention (Conventional Commits)

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification. Commits must be structured as follows:

```
<type>(<scope>): <description>

[optional body]
```

### Allowed Types:
- `feat`: A new feature (maps to feature branches).
- `fix`: A bug fix (maps to bugfix/hotfix branches).
- `refactor`: Code changes that neither fix a bug nor add a feature.
- `docs`: Documentation updates (e.g. README, swagger documentation).
- `style`: Formatting, missing semi-colons, style adjustments.
- `test`: Adding missing tests or correcting existing tests.
- `chore`: Infrastructure updates, package configurations, maven pom tweaks.

**Examples:**
- `feat(auth): implement JWT signature validation`
- `fix(jwt): resolve refresh token expiration check`
- `refactor(user): simplify UserProfile mapping logic`
- `docs(readme): add environment variables guidelines`
- `test(auth): add unit test cases for register flow`

---

## Pull Requests (PR) Guidelines

1. **Self-Review**: Review your own changes before requesting a peer review.
2. **Template**: Fill out the Pull Request template completely.
3. **No Direct Pushes**: Never push commits directly to `main` or `develop`.
4. **Scope**: Keep PRs small and focused on a single issue or feature.
5. **No Broken Builds**: Ensure your code compiles locally before opening a PR.

---

## Code Review & Merge Strategy

- **Approvals**: At least **one approval** from a code owner (defined in `CODEOWNERS`) is required to merge into `develop` or `main`.
- **Merge Policy**:
  - `feature/*` merges into `dev/backend-visva` (or equivalent dev branch).
  - Dev branches merge into `develop` via PR after successful feature testing.
  - `develop` merges into `main` only after full integration and regression testing.
- **Merge Style**: We prefer **Squash and Merge** for feature branches to keep history clean, and **Merge Commit** for merging `develop` into `main`.

---

## Code Style & Formatting Rules

- **Java**: Follow standard Google Java Style guide. Ensure zero formatting warnings.
- **React**: Follow ES6+ guidelines, TypeScript types, and standard Prettier formatter.
- **Testing Requirements**:
  - Backend changes must have at least 80% code coverage.
  - Never skip unit tests during builds (`mvn test` must succeed).
