#!/usr/bin/env bash
# Installs the command-line parts of the Claude toolkit for Claude Code.
# Needs: Node 20+ (npx), Python 3.10+ (pip), uv (for uvx), and the `claude` CLI.
# Plugin installs that only work INSIDE Claude Code are in plugins.txt.
set -u
ok() { echo "  ✓ $*"; }
try() { echo "→ $1"; shift; "$@" && ok done || echo "  ✗ failed (skip and keep going)"; }

echo "== Skills (into ~/.claude/skills) =="
try "watch: video input"        npx -y skills add bradautomates/claude-video -g -a claude-code -y
try "youtube-to-skill"          npx -y skills add https://github.com/yfe404/youtube-to-skill --skill youtube-to-skill -g -a claude-code -y
try "Remotion skills"           npx -y skills add remotion-dev/skills -g -a claude-code -y
try "Matt Pocock skills"        npx -y skills add mattpocock/skills -g -a claude-code -y
try "Impeccable"                npx -y skills add pbakaus/impeccable -g -a claude-code -y

echo "== MCP servers =="
try "Call Me (phone calls)"     claude mcp add --scope user --transport http call-me https://callmemcp.com/mcp
try "Blender MCP"               claude mcp add --scope user blender -- uvx mcp-for-blender
try "Context7"                  claude mcp add --scope user --transport http context7 https://mcp.context7.com/mcp

echo "== Python tools =="
try "Graphify"                  pip install graphifyy
try "Headroom"                  pip install "headroom-ai[all]"
try "faster-whisper"            pip install faster-whisper
try "Chatterbox TTS"            pip install chatterbox-tts

echo
echo "Done. Next:"
echo "  1. Open Claude Code and paste the lines in claude-toolkit/plugins.txt"
echo "  2. Phone calls: the first call-me use walks you through linking your phone"
echo "  3. Optional with an account/key: Bland MCP, Composio Connect, Firecrawl (see README)"
