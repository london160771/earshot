export const ERROR_CATALOG = Object.freeze({
  invalid_address: {
    message: 'That is not a Solana wallet address.',
    retryable: false,
    nextAction: 'Paste or say the address again.',
    status: 400,
  },
  rpc_unavailable: {
    message: 'Solana is not answering right now.',
    retryable: true,
    nextAction: 'Try again in a moment.',
    status: 503,
  },
  price_unavailable: {
    message: 'Price unavailable for this token.',
    retryable: false,
    nextAction: 'Hear other tokens. This one has no price.',
    status: 404,
  },
  chart_unavailable: {
    message: 'There is no chart data for this token and time range.',
    retryable: false,
    nextAction: 'Try another time range.',
    status: 404,
  },
  provider_unavailable: {
    message: 'A data provider is not answering right now.',
    retryable: true,
    nextAction: 'Try again in a moment.',
    status: 503,
  },
  command_not_understood: {
    message: "I didn't get that.",
    retryable: false,
    nextAction: 'Say help.',
    status: 400,
  },
  low_confidence: {
    message: "I'm not sure I heard the amount right.",
    retryable: false,
    nextAction: 'Repeat the amount.',
    status: 400,
  },
  ambiguous_token: {
    message: 'More than one token has that name.',
    retryable: false,
    nextAction: 'Choose from the options read out.',
    status: 409,
  },
  unknown_token: {
    message: "I couldn't find that token.",
    retryable: false,
    nextAction: 'Say the token again or paste its mint address.',
    status: 404,
  },
  insufficient_balance: {
    message: "You don't have enough for that. Nothing was sent.",
    retryable: false,
    nextAction: 'Say a smaller amount.',
    status: 400,
  },
  quote_expired: {
    message: 'The quote is too old.',
    retryable: true,
    nextAction: 'Listen to the new quote.',
    status: 409,
  },
  high_price_impact: {
    message: 'This trade moves the price more than 5 percent.',
    retryable: false,
    nextAction: 'Confirm a third time or cancel.',
    status: 409,
  },
  user_cancelled: {
    message: 'Cancelled. Nothing was sent.',
    retryable: false,
    nextAction: '',
    status: 400,
  },
  wallet_rejected: {
    message: 'Your wallet rejected the request. Nothing was sent.',
    retryable: false,
    nextAction: 'Start again if you want.',
    status: 400,
  },
  wallet_not_connected: {
    message: 'This needs a connected wallet.',
    retryable: false,
    nextAction: 'Connect a wallet. Press K.',
    status: 401,
  },
  swap_failed: {
    message: 'The swap failed on Solana.',
    retryable: true,
    nextAction: 'Hear the details, then try again.',
    status: 502,
  },
  order_below_minimum: {
    message: 'That order is below the minimum size.',
    retryable: false,
    nextAction: 'Increase the amount.',
    status: 400,
  },
  auth_failed: {
    message: 'The order service could not confirm your wallet.',
    retryable: true,
    nextAction: 'Sign the login message again.',
    status: 401,
  },
  storage_unavailable: {
    message: 'Saved settings are paused right now. Listening still works.',
    retryable: true,
    nextAction: 'Try again later.',
    status: 503,
  },
  not_signed_in: {
    message: 'You need to sign in with your wallet for this.',
    retryable: false,
    nextAction: 'Sign in with your wallet. Press K.',
    status: 401,
  },
  not_authorized: {
    message: 'That is not your data.',
    retryable: false,
    nextAction: '',
    status: 403,
  },
  challenge_expired: {
    message: 'The sign-in message expired or was already used.',
    retryable: true,
    nextAction: 'Sign in again.',
    status: 401,
  },
  provider_busy: {
    message: 'Busy right now.',
    retryable: true,
    nextAction: 'Try again in a moment.',
    status: 503,
  },
  rate_limited: {
    message: 'Too many requests.',
    retryable: true,
    nextAction: 'Wait a few seconds.',
    status: 429,
  },
});

export const ERROR_CODES = Object.freeze(Object.keys(ERROR_CATALOG));

export class EarshotError extends Error {
  constructor(code, overrides = {}) {
    const entry = ERROR_CATALOG[code];
    if (!entry) throw new TypeError(`Unknown error code: ${code}`);
    super(overrides.message ?? entry.message);
    this.code = code;
    this.retryable = entry.retryable;
    this.nextAction = overrides.nextAction ?? entry.nextAction;
    this.status = entry.status;
  }

  toEnvelope() {
    return {
      code: this.code,
      message: this.message,
      retryable: this.retryable,
      nextAction: this.nextAction,
    };
  }
}
