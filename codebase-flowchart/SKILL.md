---
name: codebase-flowchart
description: Generate interactive codebase flowcharts and architecture diagrams as self-contained HTML files. Nodes are clickable - group nodes navigate to sub-diagrams, leaf nodes open source code in the user's editor (VSCode, Cursor, IDEA, etc.). Use this when users want to visualize code architecture, generate project flowcharts, create code navigation diagrams, or understand codebase structure through interactive diagrams.
---

# Codebase Flowchart Generator

Generate interactive, self-contained HTML flowcharts from codebase analysis. Diagrams use Mermaid.js (loaded via CDN) with clickable nodes that either navigate to sub-diagrams or open source files in the user's editor.

## Workflow

1. **Analyze** the codebase to identify key modules, entry points, data flows, and architectural layers
2. **Generate** a `flowchart-config.json` configuration file describing the diagrams
3. **Run** `scripts/generate_html.py` to produce an interactive HTML file
4. **Open** the HTML in a browser to explore the architecture

## Step 1: Analyze the Codebase

Examine the project to identify:
- Entry points (main files, CLI commands, API routes)
- Architectural layers (routing, business logic, data access, models)
- Key modules and their relationships
- Data flow between components
- Important configuration or middleware

Organize findings into a hierarchy: top-level overview → layer/module details → specific files.

## Step 2: Generate JSON Configuration

Create a `flowchart-config.json` file. Read `references/conventions.md` for the complete format specification.

### Quick Format Reference

```json
{
  "title": "Project Architecture",
  "editor": "cursor",
  "theme": "dark",
  "diagrams": {
    "main": {
      "title": "Overview",
      "direction": "TD",
      "mermaid": "graph TD\n  A[Entry Point] --> B[Router]\n  B --> C[Handler]",
      "nodes": {
        "A": { "link": "src/main.py:1" },
        "B": { "group": "router-detail", "style": "stroke-width:3px,stroke:#4ECDC4" },
        "C": { "link": "src/handler.py:10" }
      }
    },
    "router-detail": {
      "title": "Router Details",
      "parent": "main",
      "mermaid": "graph TD\n  R1[GET /api] --> R2[Auth]\n  R2 --> R3[Controller]",
      "nodes": {
        "R1": { "link": "src/routes/api.py:10" },
        "R2": { "link": "src/middleware/auth.py:5" },
        "R3": { "link": "src/controllers/main.py:1" }
      }
    }
  }
}
```

### Node Rules

- **Group node**: Has `"group": "<diagram-key>"` — clicking navigates to that sub-diagram
- **Leaf node**: Has `"link": "path/to/file.py:line"` — clicking opens the file in the editor
- **Style**: Optional `"style": "stroke-width:3px,stroke:#f66,fill:#fdd"` for visual emphasis
- A node can have both `group` and `link` (group takes priority on click; link shown as tooltip)

### Design Guidelines

- **Main diagram**: High-level overview with 4-8 nodes max
- **Sub-diagrams**: Detail views with up to 10-12 nodes
- **Depth**: 2-3 levels is ideal; avoid going deeper than 4
- **Direction**: Use `TD` (top-down) for hierarchical flows, `LR` (left-right) for sequential flows
- **Styling**: Use color to indicate node types (e.g., blue for entry points, green for data, orange for middleware)
- **Node labels**: Keep concise — use the module/function name, not full paths

## Step 3: Generate HTML

Run the generation script:

```bash
python3 scripts/generate_html.py flowchart-config.json -o flowchart.html
```

Options:
- First argument: path to JSON config file
- `-o` / `--output`: output HTML file path (default: `flowchart.html`)

The script reads the JSON config and `assets/template.html`, then produces a self-contained HTML file with all diagram data embedded. No external dependencies needed beyond Python 3.

## Step 4: Open in Browser

```bash
open flowchart.html        # macOS
xdg-open flowchart.html    # Linux
start flowchart.html       # Windows
```

### HTML Interaction Features

- **Breadcrumb navigation**: Click to return to parent diagrams
- **Theme toggle**: Switch between dark and light themes
- **Editor integration**: Leaf nodes open files via URL scheme (`cursor://`, `vscode://`, etc.)
- **Responsive layout**: Works on any screen size
- **Keyboard shortcuts**: `Escape` to go back, `H` to go home

## Editor Support

Supported `editor` values in the JSON config:

| Editor     | URL Scheme              |
|------------|------------------------|
| `cursor`   | `cursor://`            |
| `vscode`   | `vscode://`            |
| `idea`     | `jetbrains://idea/`    |
| `webstorm` | `jetbrains://webstorm/`|
| `pycharm`  | `jetbrains://pycharm/` |
| `goland`   | `jetbrains://goland/`  |
| `sublime`  | `subl://`              |

## Troubleshooting

- **Mermaid syntax errors**: Check that node IDs in `mermaid` match keys in `nodes`. Avoid special characters in node IDs.
- **Editor links not working**: Ensure the editor's URL scheme handler is registered. The editor app must be installed normally.
- **Diagram not rendering**: Open browser console for Mermaid.js error messages. Common issue: unescaped special characters in node labels.
