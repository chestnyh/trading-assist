/**
 * An image built locally (Build stage), not yet in any registry.
 * Its local reference is `<app>:<version>`, so a later Release stage can
 * find it from the app and version alone.
 */
export interface BuiltImage {
  app: string;
  version: string;
  localReference: string;
}

/** The {@link BuiltImage} the Build stage produces for an app and version. */
export function builtImageOf(app: string, version: string): BuiltImage {
  return { app, version, localReference: `${app}:${version}` };
}
