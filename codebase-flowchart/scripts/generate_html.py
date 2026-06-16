#!/usr/bin/env python3
"""Generate an interactive HTML flowchart from a JSON configuration file.

Usage:
    python3 generate_html.py <config.json> [-o output.html]

Reads the JSON config and assets/template.html, injects diagram data,
and produces a self-contained HTML file. No external dependencies needed.
"""

import json
import os
import sys
import argparse


def find_template():
    """Locate template.html relative to this script."""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    template_path = os.path.join(script_dir, '..', 'assets', 'template.html')
    if os.path.exists(template_path):
        return template_path
    # Fallback: check current directory
    if os.path.exists('assets/template.html'):
        return 'assets/template.html'
    return None


def resolve_links(config, base_path):
    """Convert relative file paths in node links to absolute paths."""
    diagrams = config.get('diagrams', {})
    for diagram in diagrams.values():
        nodes = diagram.get('nodes', {})
        for node_info in nodes.values():
            link = node_info.get('link')
            if not link:
                continue
            # Split path and optional line number
            parts = link.rsplit(':', 1)
            file_path = parts[0]
            line_suffix = ':' + parts[1] if len(parts) > 1 and parts[1].isdigit() else ''
            if len(parts) > 1 and not parts[1].isdigit():
                file_path = link
                line_suffix = ''
            # Make absolute if relative
            if not os.path.isabs(file_path):
                file_path = os.path.join(base_path, file_path)
            node_info['link'] = file_path + line_suffix
    return config


def generate_html(config_path, output_path):
    """Generate the HTML file from config and template."""
    # Read config
    with open(config_path, 'r', encoding='utf-8') as f:
        config = json.load(f)

    # Validate required fields
    if 'title' not in config:
        print('Error: config must have a "title" field', file=sys.stderr)
        sys.exit(1)
    if 'diagrams' not in config or 'main' not in config.get('diagrams', {}):
        print('Error: config must have a "diagrams" object with a "main" diagram', file=sys.stderr)
        sys.exit(1)

    # Resolve base path for file links
    base_path = config.get('basePath', os.path.dirname(os.path.abspath(config_path)))
    config = resolve_links(config, base_path)

    # Remove basePath from config sent to browser (not needed there)
    config.pop('basePath', None)

    # Find and read template
    template_path = find_template()
    if not template_path:
        print('Error: cannot find assets/template.html', file=sys.stderr)
        sys.exit(1)

    with open(template_path, 'r', encoding='utf-8') as f:
        template = f.read()

    # Inject data
    config_json = json.dumps(config, ensure_ascii=False, indent=2)
    html = template.replace('{{TITLE}}', config.get('title', 'Flowchart'))
    html = html.replace('{{CONFIG_JSON}}', config_json)

    # Write output
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(html)

    print(f'Generated: {output_path}')
    print(f'  Title: {config["title"]}')
    print(f'  Diagrams: {len(config["diagrams"])}')
    print(f'  Editor: {config.get("editor", "vscode")}')


def main():
    parser = argparse.ArgumentParser(description='Generate interactive HTML flowchart')
    parser.add_argument('config', help='Path to JSON configuration file')
    parser.add_argument('-o', '--output', default='flowchart.html', help='Output HTML file path')
    args = parser.parse_args()

    if not os.path.exists(args.config):
        print(f'Error: config file not found: {args.config}', file=sys.stderr)
        sys.exit(1)

    generate_html(args.config, args.output)


if __name__ == '__main__':
    main()
