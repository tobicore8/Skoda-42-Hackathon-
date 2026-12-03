/** Analytics event for quiz help. Never carries anything the leader typed. */
export const askedEvent = (missionId: string, questionIndex: number) =>
  ({ type: 'assistant_asked' as const, missionId, payload: { missionId, questionIndex } });
