"use client";

import { use, type ComponentProps, type ReactNode } from "react";
import { AnimateIcon as Base } from "@animate-ui/react/icons";

const LAZY = Symbol.for("react.lazy");

/** A lazy element, which is how a server component's child can reach a client component. */
function isLazy(node: unknown): node is { _payload: PromiseLike<ReactNode> } {
  if (typeof node !== "object" || node === null) return false;
  const n = node as { $$typeof?: unknown; _payload?: unknown };
  return n.$$typeof === LAZY && typeof (n._payload as PromiseLike<unknown> | undefined)?.then === "function";
}

/**
 * The library's AnimateIcon, safe to use with `asChild` from a server component.
 *
 * With `asChild` the library renders its child only if `isValidElement(child)` holds, and renders nothing
 * otherwise. A child sent from a server component can arrive as a lazy element, which fails that check, so the
 * child disappeared: an FAQ question lost its <summary> and showed the browser's bare "Details". This waits for
 * the lazy child, then hands the real element on.
 */
export function AnimateIcon(props: ComponentProps<typeof Base>) {
  const { children } = props;
  if (!isLazy(children)) return <Base {...props} />;
  // only a resolved child changes; every other prop is passed through as given
  return <Base {...({ ...props, children: use(children._payload) } as ComponentProps<typeof Base>)} />;
}
