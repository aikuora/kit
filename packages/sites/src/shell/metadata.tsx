import type { ReactElement } from "react";

export interface MetadataProps {
  /** The page's title, as the browser's tab shows it. */
  title: string;
  /** What a search result says about the page. */
  description?: string | undefined;
  /** The address the page is known by. */
  canonical?: string | undefined;
}

/** Tells the document about the page. React moves what it draws here into the document's head. */
export function Metadata({ title, description, canonical }: MetadataProps): ReactElement {
  return (
    <>
      <title>{title}</title>
      {description === undefined ? null : <meta name="description" content={description} />}
      {canonical === undefined ? null : <link rel="canonical" href={canonical} />}
    </>
  );
}
