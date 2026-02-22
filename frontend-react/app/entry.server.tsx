/**
 * Single SSR entry for both Node (Tauri/SPA build) and Cloudflare Workers.
 * Branches on process.env.CLOUDFLARE: Workers use renderToReadableStream (Web Streams),
 * Node uses renderToPipeableStream + PassThrough (no static import from react-dom/server
 * so Node build does not require renderToReadableStream).
 */
import type { AppLoadContext, EntryContext } from "react-router";
import { ServerRouter } from "react-router";

export const streamTimeout = 5_000;

const isCloudflare = process.env.CLOUDFLARE === "1" || process.env.CLOUDFLARE === "true";

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext?: AppLoadContext
): Promise<Response> {
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  if (isCloudflare) {
    return handleRequestCloudflare(
      request,
      responseStatusCode,
      responseHeaders,
      routerContext
    );
  }

  return handleRequestNode(
    request,
    responseStatusCode,
    responseHeaders,
    routerContext
  );
}

async function handleRequestCloudflare(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext
): Promise<Response> {
  const { renderToReadableStream } = await import("react-dom/server");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), streamTimeout + 1000);

  try {
    const stream = await renderToReadableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        signal: controller.signal,
        onError(error: unknown) {
          responseStatusCode = 500;
          console.error(error);
        },
      }
    );
    clearTimeout(timeoutId);
    responseHeaders.set("Content-Type", "text/html");
    return new Response(stream, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

async function handleRequestNode(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext
): Promise<Response> {
  const [reactDomServer, nodeStream, reactRouterNode] = await Promise.all([
    import("react-dom/server"),
    import("node:stream"),
    import("@react-router/node"),
  ]);

  const { PassThrough } = nodeStream;
  const { createReadableStreamFromReadable } = reactRouterNode;
  const renderToPipeableStream =
    reactDomServer.default?.renderToPipeableStream ??
    reactDomServer.renderToPipeableStream;

  const userAgent = request.headers.get("user-agent");
  const { isbot } = await import("isbot");
  const readyOption: "onAllReady" | "onShellReady" =
    (userAgent && isbot(userAgent)) || routerContext.isSpaMode
      ? "onAllReady"
      : "onShellReady";

  return new Promise((resolve, reject) => {
    let shellRendered = false;
    const timeoutId = setTimeout(() => abort(), streamTimeout + 1000);

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        [readyOption]() {
          shellRendered = true;
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeoutId);
              callback();
            },
          });
          const stream = createReadableStreamFromReadable(body);
          responseHeaders.set("Content-Type", "text/html");
          pipe(body);
          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            })
          );
        },
        onShellError(error: unknown) {
          reject(error);
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          if (shellRendered) {
            console.error(error);
          }
        },
      }
    );
  });
}
