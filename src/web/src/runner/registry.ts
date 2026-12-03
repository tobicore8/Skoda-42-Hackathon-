// One renderer per mission type. Renderer issues add a line here:
// quiz #11, discovery #14, scenario #15, meeting #33, minigame #34.
import { AssistantMission } from '../assistant/AssistantMission';
import type { RendererRegistry } from './pick';
import { ArticleRenderer } from './renderers/ArticleRenderer';
import { ActionRenderer, ReflectRenderer } from './renderers/NoteRenderers';
import { PodcastRenderer, VideoRenderer } from './renderers/MediaRenderer';

export const renderers: RendererRegistry = {
  article: ArticleRenderer,
  video: VideoRenderer,
  podcast: PodcastRenderer,
  reflect: ReflectRenderer,
  action: ActionRenderer,
  assistant: AssistantMission,
};
