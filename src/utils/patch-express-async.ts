import express from "express";

// Async route handler-ууд reject хийвэл автоматаар next(err) дуудна.
// Ингэснээр route handler бүрд try/catch бичих шаардлагагүй.
type AnyFunction = (...args: any[]) => any;

const PATCH_FLAG = "__erpAsyncPatched__";
const ROUTER_PATCH_FLAG = "__erpAsyncRouterPatched__";
const METHODS_TO_PATCH = [
  "use",
  "all",
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "head",
] as const;

const isPromiseLike = (value: unknown): value is Promise<unknown> => {
  return typeof value === "object" && value !== null && "catch" in value;
};

const wrapAsyncHandler = <T extends AnyFunction>(handler: T): T => {
  if (typeof handler !== "function") return handler;
  if ((handler as T & { [PATCH_FLAG]?: boolean })[PATCH_FLAG]) return handler;

  const wrapped = function (this: unknown, ...args: Parameters<T>) {
    const result = handler.apply(this, args);
    const next = args[args.length - 1];
    if (typeof next === "function" && isPromiseLike(result)) {
      result.catch(next);
    }
    return result;
  } as T & { [PATCH_FLAG]?: boolean };

  wrapped[PATCH_FLAG] = true;
  return wrapped;
};

const wrapHandlers = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(wrapHandlers);
  if (typeof value === "function") return wrapAsyncHandler(value as AnyFunction);
  return value;
};

const patchRouterInstance = (router: express.Router) => {
  const target = router as express.Router & { [ROUTER_PATCH_FLAG]?: boolean };
  if (target[ROUTER_PATCH_FLAG]) return router;

  for (const method of METHODS_TO_PATCH) {
    const original = router[method].bind(router);
    router[method] = ((...args: unknown[]) => {
      return original(
        ...(args.map(wrapHandlers) as Parameters<typeof original>),
      );
    }) as (typeof router)[typeof method];
  }

  target[ROUTER_PATCH_FLAG] = true;
  return router;
};

const originalRouter = express.Router;
const currentRouter = express.Router as typeof express.Router & {
  [PATCH_FLAG]?: boolean;
};

if (!currentRouter[PATCH_FLAG]) {
  const patchedRouter = ((...args: Parameters<typeof originalRouter>) => {
    const router = originalRouter(...args);
    return patchRouterInstance(router);
  }) as typeof express.Router & { [PATCH_FLAG]?: boolean };

  patchedRouter[PATCH_FLAG] = true;
  express.Router = patchedRouter;
}
