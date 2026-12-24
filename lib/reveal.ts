/** `ref` элемента, который нужно показать, как только он появился: прокручивает к нему, если его не видно. */
export function reveal(element: HTMLElement | null): void {
  element?.scrollIntoView({ block: "nearest" });
}
