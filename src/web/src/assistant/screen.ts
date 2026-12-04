// Which mission is open, so the assistant can answer questions about the screen.
// Only ids are sent; the server looks up the mission's text itself.
export interface AssistantScreen { journeyId: string; missionId: string }

let current: AssistantScreen | null = null;

export const setAssistantScreen = (screen: AssistantScreen | null) => { current = screen; };
export const assistantScreen = () => current;
