export const VOICE_EXAMPLE_GROUPS = Object.freeze([
  {
    title: 'Your wallet',
    examples: [
      { say: 'read my wallet', intent: 'wallet.read' },
      { say: 'how much is my SOL worth', intent: 'wallet.read' },
      { say: 'what is my best token today', intent: 'ask.ranking' },
      { say: 'what is my biggest holding', intent: 'ask.largest' },
      { say: 'what did I swap today', intent: 'ask.swaps' },
    ],
  },
  {
    title: 'Charts and market',
    examples: [
      { say: 'play BONK week', intent: 'chart.play' },
      { say: 'compare SOL and JUP', intent: 'chart.compare' },
      { say: 'watch WIF', intent: 'watch.add' },
      { say: 'radio market', intent: 'radio.toggle' },
      { say: 'morning brief', intent: 'brief.play' },
      { say: 'new pools', intent: 'pools.read' },
      { say: 'save the sound', intent: 'share.sound' },
    ],
  },
  {
    title: 'Stocks and real-world assets',
    examples: [
      { say: 'stocks', intent: 'rwa.list' },
      { say: 'check NVIDIA', intent: 'rwa.check' },
      { say: 'tell me about gold', intent: 'rwa.check' },
      { say: 'play Tesla week', intent: 'chart.play' },
      { say: 'buy 5 dollars of NVIDIA', intent: 'swap.start' },
    ],
  },
  {
    title: 'Trading',
    examples: [
      { say: 'swap 1 SOL to USDC', intent: 'swap.start' },
      { say: 'buy 10 dollars of WIF', intent: 'swap.start' },
      { say: 'sell half my BONK', intent: 'swap.start' },
      { say: 'sell my WIF if it hits 3 dollars', intent: 'order.create' },
      { say: 'read my orders', intent: 'order.list' },
      { say: 'cancel order 2', intent: 'order.cancel' },
    ],
  },
  {
    title: 'Control',
    examples: [
      { say: 'confirm', intent: 'control.confirm' },
      { say: 'cancel', intent: 'control.cancel' },
      { say: 'choose 2', intent: 'control.choose' },
      { say: 'repeat', intent: 'control.repeat' },
      { say: 'slower', intent: 'control.slower' },
      { say: 'faster', intent: 'control.faster' },
      { say: 'stop', intent: 'control.stop' },
      { say: 'car mode', intent: 'car.toggle' },
      { say: 'help', intent: 'control.help' },
    ],
  },
]);
