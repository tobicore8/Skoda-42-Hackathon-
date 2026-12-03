// One renderer per mission type. Renderer issues add a line here:
// discovery #14, scenario #15, meeting #33.
import { AssistantMission } from '../assistant/AssistantMission';
import type { RendererRegistry } from './pick';
import { Minigame } from './minigame/Minigame';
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
  assistant: AssistantMission,
  minigame: Minigame,
};
