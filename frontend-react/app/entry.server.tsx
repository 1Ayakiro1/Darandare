/**
 * Custom SSR entry for Cloudflare Workers.
 * Uses renderToReadableStream (Web Streams) instead of Node-only renderToPipeableStream
 * so SSR runs in the Workers runtime.
 */
import type { AppLoadContext, EntryContext } from "react-router";
import { ServerRouter } from "react-router";
import { renderToReadableStream } from "react-dom/server";

export const streamTimeout = 5_000;

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext?: AppLoadContext
): Promise<Response> {
  if (request.method.toUpperCase() === "HEAD") {
    return Promise.resolve(
      new Response(null, {
        status: responseStatusCode,
        headers: responseHeaders,
      })
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), streamTimeout + 1000);

  return renderToReadableStream(
    <ServerRouter context={routerContext} url={request.url} />,
    {
      signal: controller.signal,
      onError(error: unknown) {
        responseStatusCode = 500;
        console.error(error);
      },
    }
  )
    .then((stream) => {
      clearTimeout(timeoutId);
      responseHeaders.set("Content-Type", "text/html");
      return new Response(stream, {
        status: responseStatusCode,
        headers: responseHeaders,
      });
    })
    .catch((err) => {
      clearTimeout(timeoutId);
      throw err;
    });
}
