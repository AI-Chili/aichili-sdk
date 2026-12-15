# AI Chili Ecosystem SDK (`@aichili/sdk` · `aichili-sdk` · `aichili-sdk-mcp`)

The official, unified SDK and MCP server for the entire **AI Chili Ecosystem** — TypeScript (zero runtime dependencies, Node 18+ & Browser), Python 3.10+ (async `AiChili` + sync `SyncAiChili`), and a built-in stdio **MCP Server** (`aichili-sdk-mcp`).

## Covered Ecosystem Surfaces

| Surface | Namespace | Production Hosts | Supported Auth |
| --- | --- | --- | --- |
| **1. Token Router** (LLM, Image, Video, Voice, Music) | `chili.router` | `https://token-api.aichili.ai` (SFW) · `https://token-api.aichili.red` (NSFW) · auto-proxied via `https://character.aichili.ai/api/pet/v1/router/*` for `chgs_*` | API Key (`chili_sk_*`), Supabase JWT (`eyJ...`), or **delegated Game OAuth grant (`chgs_*` + `router:use`)** |
| **2. Characters, Alternatives & Game Portal** | `chili.characters`, `chili.alternatives`, `chili.games`, `chili.oauth` | `https://character.aichili.ai/api/pet` · `https://game.aichili.ai` | Supabase JWT (`eyJ...`), Game OAuth (`chgs_*` + PKCE + optional `clientSecret`) |
| **3. Video Studio & Unified Wallet** | `chili.studio` / `chili.wallet` | `https://videoapi.aichili.ai` (configurable `studioBaseUrl`) | API Key (`chili_sk_*`) or Supabase JWT (`eyJ...`) |
| **4. ChiliCut / OnlyChili Cinema** | `chili.cinema` | `https://api.chilicut.tv` (SFW) · `https://api.chilicut.red` (NSFW) | Public (feeds/search) or Supabase JWT (`eyJ...`) |

---

## Install

### TypeScript / JavaScript (`@aichili/sdk`)

```bash
git clone --depth 1 https://github.com/AI-Chili/aichili-sdk.git
npm install ./aichili-sdk/packages/ts
```

### Python (`aichili-sdk`)

```bash
pip install "git+https://github.com/AI-Chili/aichili-sdk.git#subdirectory=packages/python"
```

---

## Quickstart — TypeScript

```ts
import { AiChili, AssetPresets } from "@aichili/sdk";

// 1. Game + Delegated Player Wallet (OAuth 2.0 PKCE + router:use)
const chili = new AiChili({
  gameSlug: "star-pixel-rpg",
  clientId: "chg_your_client_id",
  clientSecret: process.env.AICHILI_GAME_SECRET, // server-side only for confidential games
  rating: "sfw", // or "nsfw" (requires 18+ confirmed account)
});

const { url, codeVerifier } = await chili.oauth.buildConnectUrl({
  redirectUri: "https://mygame.example.com/callback",
  scopes: [
    "characters:read",
    "alternatives:read",
    "alternatives:write",
    "wallet:spend",
    "router:use",
  ],
});

// After OAuth callback:
await chili.oauth.exchangeCode({
  code,
  codeVerifier,
  redirectUri: "https://mygame.example.com/callback",
});

// 2. Ensure player's character has a game-adapted Alternative (portrait + 4-dir walk sheet + stats)
const alt = await chili.alternatives.requireOrCreate(characterId, {
  role: "main",
  assets: [
    AssetPresets.portrait(),
    AssetPresets.walkSpriteSheet4Dir({ frameWidth: 64, frameHeight: 64 }),
  ],
});
const walkAtlas = alt.spriteAtlas("walk_sheet");
const { hp, attack, speed } = alt.metadata;

// 3. Call AI Chili Token Router directly using the SAME player chgs_* token!
// Automatically routes through character.aichili.ai/api/pet/v1/router/* under the player's spend cap.
const reply = await chili.router.chat({
  model: "chili/auto",
  messages: [{ role: "user", content: "Greet the player in character!" }],
});

const bgm = await chili.router.music.generateAndWait({
  prompt: "16-bit synthwave cantina loop",
  instrumental: true,
});

// 4. Unified Wallet, Video Studio & ChiliCut / OnlyChili Cinema
const credits = await chili.studio.getCredits();
const trending = await chili.cinema.feed.trending({ limit: 10 });
```

---

## Quickstart — Python

```python
import asyncio
from aichili_sdk import AiChili, AssetPresets

async def main():
    async with AiChili(
        api_key="chili_sk_...",  # or access_token="eyJ..." / "chgs_..."
        rating="sfw",
    ) as chili:
        # Token Router (LLM, image, video, voice, music)
        chat = await chili.router.chat(
            model="chili/auto",
            messages=[{"role": "user", "content": "Write a 1-line RPG tavern rumor."}],
        )
        print(chat["choices"][0]["message"]["content"])

        # Characters & Alternatives
        chars = await chili.characters.list()
        alt = await chili.alternatives.require_or_create(
            chars[0]["id"],
            {
                "game_slug": "star-pixel-rpg",
                "role": "main",
                "assets": [
                    AssetPresets.portrait(),
                    AssetPresets.walk_sprite_sheet_4dir(frame_width=64, frame_height=64),
                ],
            },
        )
        print(alt.metadata, alt.sprite_atlas("walk_sheet"))

        # Video Studio Wallet & ChiliCut Cinema
        print(await chili.studio.get_credits())
        print(await chili.cinema.feed_trending(limit=5))

asyncio.run(main())
```

Synchronous scripts can use `SyncAiChili` with the exact same namespaces:

```python
from aichili_sdk import SyncAiChili

with SyncAiChili(api_key="chili_sk_...") as chili:
    print(chili.router.public_models())
```

---

## Built-in MCP Server (`aichili-sdk-mcp`)

Both TypeScript and Python ship a zero-config JSON-RPC 2.0 stdio MCP server exposing tools across all 4 ecosystem surfaces (`aichili_router_*`, `aichili_characters_*`, `aichili_alternatives_*`, `aichili_games_*`, `aichili_studio_*`, `aichili_cinema_*`).

```json
{
  "mcpServers": {
    "aichili": {
      "command": "aichili-sdk-mcp",
      "env": {
        "AICHILI_API_KEY": "chili_sk_...",
        "AICHILI_ACCESS_TOKEN": "eyJ_or_chgs_...",
        "AICHILI_RATING": "sfw"
      }
    }
  }
}
```

## Links

- **Game Developer Portal**: <https://game.aichili.ai>
- **Characters & Alternatives**: <https://character.aichili.ai>
- **Token Router Console**: <https://router.aichili.ai>
- **ChiliCut Cinema**: <https://chilicut.tv> · **OnlyChili (18+)**: <https://chilicut.red>
