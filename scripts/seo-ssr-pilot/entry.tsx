import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "../../src/App.tsx";
import { preparePracticeAreaPage } from "../../src/routes/deferredPracticeAreaPages";
import MetaPixelTracker from "../../src/components/MetaPixelTracker";

// Match the client tree's non-rendering components.
function ClientOnlyPlaceholder() {
  return null;
}

// Called by inject.mjs for each sitemap route. No client-only effects execute during SSR.
export async function renderRoute(path: string): Promise<string> {
  await preparePracticeAreaPage(path);
  const html = renderToString(
    <StaticRouter location={path}>
      <ClientOnlyPlaceholder />
      <MetaPixelTracker />
      <ClientOnlyPlaceholder />
      <App />
    </StaticRouter>
  );
  const count = (html.match(/<h1\b/gi) ?? []).length;
  if (count !== 1) throw new Error(`SSR ${path}: expected exactly one H1, found ${count}`);
  return html;
}
