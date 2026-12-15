export type ContentRating = "sfw" | "nsfw";

export type GameScope =
  | "characters:read"
  | "alternatives:read"
  | "alternatives:write"
  | "wallet:spend"
  | "router:use";

export type AlternativeRole =
  | "main"
  | "teammate"
  | "npc"
  | "boss"
  | "romance"
  | "addon"
  | "custom";

export type AssetKind =
  | "image"
  | "sprite_sheet"
  | "animation"
  | "video"
  | "audio"
  | "scene";

export type AssetCategory =
  | "portrait"
  | "sprite"
  | "animation"
  | "scene"
  | "video"
  | "skill"
  | "cg"
  | "voice"
  | "custom";

export interface AiChiliConfig {
  /** API Key (`chili_sk_...`) for Token Router, Video Studio, and public/service endpoints. */
  apiKey?: string;
  /** User Supabase JWT (`eyJ...`) or delegated Game OAuth player grant (`chgs_...`). */
  accessToken?: string;
  /** Content rating policy (`"sfw"` by default; `"nsfw"` targets `.red` hosts where supported). */
  rating?: ContentRating;
  /** Default Game App slug for `alternatives.*` calls. */
  gameSlug?: string;
  /** Registered Game App OAuth client ID (`chg_...`). */
  clientId?: string;
  /** Confidential Game App OAuth client secret (`chgk_...`, server-side only). */
  clientSecret?: string;
  /** Token Router API base URL override (default: `https://token-api.aichili.ai` or `.red`). */
  routerBaseUrl?: string;
  /** Character / Alternatives / Games API base URL (default: `https://character.aichili.ai/api/pet`). */
  characterApiBaseUrl?: string;
  /** Character web app origin for OAuth / import popups (default: `https://character.aichili.ai`). */
  characterWebBaseUrl?: string;
  /** Video Studio & unified wallet API base URL (default: `https://videoapi.aichili.ai`). */
  studioBaseUrl?: string;
  /** ChiliCut / OnlyChili Cinema API base URL override (default: `https://api.chilicut.tv` or `.red`). */
  cinemaBaseUrl?: string;
  /** Custom `fetch` implementation for testing or edge runtimes. */
  fetch?: typeof globalThis.fetch;
  /** Optional extra headers sent on every request. */
  headers?: Record<string, string>;
  /** Default HTTP timeout in milliseconds (default: 120000). */
  timeoutMs?: number;
}

export interface RequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined | null>;
  idempotencyKey?: string;
  rating?: ContentRating;
  timeoutMs?: number;
}

// ---------------------------------------------------------------------------
// Surface 1: Token Router types
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | Array<Record<string, unknown>>;
  name?: string;
  tool_call_id?: string;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stream?: boolean;
  tools?: Array<Record<string, unknown>>;
  tool_choice?: unknown;
  response_format?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AnthropicMessagesRequest {
  model: string;
  max_tokens: number;
  messages: Array<Record<string, unknown>>;
  system?: string | Array<Record<string, unknown>>;
  temperature?: number;
  stream?: boolean;
  [key: string]: unknown;
}

export interface ResponsesRequest {
  model: string;
  input: string | Array<Record<string, unknown>>;
  instructions?: string;
  max_output_tokens?: number;
  temperature?: number;
  stream?: boolean;
  [key: string]: unknown;
}

export interface ImageGenerationRequest {
  model?: string;
  prompt: string;
  n?: number;
  size?: string;
  aspect_ratio?: string;
  quality?: string;
  response_format?: "url" | "b64_json";
  [key: string]: unknown;
}

export interface VoiceSpeechRequest {
  model?: string;
  input: string;
  voice?: string;
  response_format?: string;
  speed?: number;
  [key: string]: unknown;
}

export interface VideoGenerationRequest {
  model?: string;
  prompt: string;
  duration?: number;
  aspect_ratio?: string;
  resolution?: string;
  image_url?: string;
  last_frame_url?: string;
  audio?: boolean;
  [key: string]: unknown;
}

export interface MusicGenerationRequest {
  model?: string;
  prompt: string;
  lyrics?: string;
  instrumental?: boolean;
  reference_audio_url?: string;
  provider?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface PollOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onUpdate?: (snapshot: Record<string, unknown>) => void;
}

// ---------------------------------------------------------------------------
// Surface 2: Characters, Alternatives & Game Developer Portal types
// ---------------------------------------------------------------------------

export interface SpriteFrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpriteAnimation {
  direction?: string;
  row: number;
  fps: number;
  loop: boolean;
  frames: SpriteFrameRect[];
}

export interface SpriteAtlasV1 {
  format: "aichili-sprite-atlas-v1";
  sheetWidth: number;
  sheetHeight: number;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  fps: number;
  directions: string[];
  animations: Record<string, SpriteAnimation>;
}

export interface AssetRequestSpec {
  slot_key: string;
  kind: AssetKind;
  category?: AssetCategory;
  label?: string;
  prompt_hint?: string;
  nsfw?: boolean;
  is_anchor?: boolean;
  spec?: Record<string, unknown>;
}

export interface AlternativeAsset {
  id: string;
  alternative_id: string;
  slot_key: string;
  kind: AssetKind;
  category: AssetCategory;
  label: string;
  prompt_used: string;
  status: "queued" | "generating" | "ready" | "failed" | "blocked";
  media_url: string | null;
  thumbnail_url: string | null;
  width: number | null;
  height: number | null;
  duration_ms: number | null;
  credits_cost: number;
  nsfw: boolean;
  error_code: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Alternative {
  id: string;
  character_id: string;
  owner_id: string;
  game_id: string;
  game_slug: string;
  game_name: string;
  label: string;
  role: AlternativeRole;
  status: "planning" | "generating" | "ready" | "partial" | "failed";
  adaptation_summary: string;
  world_prompt: string;
  nsfw: boolean;
  metadata: Record<string, unknown>;
  credits_total: number;
  assets: AlternativeAsset[];
  created_at: string;
  updated_at: string;
}

export interface AlternativeCreateSpec {
  gameSlug?: string;
  game_slug?: string;
  label?: string;
  role?: AlternativeRole;
  nsfw?: boolean;
  worldContext?: string;
  world_context?: string;
  artStylePrompt?: string;
  art_style_prompt?: string;
  metadataSchema?: Record<string, unknown>;
  metadata_schema?: Record<string, unknown>;
  metadataHints?: Record<string, unknown>;
  metadata_hints?: Record<string, unknown>;
  assets?: AssetRequestSpec[];
  idempotencyKey?: string;
}

export interface AlternativeQuote {
  credits_total: number;
  planning_credits: number;
  balance_credits: number;
  can_afford: boolean;
  nsfw: boolean;
  items: Array<{
    slot_key: string;
    kind: string;
    category: string;
    label: string;
    credits: number;
  }>;
}

export interface AlternativeAppendRequest {
  assets?: AssetRequestSpec[];
  metadataPatch?: Record<string, unknown>;
  metadata_patch?: Record<string, unknown>;
  nsfw?: boolean;
}

export interface GameApp {
  id: string;
  slug: string;
  name: string;
  description: string;
  client_id: string;
  client_secret?: string;
  confidential?: boolean;
  allowed_origins: string[];
  icon_url: string | null;
  homepage_url: string | null;
  art_style_prompt: string;
  world_context: string;
  nsfw_allowed: boolean;
  status: "active" | "archived";
  default_manifest: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface GameStats {
  game_id: string;
  active_grants_count: number;
  total_alternatives_count: number;
  ready_alternatives_count: number;
  total_assets_count: number;
  total_credits_spent: number;
}

export interface OAuthConnectUrlResult {
  url: string;
  codeVerifier: string;
  codeChallenge: string;
  state: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  scopes: GameScope[];
  game_id: string;
  game_slug: string;
  owner_id: string;
  spend_cap_credits: number | null;
  credits_spent: number;
}

export interface RequireOrCreateOptions {
  confirmQuote?: (quote: AlternativeQuote) => boolean | Promise<boolean>;
  forceCreate?: boolean;
  pollIntervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onUpdate?: (alt: Alternative) => void;
}

// ---------------------------------------------------------------------------
// Surface 3: Video Studio & Unified Wallet types
// ---------------------------------------------------------------------------

export interface StudioGenerationRequest {
  mode: string;
  model_id?: string;
  prompt: string;
  aspect_ratio?: string;
  resolution?: string;
  duration_s?: number;
  reference_asset_ids?: string[];
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Surface 4: ChiliCut / OnlyChili Cinema types
// ---------------------------------------------------------------------------

export interface PaginationParams {
  cursor?: string;
  limit?: number;
  [key: string]: string | number | boolean | undefined | null;
}
