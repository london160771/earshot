export function createFakeRecognition({ transcript, confidence = 0.95, error } = {}) {
  const instances = [];
  class FakeRecognition {
    constructor() {
      instances.push(this);
    }
    start() {
      setTimeout(() => {
        if (error) {
          this.onerror?.({ error });
          return;
        }
        this.onresult?.({ results: [[{ transcript, confidence }]] });
        this.onend?.();
      }, 0);
    }
  }
  return { FakeRecognition, instances };
}
