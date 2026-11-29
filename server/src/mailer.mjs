export function createMemoryMailer() {
  const messages = [];

  return {
    async send(message) {
      messages.push({ ...message, receivedAt: new Date().toISOString() });
    },
    messages,
  };
}