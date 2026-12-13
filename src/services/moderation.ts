/**
 * Content moderation service using Google Perspective API
 * Checks all user inputs before they're displayed in the app
 * Free tier: suitable for our usage
 */

const PERSPECTIVE_API_URL =
  'https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze';

interface PerspectiveScore {
  summaryScore: { value: number };
}

interface PerspectiveResponse {
  attributeScores: {
    TOXICITY?: PerspectiveScore;
    SEVERE_TOXICITY?: PerspectiveScore;
    IDENTITY_ATTACK?: PerspectiveScore;
    INSULT?: PerspectiveScore;
    PROFANITY?: PerspectiveScore;
    THREAT?: PerspectiveScore;
  };
}

export interface ModerationResult {
  approved: boolean;
  reason?: string;
  scores: {
    toxicity: number;
    severeToxicity: number;
    identityAttack: number;
    insult: number;
    profanity: number;
    threat: number;
  };
}

// Thresholds - content above these scores is blocked
const THRESHOLDS = {
  TOXICITY: 0.7,
  SEVERE_TOXICITY: 0.5,
  IDENTITY_ATTACK: 0.5,
  INSULT: 0.7,
  PROFANITY: 0.6,
  THREAT: 0.5,
};

/**
 * Check content for offensive or inappropriate material
 * Returns approved: true if content is safe to display
 */
export async function moderateContent(
  text: string,
  apiKey?: string
): Promise<ModerationResult> {
  // If no API key, use basic local checks as fallback
  if (!apiKey) {
    return localModeration(text);
  }

  try {
    const response = await fetch(`${PERSPECTIVE_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        comment: { text },
        languages: ['en'],
        requestedAttributes: {
          TOXICITY: {},
          SEVERE_TOXICITY: {},
          IDENTITY_ATTACK: {},
          INSULT: {},
          PROFANITY: {},
          THREAT: {},
        },
      }),
    });

    if (!response.ok) {
      console.warn('Perspective API error, falling back to local moderation');
      return localModeration(text);
    }

    const data: PerspectiveResponse = await response.json();

    const scores = {
      toxicity: data.attributeScores.TOXICITY?.summaryScore.value ?? 0,
      severeToxicity: data.attributeScores.SEVERE_TOXICITY?.summaryScore.value ?? 0,
      identityAttack: data.attributeScores.IDENTITY_ATTACK?.summaryScore.value ?? 0,
      insult: data.attributeScores.INSULT?.summaryScore.value ?? 0,
      profanity: data.attributeScores.PROFANITY?.summaryScore.value ?? 0,
      threat: data.attributeScores.THREAT?.summaryScore.value ?? 0,
    };

    const reasons: string[] = [];
    if (scores.severeToxicity >= THRESHOLDS.SEVERE_TOXICITY)
      reasons.push('severely toxic content');
    if (scores.threat >= THRESHOLDS.THREAT) reasons.push('threatening content');
    if (scores.identityAttack >= THRESHOLDS.IDENTITY_ATTACK)
      reasons.push('identity-based attack');
    if (scores.profanity >= THRESHOLDS.PROFANITY) reasons.push('profanity');
    if (scores.toxicity >= THRESHOLDS.TOXICITY) reasons.push('toxic content');
    if (scores.insult >= THRESHOLDS.INSULT) reasons.push('insulting content');

    return {
      approved: reasons.length === 0,
      reason: reasons.length > 0
        ? `Content blocked: ${reasons.join(', ')}. Please rephrase your message.`
        : undefined,
      scores,
    };
  } catch (error) {
    console.warn('Moderation API failed, using local fallback:', error);
    return localModeration(text);
  }
}

/**
 * Basic local moderation fallback when API is unavailable
 * Not as good as Perspective API but catches obvious issues
 */
function localModeration(text: string): ModerationResult {
  const lower = text.toLowerCase();

  // Basic profanity list (keeping it short, Perspective API is the real check)
  const badWords = [
    'fuck', 'shit', 'bitch', 'bastard', 'damn', 'ass', 'dick', 'cunt',
    'wanker', 'bollocks', 'piss', 'crap', 'twat',
  ];

  const found = badWords.filter((w) => {
    const regex = new RegExp(`\\b${w}\\b`, 'i');
    return regex.test(lower);
  });

  if (found.length > 0) {
    return {
      approved: false,
      reason: 'Content blocked: inappropriate language detected. Please rephrase your message.',
      scores: {
        toxicity: 0.9,
        severeToxicity: 0,
        identityAttack: 0,
        insult: 0,
        profanity: 0.9,
        threat: 0,
      },
    };
  }

  // Check for personal information patterns (phone numbers, emails, addresses)
  const phoneRegex = /\b0[0-9]{10,11}\b|\b\+44[0-9]{10,11}\b/;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

  if (phoneRegex.test(text) || emailRegex.test(text)) {
    return {
      approved: false,
      reason:
        'Content blocked: personal information detected (phone number or email). Please do not share personal details in feedback.',
      scores: {
        toxicity: 0,
        severeToxicity: 0,
        identityAttack: 0,
        insult: 0,
        profanity: 0,
        threat: 0,
      },
    };
  }

  return {
    approved: true,
    scores: {
      toxicity: 0,
      severeToxicity: 0,
      identityAttack: 0,
      insult: 0,
      profanity: 0,
      threat: 0,
    },
  };
}

/**
 * Check if content contains personal information that shouldn't be shared
 * This is separate from toxicity - it's about GDPR/data protection
 */
export function containsPersonalInfo(text: string): {
  hasPersonalInfo: boolean;
  type?: string;
} {
  const phoneRegex = /\b0[0-9]{10,11}\b|\b\+44[0-9]{10,11}\b/;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const postcodeRegex = /\b[A-Z]{1,2}[0-9][0-9A-Z]?\s?[0-9][A-Z]{2}\b/i;

  if (phoneRegex.test(text)) return { hasPersonalInfo: true, type: 'phone number' };
  if (emailRegex.test(text)) return { hasPersonalInfo: true, type: 'email address' };
  if (postcodeRegex.test(text)) return { hasPersonalInfo: true, type: 'postcode' };

  return { hasPersonalInfo: false };
}
