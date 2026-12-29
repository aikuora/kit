/** How long the file's address is kept for the browser to read it: Safari reads it after the click. */
const KEPT = 10_000;

/** Saves `text` as a file the browser downloads. It is made in the page and sent nowhere. */
export function saveText(fileName: string, text: string): void {
  const address = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = address;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), KEPT);
}
