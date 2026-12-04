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

// Synthetic handbook entries for the checked-in demo questions. These are not organizer sources.
export const seededQuestionKnowledge: Knowledge = {
  ...knowledge,
  chunks: [
    chunk('safety/slide-1', 'Safety checks', 'Under a tight deadline, keep the standard safety check and escalate the delay to the shift lead.'),
    chunk('safety/slide-2', 'Near misses', 'If a load slips from a cart near a work area, secure the area and report the near miss even if nobody is hurt.'),
    chunk('safety/slide-3', 'Safe starts', 'For anyone joining the team, explain workplace safety before they start working. A colleague who starts on Monday should know the emergency procedure on day one.'),
    chunk('safety/slide-4', 'Office safety', 'Move a cable away from an office walkway and report any hazard you cannot remove safely.'),
    chunk('safety/slide-5', 'Working late', 'If a colleague works late alone and looks exhausted, check in privately and agree on a lighter workload.'),
    chunk('digital/slide-1', 'AI assistance', 'An AI tool can outline a training plan, but the leader checks the facts and makes the decision.'),
    chunk('hr/slide-1', 'Employment changes', 'For an employment contract or role change, contact the HR partner before making any commitment.'),
    chunk('hr/slide-2', 'Finding official rules', 'Find the official working hours and vacation rules in the handbook on the staff portal.'),
    chunk('hr/slide-3', 'Shift changes', 'When an employee changes shifts, check the new shift pattern with scheduling and payroll.'),
    chunk('hr/slide-4', 'Overtime', 'When someone asks for overtime, first check approvals and available staffing before committing.'),
    chunk('team/slide-1', 'Team manual', 'A team manual describes working agreements and gives the group a place to record how it collaborates.'),
    chunk('vacation/slide-1', 'Vacation for new starters', 'When people join midyear, calculate vacation from their start date and share the allowance in their first week.'),
    chunk('vacation/slide-2', 'Vacation exceptions', 'Look up the vacation procedure for exceptions in the handbook and ask the program coordinator if the case is unclear.'),
    chunk('vacation/slide-3', 'Vacation planning', 'Plan vacation with the team before publishing the next annual holiday calendar.'),
    chunk('vacation/slide-4', 'Vacation changes', 'If a colleague needs to move vacation, review coverage and record the revised dates.'),
    chunk('holiday/slide-1', 'Summer shutdown', 'On the first morning after the summer shutdown, inspect equipment and ease into the restart.'),
    chunk('leadership/slide-1', 'Yearly appraisal', 'A fair yearly appraisal focuses on specific examples and gives the employee time to respond.'),
    chunk('leadership/slide-2', 'Vacant positions', 'Before you open a position, ask whether the team still needs the role and talk it through with the HR partner.'),
    chunk('leadership/slide-3', 'Resolving disagreement', 'When people argue about a task, start by listening to both accounts and agreeing on the facts.'),
    chunk('leadership/slide-4', 'Escalating bigger problems', 'If the team cannot solve a bigger problem, raise it with someone who has the authority to help.'),
    chunk('production/slide-1', 'Shift briefing', 'Safety is the first topic to cover at every shift briefing.'),
    chunk('production/slide-2', 'Shift responsibilities', 'The shift supervisor is responsible for making sure people know their assignments and have adequate support.'),
    chunk('production/slide-3', 'Machine stoppage', 'When a machine stops, make the area safe and call the maintenance contact.'),
    chunk('production/slide-4', 'Shift handover', 'A shift handover records open tasks, hazards and anything the incoming shift needs to follow up on.'),
    chunk('production/slide-5', 'Learning from mistakes', 'When someone makes a mistake, first ask what happened and listen to their explanation.'),
    chunk('team/slide-2', 'Leading a new team', 'With a new team, first listen to how the group works and what it needs from you.'),
    chunk('team/slide-3', 'Year-end thanks', 'At year end, thank the team for specific contributions and the difference they made.'),
    chunk('strategy/slide-1', 'Team goals', 'A good team goal clearly supports a goal of your area or department.'),
    chunk('strategy/slide-2', 'Announcing a change', 'When you announce a change, the message that helps your team most gives the reason, what changes and what stays the same.'),
    chunk('finance/slide-1', 'Investments and running costs', 'An investment, unlike a running cost, is typically a larger purchase such as a new machine that is used for years.'),
  ],
};
