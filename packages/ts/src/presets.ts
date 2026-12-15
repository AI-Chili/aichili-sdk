import type {
  Alternative,
  AlternativeAsset,
  AssetCategory,
  AssetRequestSpec,
  SpriteAtlasV1,
} from "./types.js";

export const AssetPresets = {
  portrait(opts?: {
    slotKey?: string;
    label?: string;
    promptHint?: string;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts?.slotKey ?? "portrait",
      kind: "image",
      category: "portrait",
      label: opts?.label ?? "Adapted Character Portrait",
      prompt_hint: opts?.promptHint ?? "",
      nsfw: opts?.nsfw ?? false,
      is_anchor: true,
    };
  },

  walkSpriteSheet4Dir(opts?: {
    slotKey?: string;
    label?: string;
    frameWidth?: number;
    frameHeight?: number;
    framesPerDir?: number;
    fps?: number;
    promptHint?: string;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts?.slotKey ?? "walk_sheet",
      kind: "sprite_sheet",
      category: "sprite",
      label: opts?.label ?? "4-Dir Walk Sprite Sheet",
      prompt_hint: opts?.promptHint ?? "",
      nsfw: opts?.nsfw ?? false,
      spec: {
        directions: ["down", "left", "right", "up"],
        frames_per_dir: opts?.framesPerDir ?? 4,
        frame_width: opts?.frameWidth ?? 64,
        frame_height: opts?.frameHeight ?? 64,
        fps: opts?.fps ?? 8,
      },
    };
  },

  skillAnimation(opts: {
    slotKey: string;
    label: string;
    promptHint?: string;
    frameWidth?: number;
    frameHeight?: number;
    frames?: number;
    fps?: number;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts.slotKey,
      kind: "animation",
      category: "skill",
      label: opts.label,
      prompt_hint: opts.promptHint ?? "",
      nsfw: opts.nsfw ?? false,
      spec: {
        directions: ["down"],
        frames_per_dir: opts.frames ?? 4,
        frame_width: opts.frameWidth ?? 64,
        frame_height: opts.frameHeight ?? 64,
        fps: opts.fps ?? 10,
      },
    };
  },

  sceneImage(opts: {
    slotKey: string;
    label: string;
    promptHint: string;
    category?: AssetCategory;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts.slotKey,
      kind: "scene",
      category: opts.category ?? (opts.nsfw ? "cg" : "scene"),
      label: opts.label,
      prompt_hint: opts.promptHint,
      nsfw: opts.nsfw ?? false,
    };
  },

  sceneVideo(opts: {
    slotKey: string;
    label: string;
    promptHint: string;
    durationS?: 5 | 10 | 15;
    resolution?: "480p" | "768p" | "2k";
    aspectRatio?: string;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts.slotKey,
      kind: "video",
      category: "video",
      label: opts.label,
      prompt_hint: opts.promptHint,
      nsfw: opts.nsfw ?? false,
      spec: {
        duration_s: opts.durationS ?? 5,
        resolution: opts.resolution ?? "768p",
        aspect_ratio: opts.aspectRatio ?? "16:9",
      },
    };
  },

  voiceLine(opts: {
    slotKey: string;
    label: string;
    lineText: string;
    nsfw?: boolean;
  }): AssetRequestSpec {
    return {
      slot_key: opts.slotKey,
      kind: "audio",
      category: "voice",
      label: opts.label,
      prompt_hint: opts.lineText,
      nsfw: opts.nsfw ?? false,
    };
  },
} as const;

export class WrappedAlternative {
  readonly raw: Alternative;

  constructor(alt: Alternative) {
    this.raw = alt;
  }

  get id(): string {
    return this.raw.id;
  }

  get characterId(): string {
    return this.raw.character_id;
  }

  get gameSlug(): string {
    return this.raw.game_slug;
  }

  get label(): string {
    return this.raw.label;
  }

  get role(): Alternative["role"] {
    return this.raw.role;
  }

  get status(): Alternative["status"] {
    return this.raw.status;
  }

  get nsfw(): boolean {
    return this.raw.nsfw;
  }

  get metadata(): Record<string, unknown> {
    return this.raw.metadata ?? {};
  }

  get assets(): AlternativeAsset[] {
    return this.raw.assets ?? [];
  }

  asset(slotKey: string): AlternativeAsset | undefined {
    return this.assets.find((a) => a.slot_key === slotKey);
  }

  assetsByCategory(category: AssetCategory): AlternativeAsset[] {
    return this.assets.filter((a) => a.category === category);
  }

  mediaUrl(slotKey: string): string | null {
    return this.asset(slotKey)?.media_url ?? null;
  }

  spriteAtlas(slotKey = "walk_sheet"): SpriteAtlasV1 | null {
    const a = this.asset(slotKey);
    const atlas = a?.metadata?.atlas;
    if (!atlas || typeof atlas !== "object") return null;
    return atlas as SpriteAtlasV1;
  }

  toJSON(): Alternative {
    return this.raw;
  }
}
