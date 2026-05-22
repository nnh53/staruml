# StarUML MCP Controllers Mono-workspace

This workspace contains multiple Model Context Protocol (MCP) servers for controlling StarUML, sharing a common core library.

## Project Structure

- `staruml-controller-mcp-core/` - The shared core module that all MCP servers depend on.
- `staruml-controller-*-mcp/` - Specialized MCP servers for different StarUML diagrams (Activity, C4, ERD, Statemachine, Usecase, Wireframe, etc.).
- `build.js` - Auto-discovery build orchestrator.
- `Taskfile.yml` - Tasks defined for the `go-task` runner.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [go-task](https://taskfile.dev/) (Task runner, installable via `npm install -g @go-task/cli`, `scoop install task`, or `choco install go-task`)

## Getting Started & Commands

To see a list of all available tasks, run:
```bash
task
```

Or run the specific commands below from the root directory:

### 1. Install Dependencies
Installs `npm` dependencies for all sub-repositories (including the core library) in the correct order:
```bash
task install
```

### 2. Build All Packages
Compiles the TypeScript code to JavaScript (`dist/` directory) for all projects:
```bash
task build
```

### 3. Cleanup All Files
Interactively clean up your `node_modules` folders using `npkill` and automatically delete all generated `dist/` folders:
```bash
task clean
```
*Note: This launches `npkill` in your terminal. Use Space to delete directories, and press Q or Ctrl+C to exit. After npkill exits, the script will clean up all build output `dist` folders.*

### 4. Git Pull All Repositories
Run `git pull` on all sub-repositories (that contain a `.git` folder) in sequence to pull down upstream changes:
```bash
task pull
```
*Note: If there are merge conflicts, the command will log the error but will continue pulling other repositories. A summary of success/failure will be printed at the end.*

---

## Adding New MCP Servers in the Future

The build system is **fully dynamic** and **does not hardcode** any folder names. If you want to add a new MCP server in the future:

1. Create a new directory at the root (e.g., `staruml-controller-sequence-mcp`).
2. Add a `package.json` in it.
3. Make sure to reference the core module in its dependencies if needed:
   ```json
   "dependencies": {
     "staruml-controller-mcp-core": "file:../staruml-controller-mcp-core"
   }
   ```
4. Run `task install` and `task build`. The new folder will be automatically detected and built in the correct order (after the core module)!
