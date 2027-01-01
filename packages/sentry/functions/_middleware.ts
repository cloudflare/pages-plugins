import type { PluginArgs, PluginData } from "@cloudflare/pages-plugin-sentry";
import { Toucan } from "toucan-js";

type SentryPagesPluginFunction<
  Env = unknown,
  Params extends string = string,
  Data extends Record<string, unknown> = Record<string, unknown>,
> = PagesPluginFunction<Env, Params, Data & PluginData, PluginArgs>;

export const onRequest: SentryPagesPluginFunction = async (context) => {
  context.data.sentry = new Toucan({
    context,
    ...context.pluginArgs,
  });

  try {
    return await context.next();
  } catch (thrown) {
    context.data.sentry.captureException(thrown);
    throw thrown;
  }
};
