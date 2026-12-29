# Contributing to ClarityLearn

Thank you for your interest in contributing to **ClarityLearn**! Contributions, bug reports, UI polish, new diagram types, and provider integrations are all welcome.

## Getting Started

1. **Fork** the repository on GitHub (`mhsenam/clarity-learn`).
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/clarity-learn.git
   cd clarity-learn
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Run in development mode**:
   ```bash
   npm run dev
   ```
5. **Build the Windows executable**:
   ```bash
   npm run build
   npm run dist:win
   ```

## Pull Request Guidelines

- Create a feature branch from `main` (e.g. `feat/export-pdf` or `fix/diagram-zoom`).
- Keep changes focused and run `npx tsc --noEmit && npm run build` before opening a PR.
- Describe what changed and include screenshots if your PR updates the UI.
- Never commit personal API keys, local `.db` files, or built `.exe` binaries.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
