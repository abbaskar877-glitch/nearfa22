import { useState } from "react";
import { cn } from "../lib/utils";

export const CHAT_REACTION_OPTIONS = ["❤️", "⭐", "✨", "👍", "🔥", "😂"] as const;

export const ALLOWED_CHAT_REACTIONS = new Set<string>([
  "❤️",
  "⭐",
  "✨",
  "👍",
  "🔥",
  "😂",
  "👏",
]);

const EMOJI_SEQUENCE_RE =
  /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*(?:\p{Emoji_Modifier})?)/gu;

function toAppleHex(emoji: string, stripFe0f = false): string {
  const codePoints: string[] = [];
  for (const ch of emoji) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (stripFe0f && cp === 0xfe0f) continue;
    codePoints.push(cp.toString(16));
  }
  return codePoints.join("-");
}

export function AppleEmojiIcon({
  emoji,
  size = 18,
  className,
}: {
  emoji: string;
  size?: number;
  className?: string;
}) {
  const [mode, setMode] = useState<"full" | "stripped" | "native">("full");

  if (mode === "native") {
    return (
      <span
        className={cn("inline-block leading-none", className)}
        style={{ fontSize: Math.max(12, size - 1) }}
      >
        {emoji}
      </span>
    );
  }

  const hex = toAppleHex(emoji, mode === "stripped");
  const src = `https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/${hex}.png`;

  return (
    <img
      src={src}
      alt={emoji}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setMode((prev) => (prev === "full" ? "stripped" : "native"))}
      className={cn("inline-block select-none align-[-0.18em] object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function isEmojiOnlyText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const stripped = trimmed.replace(EMOJI_SEQUENCE_RE, "").replace(/\s+/g, "");
  if (stripped.length > 0) return false;
  const matches = trimmed.match(EMOJI_SEQUENCE_RE);
  return Boolean(matches && matches.length > 0 && matches.length <= 4);
}

export function AppleEmojiText({
  text,
  emojiSize = 18,
  className,
}: {
  text: string;
  emojiSize?: number;
  className?: string;
}) {
  if (!text) return null;
  const parts = text.split(EMOJI_SEQUENCE_RE);
  if (parts.length <= 1) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (idx % 2 === 1) {
          return (
            <AppleEmojiIcon
              key={`${idx}-${part}`}
              emoji={part}
              size={emojiSize}
              className="mx-[1px]"
            />
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}
