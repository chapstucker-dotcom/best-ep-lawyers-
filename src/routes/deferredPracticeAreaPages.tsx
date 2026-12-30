import {
  lazy,
  Suspense,
  type ComponentType,
} from "react";
import { matchPath } from "react-router-dom";

type PageModule = { default: ComponentType };
type PageLoader = () => Promise<PageModule>;

const preloaders = new Map<string, () => Promise<void>>();

function normalizePath(value: string) {
  return value.replace(new RegExp("/+$"), "").toLowerCase() || "/";
}

export function deferPracticeAreaPage(
  paths: string[],
  loader: PageLoader
): ComponentType {

  let prepared: ComponentType | undefined;
  let pending: Promise<PageModule> | undefined;

  const load = () => {
    if (!pending) {
      pending = loader().catch(error => {
        pending = undefined;
        throw error;
      });
    }
    return pending;
  };

  const Deferred = lazy(load);

  for (const path of paths) {
    const key = normalizePath(path);

    if (preloaders.has(key)) {
      throw new Error("Duplicate deferred route: " + path);
    }

    preloaders.set(key, async () => {
      prepared = (await load()).default;
    });
  }

  return function PracticeAreaRoute() {
    const Ready = prepared;

    if (Ready) {
      return <Ready />;
    }

    return (
      <Suspense fallback={
        <main className="flex min-h-64 items-center justify-center bg-slate-50">
          <p role="status" className="text-sm text-slate-600">
            Loading legal information...
          </p>
        </main>
      }>
        <Deferred />
      </Suspense>
    );
  };
}

export async function preparePracticeAreaPage(path: string) {
  const normalized = normalizePath(path);
  const prepare = preloaders.get(normalized) ??
    [...preloaders.entries()].find(([route]) =>
      route.includes("/:") && matchPath({ path: route, end: true }, normalized)
    )?.[1];
  if (prepare) await prepare();
}
