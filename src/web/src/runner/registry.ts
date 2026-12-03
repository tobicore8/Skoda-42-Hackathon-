// One renderer per mission type. Renderer issues add a line here:
// quiz #11, discovery #14, scenario #15, assistant #21, meeting #33, minigame #34.
import type { RendererRegistry } from './pick';
import { ArticleRenderer } from './renderers/ArticleRenderer';
import { ActionRenderer, ReflectRenderer } from './renderers/NoteRenderers';
import { PodcastRenderer, VideoRenderer } from './renderers/MediaRenderer';
import { QuizRenderer } from './renderers/QuizRenderer';

export const renderers: RendererRegistry = {
  quiz: QuizRenderer,
  article: ArticleRenderer,
  video: VideoRenderer,
  podcast: PodcastRenderer,
  reflect: ReflectRenderer,
  action: ActionRenderer,
};
