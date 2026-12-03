// Test fixture shared by retrieval and assistant tests.
import type { Knowledge } from '../../pipelines/knowledge';

// Synthetic knowledge, written for the test. Not organizer material.
const chunk = (id: string, title: string, text: string) => ({
  id, unit: id.split('/')[0], kind: 'slide' as const, label: `Label ${id}`, title, text,
  sentences: text.split(/(?<=\.)\s+/),
});
export const knowledge: Knowledge = {
  version: 1,
  units: [],
  chunks: [
    chunk('vacation/slide-2', 'Planning vacation', 'Plan the team vacation in January. Every person takes one block of two weeks. Approve the plan by March.'),
    chunk('new-hire/slide-3', 'Opening a position', 'Talk to your HR Business Partner before you open a position. The requisition needs a job title and a budget.'),
    chunk('conflict/slide-2', 'Problem or conflict', 'A problem is about work. A conflict is about people and needs a calm talk.'),
  ],
  skipped: [],
  redactions: 0,
};
