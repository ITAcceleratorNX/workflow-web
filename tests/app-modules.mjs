import { registerHooks } from 'node:module';

/** Загружает модуль приложения вместе с его импортами вида «@/lib/…»: Node сам этот псевдоним не знает. */
export async function importApp(path) {
  const resolver = registerHooks({
    resolve: (specifier, context, nextResolve) =>
      nextResolve(specifier.startsWith('@/') ? new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href : specifier, context),
  });
  try {
    return await import(`../${path}`);
  } finally {
    resolver.deregister();
  }
}
