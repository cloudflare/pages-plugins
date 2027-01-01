import type { ImageResponse } from "@vercel/og";
import type { FunctionComponent } from "react";

type ProvidedProps = {
  pathname: string;
};

// oxlint-disable-next-line typescript/no-empty-object-type, typescript/no-restricted-types -- Published type.
export type PluginArgs<Props extends {} = {}> = {
  imagePathSuffix: string;
  component: FunctionComponent<Props & ProvidedProps>;
  extractors?: {
    on?: Record<string, (props: Props) => HTMLRewriterElementContentHandlers>;
    onDocument?: (props: Props) => HTMLRewriterDocumentContentHandlers;
  };
  options?: ConstructorParameters<typeof ImageResponse>[1];
  onError?: () => Response | Promise<Response>;
  autoInject?: {
    openGraph?: boolean;
  };
};

// oxlint-disable-next-line typescript/no-empty-object-type, typescript/no-restricted-types -- Published type.
export default function <Props extends {} = {}>(
  args: PluginArgs<Props>,
): PagesFunction;
