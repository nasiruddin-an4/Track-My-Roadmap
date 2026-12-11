/* Where people can share a link: each site's share URL, colour and logo. Used by the Road Card and Friends pages. */

/** `prefill`: the site fills in the text itself (LinkedIn and Facebook only take the link). */
export type Network = { id: string; label: string; color: string; icon: React.ReactNode; prefill: boolean; url: (text: string, link: string) => string };
const enc = encodeURIComponent;
const glyph = (d: string) => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;

export const NETWORKS: Network[] = [
  {
    id: "linkedin", label: "LinkedIn", color: "#0A66C2", prefill: false,
    url: (_t, l) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(l)}`,
    icon: glyph("M6.9 8.6H3.4V20h3.5V8.6ZM5.2 3a2 2 0 1 0 0 4.1A2 2 0 0 0 5.2 3Zm14.9 10c0-3-1.6-4.7-4.2-4.7-1.7 0-2.6.9-3.1 1.6V8.6H9.4V20h3.4v-5.8c0-1.5.3-3 2.2-3 1.8 0 1.8 1.7 1.8 3.1V20h3.4v-7Z"),
  },
  {
    id: "x", label: "X", color: "#000000", prefill: true,
    url: (t, l) => `https://x.com/intent/post?text=${enc(t)}&url=${enc(l)}`,
    icon: glyph("M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"),
  },
  {
    id: "facebook", label: "Facebook", color: "#1877F2", prefill: false,
    url: (_t, l) => `https://www.facebook.com/sharer/sharer.php?u=${enc(l)}`,
    icon: glyph("M13.5 21v-7.5h2.6l.4-3.1h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H7.8v3.1h2.6V21h3.1Z"),
  },
  {
    id: "whatsapp", label: "WhatsApp", color: "#25D366", prefill: true,
    url: (t, l) => `https://wa.me/?text=${enc(`${t}\n${l}`)}`,
    icon: glyph("M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.2 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.3Z"),
  },
  {
    id: "telegram", label: "Telegram", color: "#229ED9", prefill: true,
    url: (t, l) => `https://t.me/share/url?url=${enc(l)}&text=${enc(t)}`,
    icon: glyph("M21.4 4.2 2.9 11.3c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.5c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.5c.3-1.3-.5-1.8-1.4-1.5ZM9 14l9.3-5.9c.5-.3.8-.1.5.2l-7.6 6.9-.3 3.2L9 14Z"),
  },
];
