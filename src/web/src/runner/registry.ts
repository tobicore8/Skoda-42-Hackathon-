// One renderer per mission type. Renderer issues add a line here:
// scenario #15 (Boot & Wasser) plugs into ScenarioRenderer by packId.
import { AssistantMission } from '../assistant/AssistantMission';
import type { RendererRegistry } from './pick';
import { Minigame } from './minigame/Minigame';
import { ArticleRenderer } from './renderers/ArticleRenderer';
import { DiscoveryRenderer } from './renderers/DiscoveryRenderer';
import { ActionRenderer, ReflectRenderer } from './renderers/NoteRenderers';
import { MeetingRenderer } from './renderers/MeetingRenderer';
import { PodcastRenderer, VideoRenderer } from './renderers/MediaRenderer';
import { QuizRenderer } from './renderers/QuizRenderer';
import { ScenarioRenderer } from './renderers/ScenarioRenderer';

export const renderers: RendererRegistry = {
  quiz: QuizRenderer,
  article: ArticleRenderer,
  video: VideoRenderer,
  podcast: PodcastRenderer,
  reflect: ReflectRenderer,
  action: ActionRenderer,
  meeting: MeetingRenderer,
  assistant: AssistantMission,
  minigame: Minigame,
  discovery: DiscoveryRenderer,
  scenario: ScenarioRenderer,
};
