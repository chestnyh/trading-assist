import type { AppDefinition, BuiltImage } from '../models';

/** Build stage: turns an app's code into an image (Docker, Buildah, …). */
export interface ImageBuilder {
  /** Builds the app's image and tags it locally as `<app>:<version>`. */
  build(app: AppDefinition, version: string): Promise<BuiltImage>;
}
