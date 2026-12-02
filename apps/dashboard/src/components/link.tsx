import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Every dashboard link: next/link with prefetching off.
 *
 * The Web Function scales to zero about five minutes after the last request,
 * and an environment that is still starting takes only the request that woke
 * it. Next prefetches every link on screen at once (and again after each
 * refresh, which the home-screen app runs when it comes back), so a visit
 * after a quiet spell sent 8–14 requests into a cold endpoint and all but two
 * got a bare 429. Without prefetching, a page load or a refresh is one
 * request, and a tap fetches its page on the way. Pinned by test/no-prefetch.
 */
export default function Link(props: Omit<ComponentProps<typeof NextLink>, "prefetch">) {
  return <NextLink {...props} prefetch={false} />;
}
