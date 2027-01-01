import type { PluginArgs } from "@cloudflare/pages-plugin-graphql";

type GraphQLPagesPluginFunction<
  Env = unknown,
  Params extends string = string,
  Data extends Record<string, unknown> = Record<string, unknown>,
> = PagesPluginFunction<Env, Params, Data, PluginArgs>;

const extractGraphQLQueryFromRequest = async (request: Request) => {
  if (
    /application\/graphql/i.test(request.headers.get("Content-Type") as string)
  ) {
    return { source: await request.text() };
  }

  const { query, variables, operationName } = (await request.json()) as {
    query: string;
    variables?: Record<string, unknown>;
    operationName?: string;
  };

  return {
    source: query,
    variableValues: variables,
    operationName,
  };
};

export const onRequestPost: GraphQLPagesPluginFunction = async ({
  request,
  pluginArgs,
}) => {
  const { schema, graphql } = pluginArgs;

  const result = await graphql({
    schema,
    ...(await extractGraphQLQueryFromRequest(request)),
  });

  return new Response(JSON.stringify(result), {
    headers: { "Content-Type": "application/json" },
  });
};

export { onRequest } from "assets:../static";
