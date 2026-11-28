# Claude toolkit

These are the Claude skills, plugins and MCP servers from Brogan's saved Instagram reels, checked against their real GitHub repos on Nov 28, 2026.
They're for **Claude Code on the laptop**. The chat app can't install them.

How to install:
1. In a terminal, run `bash claude-toolkit/install.sh`. It handles everything installed from the command line.
2. Open Claude Code and paste the lines from `claude-toolkit/plugins.txt`. Those are plugin installs that only work from inside Claude Code.
3. Restart Claude Code.

## ⭐ Top picks for the video channels

| Tool | What it does | Why it helps us | Repo |
|---|---|---|---|
| **watch** (claude-video) | Gives Claude a video input: frames + transcript (Whisper) from any file or link | Study top creators' reels/Shorts and copy what works ("the one that watches videos") | [bradautomates/claude-video](https://github.com/bradautomates/claude-video) |
| **youtube-to-skill** | Turns a YouTube tutorial into a reusable SKILL.md | "Watch this and learn it forever", so lessons survive between chats | [yfe404/youtube-to-skill](https://github.com/yfe404/youtube-to-skill) |
| **Call Me** (phone calls) | Claude rings your phone, asks its question, takes your spoken answer | Approve uploads / get "render done" calls without watching the laptop ("the phone call one") | [radres/call-me](https://github.com/radres/call-me) · hosted at callmemcp.com |
| **Bland MCP** | The phone provider used in the reel: calls, texts, morning briefing calls | Same idea with more control; needs a Bland account (paid phone plan) | [docs.bland.ai/integrations/mcp](https://docs.bland.ai/integrations/mcp/overview) |
| **Remotion skills** | Official Remotion best practices for agents | Our videos are Remotion; fewer render bugs | [remotion-dev/skills](https://github.com/remotion-dev/skills) |
| **Blender MCP** | Lets Claude drive Blender | Higher-end 3D than three.js for future channel upgrades | [ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp) |
| **Chatterbox** | Free text-to-voiceover | Better narration voice than Kokoro | [resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox) |
| **faster-whisper** | Fast speech-to-text with word timings | Exact caption timing (we estimate it now) | [SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper) |
| **last30days** | Researches Reddit, X, YouTube, TikTok from the last 30 days | Finds topics that are trending right now for new videos | [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) |

## Make Claude Code better and cheaper

| Tool | What it does | Repo |
|---|---|---|
| **Matt Pocock skills** (incl. **caveman**) | Engineer-grade habits (plan, test, review); caveman = terse replies, fewer tokens | [mattpocock/skills](https://github.com/mattpocock/skills) |
| **Superpowers** | Makes Claude plan, test and debug properly before building | [obra/superpowers](https://github.com/obra/superpowers) |
| **claude-mem** | Remembers past sessions automatically | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) |
| **Graphify** | Maps a project into a knowledge graph so Claude stops re-reading every file | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) |
| **Headroom** | Compresses what Claude reads, saves tokens | [chopratejas/headroom](https://github.com/chopratejas/headroom) |
| **Impeccable** | Design vocabulary so pages/thumbnails stop looking AI-made | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) |
| **Context7** | Current library docs inside Claude | [upstash/context7](https://github.com/upstash/context7) |
| **Firecrawl** | Reads whole websites for research | [firecrawl/firecrawl-mcp-server](https://github.com/firecrawl/firecrawl-mcp-server) |
| **ccusage** | Shows where your Claude usage goes | [ryoppippi/ccusage](https://github.com/ryoppippi/ccusage) |
| **FreeLLMAPI** | Free tokens from many providers' free tiers (already set up) | from the saved reel |
| **OmniRoute** | One endpoint routing to free AI providers with fallback | [diegosouzapw/OmniRoute](https://github.com/diegosouzapw/OmniRoute) |

## Connect apps / bigger assistants

| Tool | What it does | Repo |
|---|---|---|
| **Composio Connect** | One MCP connection to 1000+ apps (Gmail, Sheets, Notion…) | [docs.composio.dev](https://docs.composio.dev/docs/composio-connect) |
| **OpenJarvis** (Stanford) | Local-first personal assistant | [open-jarvis/OpenJarvis](https://github.com/open-jarvis/OpenJarvis) |

## Skipped on purpose

- **APInex** ("Opus for $0.50 per million"). That's about a tenth of Anthropic's price, which usually means resold or abused keys. Don't put real keys or payment info there.
- **Comment-to-get-it reels** (Motion Reel, the "S2.5" file, the "11 YouTube skills" kit, Duel skill, Token Optimizer, Gbrain, "320 skills", "32 repos"). Their captions don't say what the tool is, so there's nothing to verify. Some may be fine. Get the link and check it before installing.
- **Trading, recipe and sports saves.** These aren't Claude tools.

## Warning

Every skill and plugin can run code on your laptop. Only install from the repos linked above. Never from a link someone DMs you after you comment on a reel.
