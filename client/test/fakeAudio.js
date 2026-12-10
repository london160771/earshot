export function createFakeAudioContextClass() {
  const created = [];
  class FakeParam {
    setValueAtTime() {}
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime() {}
  }
  class FakeAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
      created.push(this);
      this.oscillators = [];
    }
    async resume() {
      this.state = 'running';
    }
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: new FakeParam(),
        connect() {},
        start: (t) => (osc.startedAt = t),
        stop: (t) => {
          osc.stoppedAt = t ?? 'now';
        },
      };
      this.oscillators.push(osc);
      return osc;
    }
    createGain() {
      return { gain: new FakeParam(), connect() {} };
    }
  }
  return { FakeAudioContext, created };
}
