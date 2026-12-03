// One renderer per mission type. Renderer issues add a line here:
// quiz #11, reflect/action #13, discovery #14, scenario #15, assistant #21, meeting #33, minigame #34.
import type { RendererRegistry } from './pick';
import { ArticleRenderer } from './renderers/ArticleRenderer';
import { PodcastRenderer, VideoRenderer } from './renderers/MediaRenderer';

export const renderers: RendererRegistry = {
  article: ArticleRenderer,
  video: VideoRenderer,
  podcast: PodcastRenderer,
};
