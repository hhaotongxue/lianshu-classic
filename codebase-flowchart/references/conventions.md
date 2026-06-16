# Flowchart Configuration Conventions

## JSON Configuration Format

### Top-Level Fields

| Field      | Type   | Required | Default    | Description                          |
|------------|--------|----------|------------|--------------------------------------|
| `title`    | string | Yes      | —          | Page title shown in header           |
| `editor`   | string | No       | `"vscode"` | Editor for opening source files      |
| `theme`    | string | No       | `"dark"`   | Initial theme: `"dark"` or `"light"` |
| `basePath` | string | No       | cwd        | Absolute path to project root        |
| `diagrams` | object | Yes      | —          | Map of diagram key → diagram object  |

### Diagram Object Fields

| Field       | Type   | Required | Description                                    |
|-------------|--------|----------|------------------------------------------------|
| `title`     | string | Yes      | Display title for this diagram                 |
| `direction` | string | No       | Mermaid direction: `TD`, `LR`, `BT`, `RL`     |
| `parent`    | string | No       | Key of parent diagram (for breadcrumb nav)     |
| `mermaid`   | string | Yes      | Mermaid graph definition                       |
| `nodes`     | object | No       | Map of node ID → node config                   |

### Node Config Fields

| Field   | Type   | Description                                      |
|---------|--------|--------------------------------------------------|
| `link`  | string | File path with optional line: `"src/app.py:42"`  |
| `group` | string | Diagram key to navigate to on click              |
| `style` | string | CSS-like style: `"stroke-width:3px,stroke:#f66"` |

## Mermaid Syntax Quick Reference

### Graph Directions

- `graph TD` — Top to Down (vertical, most common)
- `graph LR` — Left to Right (horizontal, good for pipelines)
- `graph BT` — Bottom to Top
- `graph RL` — Right to Left

### Node Shapes

```
A[Rectangle]          — standard node
B(Rounded)            — rounded rectangle
C([Stadium])          — stadium shape
D[[Subroutine]]       — subroutine
E[(Database)]         — cylinder/database
F((Circle))           — circle
G{Diamond}            — decision/diamond
H{{Hexagon}}          — hexagon
I[/Parallelogram/]    — parallelogram
```

### Edge Types

```
A --> B               — arrow
A --- B               — line (no arrow)
A -.-> B              — dotted arrow
A ==> B               — thick arrow
A -- text --> B       — arrow with label
A -->|text| B         — arrow with label (alt)
```

### Node ID Rules

- Use alphanumeric characters and underscores
- Avoid special characters: `()[]{}|<>&`
- Node IDs in `mermaid` string must match keys in `nodes` object
- Keep IDs short and descriptive: `AUTH`, `DB`, `API_ROUTER`

## Style Syntax

Node styles use CSS-like comma-separated properties:

```
"style": "stroke-width:3px,stroke:#4ECDC4,fill:#1a1b26,color:#c0caf5"
```

Common style properties:
- `fill` — background color
- `stroke` — border color
- `stroke-width` — border thickness
- `color` — text color
- `stroke-dasharray` — dashed border (e.g., `5 5`)

### Suggested Color Palette

| Purpose        | Color   | Usage                    |
|----------------|---------|--------------------------|
| Entry point    | #4ECDC4 | Main entry, CLI commands |
| Core logic     | #7aa2f7 | Business logic, handlers |
| Data layer     | #9ece6a | Models, database, storage|
| Middleware      | #ff9e64 | Auth, logging, middleware|
| External       | #f7768e | APIs, third-party deps   |
| Config         | #bb9af7 | Config, environment      |

## Editor URL Schemes

| Editor     | Scheme                    | Format                                              |
|------------|---------------------------|-----------------------------------------------------|
| `cursor`   | `cursor://`               | `cursor://file/{path}:{line}`                       |
| `vscode`   | `vscode://`               | `vscode://file/{path}:{line}`                       |
| `idea`     | `jetbrains://idea/`       | `jetbrains://idea/navigate/reference?path={p}&line={l}` |
| `webstorm` | `jetbrains://webstorm/`   | `jetbrains://webstorm/navigate/reference?path={p}&line={l}` |
| `pycharm`  | `jetbrains://pycharm/`    | `jetbrains://pycharm/navigate/reference?path={p}&line={l}` |
| `goland`   | `jetbrains://goland/`     | `jetbrains://goland/navigate/reference?path={p}&line={l}` |
| `sublime`  | `subl://`                 | `subl://open?url=file://{path}&line={line}`         |

## Hierarchy Design Best Practices

1. **Main diagram**: 4-8 nodes showing high-level architecture
2. **Second level**: 6-12 nodes per sub-diagram showing module internals
3. **Third level**: Specific file-level details (leaf nodes with links)
4. **Max depth**: Keep to 3 levels; 4 is acceptable for very large projects
5. **Parent links**: Always set `parent` on sub-diagrams for breadcrumb navigation
6. **Naming**: Use descriptive diagram keys like `"auth-detail"`, `"data-layer"` not `"sub1"`
