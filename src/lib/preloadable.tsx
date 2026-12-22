import { lazy, useState, type ComponentType } from "react";

/**
 * A component in a file of its own, like `lazy`, that can also be fetched
 * ahead of time with `preload()`. Once it's there, it's drawn straight away.
 * `lazy` alone shows the loading state first even then, and React keeps a
 * loading state up for at least 300 ms once it has appeared.
 */
export function preloadable<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let ready: ComponentType<P> | undefined;
  const fetchIt = () =>
    load().then((module) => {
      ready = module.default;
      return module;
    });
  const Lazy = lazy(fetchIt as () => Promise<{ default: ComponentType<object> }>) as ComponentType<P>;

  function Preloadable(props: P) {
    // Chosen once: another type halfway would throw the page away and start over
    const [Component] = useState(() => ready ?? Lazy);
    return <Component {...props} />;
  }
  return Object.assign(Preloadable, { preload: fetchIt });
}
