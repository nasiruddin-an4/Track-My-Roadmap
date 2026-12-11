"use client";

import type { SweetAlertOptions } from "sweetalert2";

/*
 * The app's pop-up dialogs (SweetAlert2), in its dark theme: confirm before deleting or resetting something, and
 * text to copy by hand when the browser won't let us use the clipboard. Use these rather than window.confirm,
 * window.prompt or "click again" buttons.
 * The library (with its CSS) is loaded the first time a dialog opens, so pages that never show one don't download it.
 * Titles and messages are always passed as plain text (titleText / text), never HTML: they can hold names people typed.
 */

const load = () => import("sweetalert2").then((m) => m.default);

// SweetAlert2 reads these CSS variables; its own rules have zero specificity, so plain utility classes beat them
const THEME = [
  "[--swal2-backdrop:rgba(2,6,23,.72)]", "[--swal2-background:var(--surface)]", "[--swal2-color:var(--ink)]",
  "[--swal2-border:1px_solid_var(--line)]", "[--swal2-border-radius:22px]", "[--swal2-width:27rem]",
  "[--swal2-padding:1.75rem_1.5rem_1.5rem]", "[--swal2-title-padding:0]", "[--swal2-html-container-padding:.5rem_0_0]",
  "[--swal2-actions-margin:1.5rem_0_0]", "[--swal2-actions-width:100%]", "[--swal2-outline:0_0_0_2px_var(--route)]",
  "[--swal2-input-background:var(--bg)]", "[--swal2-input-border:1px_solid_var(--line)]", "[--swal2-input-border-radius:12px]",
  "[--swal2-input-box-shadow:none]", "[--swal2-input-hover-box-shadow:none]", "[--swal2-input-focus-border:1px_solid_var(--route)]",
  "[--swal2-input-focus-box-shadow:none]",
].join(" ");

const BTN = "inline-flex h-11 min-w-28 flex-1 items-center justify-center rounded-xl px-5 text-[.95rem] font-semibold transition sm:flex-none "
  + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-route";
const BUTTONS = {
  danger: BTN + " bg-danger text-bg hover:brightness-110",
  primary: BTN + " bg-route text-route-ink hover:brightness-110",
  cancel: BTN + " border border-line text-ink hover:border-muted hover:bg-sunk",
};

const svg = (d: string) =>
  `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  trash: svg('<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5M14 11v5"/>'),
  reset: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  upload: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 17v-6m-2.5 2.5L12 11l2.5 2.5"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
};

function base(tone: "danger" | "primary", icon: keyof typeof ICONS): SweetAlertOptions {
  return {
    // a coloured tile instead of SweetAlert's big outlined circle
    icon: tone === "danger" ? "warning" : "info",
    iconHtml: ICONS[icon],
    iconColor: tone === "danger" ? "var(--danger)" : "var(--route)",
    buttonsStyling: false,
    heightAuto: false,
    customClass: {
      container: THEME,
      icon: "mx-auto! mt-0! mb-4! size-14! rounded-2xl! border-0! " + (tone === "danger" ? "bg-danger/12" : "bg-route-soft"),
      title: "font-display text-[1.3rem] leading-snug font-bold tracking-[-.01em]",
      htmlContainer: "text-[.95rem] leading-relaxed text-muted",
      actions: "flex-nowrap gap-2",
      confirmButton: BUTTONS[tone],
      cancelButton: BUTTONS.cancel,
      input: "mx-0 mt-4 mb-0 w-full px-3 py-2.5 text-[.9rem] text-ink",
    },
  };
}

/**
 * Ask before something that can't be undone. Resolves true if they confirm.
 * `danger` (default) colours it red and puts the focus on Cancel; Escape or a click outside cancels.
 */
export async function confirmDialog(o: {
  title: string; text: string; confirm: string; cancel?: string; danger?: boolean; icon?: "trash" | "reset" | "upload";
}): Promise<boolean> {
  const Swal = await load();
  const danger = o.danger !== false;
  const r = await Swal.fire({
    ...base(danger ? "danger" : "primary", o.icon ?? "trash"),
    titleText: o.title,
    text: o.text,
    showCancelButton: true,
    confirmButtonText: o.confirm,
    cancelButtonText: o.cancel ?? "Cancel",
    reverseButtons: true,
    focusCancel: danger,
  });
  return r.isConfirmed;
}

/** When the clipboard can't be used: show the text, selected, so it can be copied by hand. */
export async function copyDialog(title: string, value: string): Promise<void> {
  const Swal = await load();
  const long = value.length > 90 || value.includes("\n");
  const options: SweetAlertOptions = {
    ...base("primary", "copy"),
    titleText: title,
    text: "Your browser blocked copying. Select the text below and copy it.",
    input: long ? "textarea" : "text",
    inputValue: value,
    inputAttributes: { readonly: "true", "aria-label": title, ...(long ? { rows: "6" } : {}) },
    confirmButtonText: "Done",
    didOpen: (popup: HTMLElement) => {
      const field = popup.querySelector<HTMLInputElement | HTMLTextAreaElement>(".swal2-input, .swal2-textarea");
      field?.focus();
      field?.select();
    },
  } as SweetAlertOptions;
  await Swal.fire(options);
}
