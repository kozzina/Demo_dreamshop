/**
 * Scrolls the chat to its last message without scrollIntoView.
 * scrollIntoView also scrolls every scrollable ancestor — including the page around the iframe
 * when the demo is embedded on the portfolio site — so sending a message made that page jump.
 * Here only the nearest scrollable container moves (or this document, if the chat scrolls the page itself).
 */
export function scrollToEnd(marker: HTMLElement | null, smooth: boolean): void {
  if (!marker) return;
  let box: HTMLElement | null = marker.parentElement;
  while (box && !isScrollable(box)) box = box.parentElement;
  const target = box ?? (document.scrollingElement as HTMLElement | null);
  target?.scrollTo({ top: target.scrollHeight, behavior: smooth ? "smooth" : "auto" });
}

function isScrollable(el: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(el);
  return (overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight;
}
