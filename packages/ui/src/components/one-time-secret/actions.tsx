import { createContext, use, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { CheckGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { SecretContext } from "./context.ts";
import type { Copying } from "./context.ts";
import { saveText } from "./save.ts";
import { oneTimeSecret } from "./one-time-secret.variants.ts";

/** What a button says once it acted, and whether it could not. */
interface Said {
  words: ReactNode;
  failed: boolean;
}

/** Where a button inside `Actions` says it: the one line they share. None, it draws its own. */
const LineContext = createContext<((said: Said) => void) | null>(null);

/** A button and, beside it, the line that says what it did, unless `Actions` holds one for all. */
function Acting({ said, children }: { said: Said; children: ReactElement }): ReactElement {
  const { layout } = use(SecretContext);
  const look = oneTimeSecret({ layout });
  if (use(LineContext) !== null) {
    return children;
  }
  return (
    <div className={look.act()}>
      {children}
      <span role="status" className={look.note({ failed: said.failed })}>
        {said.words}
      </span>
    </div>
  );
}

export type ActionsProps = PartProps<"div"> & {
  /**
   * What the line under the buttons says until a press of one of them has something to say. A secret
   * that starts as `copied` shows it too, with its button already saying "Copied".
   */
  hint?: ReactNode;
};

/**
 * The secret's buttons in one row, `Copy` and `Download`, each as wide as the other, over one line
 * that says what the last one did, which a screen reader is told.
 */
export function Actions({ hint, children, ...rest }: ActionsProps): ReactElement {
  const [said, say] = useState<Said | null>(null);
  const look = oneTimeSecret();
  return usePart("div", look.actions(), rest, {
    children: (
      <LineContext value={say}>
        <div className={look.buttons()}>{children}</div>
        <p role="status" className={look.note({ failed: said?.failed, className: look.said() })}>
          {said === null ? hint : said.words}
        </p>
      </LineContext>
    ),
  });
}

export type CopyProps = Omit<ButtonRootProps, "onClick" | "children"> & {
  /**
   * The button's words before it copies.
   * @default 'Copy'
   */
  children?: ReactNode;
  /**
   * The button's words once it copied.
   * @default 'Copied'
   */
  copiedLabel?: ReactNode;
  /**
   * What the line beside the button says once it copied, which a screen reader is told.
   * @default 'It’s on your clipboard.'
   */
  copiedNote?: ReactNode;
  /**
   * What the line says when the browser refuses to copy, which a screen reader is told.
   * @default 'It couldn’t be copied. Select it and copy it by hand.'
   */
  failedNote?: ReactNode;
};

/**
 * The button that puts the secret on the clipboard, its words alone until it copied, then a tick
 * before them; beside it, a line that says it is on the clipboard, or that the browser refused.
 */
export function Copy({
  children = "Copy",
  copiedLabel = "Copied",
  copiedNote = "It’s on your clipboard.",
  failedNote = "It couldn’t be copied. Select it and copy it by hand.",
  size,
  ...rest
}: CopyProps): ReactElement {
  const { layout, copying, copy } = use(SecretContext);
  const say = use(LineContext);
  const copied = copying === "copied";
  const notes: Record<Copying, ReactNode> = { ready: "", copied: copiedNote, failed: failedNote };
  const act = () => {
    void copy().then((done) => say?.({ words: done ? copiedNote : failedNote, failed: !done }));
  };
  return (
    <Acting said={{ words: notes[copying], failed: copying === "failed" }}>
      <Button.Root {...rest} size={size ?? (layout === "row" ? "sm" : undefined)} onClick={act}>
        {copied ? (
          <Button.Icon>
            <CheckGlyph />
          </Button.Icon>
        ) : null}
        {copied ? copiedLabel : children}
      </Button.Root>
    </Acting>
  );
}

export type DownloadProps = Omit<ButtonRootProps, "onClick" | "children"> & {
  /**
   * The name of the file that is saved, such as "recovery-codes.txt".
   * @default 'secret.txt'
   */
  fileName?: string;
  /**
   * The button's words.
   * @default 'Download'
   */
  children?: ReactNode;
  /**
   * What the line beside the button says once it saved the file, which a screen reader is told.
   * @default 'The file was downloaded.'
   */
  downloadedNote?: ReactNode;
};

/** The button that saves the secret as a text file, one value to a line, and says so. */
export function Download({
  fileName = "secret.txt",
  children = "Download",
  downloadedNote = "The file was downloaded.",
  ...rest
}: DownloadProps): ReactElement {
  const { text } = use(SecretContext);
  const say = use(LineContext);
  const [saved, setSaved] = useState(false);
  const act = () => {
    saveText(fileName, `${text}\n`);
    setSaved(true);
    say?.({ words: downloadedNote, failed: false });
  };
  return (
    <Acting said={{ words: saved ? downloadedNote : "", failed: false }}>
      <Button.Root {...rest} onClick={act}>
        {children}
      </Button.Root>
    </Acting>
  );
}
