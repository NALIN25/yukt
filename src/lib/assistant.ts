/** Opens the assistant from anywhere in the app, with a question ready to send if there is one. */
export const ASSISTANT = "yukt-assistant";
export const openAssistant = (question?: string) => dispatchEvent(new CustomEvent<string | undefined>(ASSISTANT, { detail: question }));
