// One renderer per mission type. Renderer issues add a line here:
// quiz #11, article/video/podcast #12, reflect/action #13, discovery #14, scenario #15,
// assistant #21, meeting #33, minigame #34.
import type { RendererRegistry } from './pick';
import { QuizRenderer } from './QuizRenderer';

export const renderers: RendererRegistry = {
  quiz: QuizRenderer,
};
