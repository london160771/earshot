export function createFakeRecognition({ transcript, confidence = 0.95, error, silent } = {}) {
  const instances = [];
  class FakeRecognition {
    constructor() {
      instances.push(this);
    }
    abort() {
      this.aborted = true;
    }
    start() {
      if (silent) return;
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
