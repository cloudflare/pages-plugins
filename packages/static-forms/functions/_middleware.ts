import type { PluginArgs } from "@cloudflare/pages-plugin-static-forms";

type StaticFormPagesPluginFunction<
  Env = unknown,
  Params extends string = string,
  Data extends Record<string, unknown> = Record<string, unknown>,
> = PagesPluginFunction<Env, Params, Data, PluginArgs>;

export const onRequestPost: StaticFormPagesPluginFunction = async ({
  request,
  next,
  pluginArgs,
}) => {
  let formData!: FormData, name!: string;
  try {
    formData = await request.formData();
    name = (formData.get("static-form-name") as File | string).toString();
  } catch {
    // Not a form submission.
  }

  if (name) {
    formData.delete("static-form-name");
    return pluginArgs.respondWith({ formData, name });
  }

  return next();
};

export const onRequestGet: StaticFormPagesPluginFunction = async ({ next }) => {
  const response = await next();

  return new HTMLRewriter()
    .on("form[data-static-form-name]", {
      element(form) {
        const formName = form.getAttribute("data-static-form-name");
        form.setAttribute("method", "POST");
        form.removeAttribute("action");
        form.append(
          `<input type="hidden" name="static-form-name" value="${formName}" />`,
          { html: true },
        );
      },
    })
    .transform(response);
};
