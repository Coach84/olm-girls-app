import type {
  DrillPrompt,
  GeneratedDrill,
  SessionPrompt,
  GeneratedSession,
  PatternPrompt,
  GeneratedPattern,
} from '../../types';

export interface AIProviderConfig {
  id: string;
  name: string;
  apiKey: string;
  model?: string;
}

export interface AIProviderInterface {
  readonly id: string;
  readonly name: string;
  generateDrill(prompt: DrillPrompt): Promise<GeneratedDrill>;
  generateSession(prompt: SessionPrompt): Promise<GeneratedSession>;
  generatePattern(prompt: PatternPrompt): Promise<GeneratedPattern>;
}

/**
 * AI Provider Registry - allows coaches to add their own AI providers
 * Default: Google Gemini (free tier)
 * Optional: OpenAI, Anthropic Claude, etc.
 */
class AIProviderRegistry {
  private providers: Map<string, AIProviderInterface> = new Map();
  private activeProviderId: string = 'gemini';

  register(provider: AIProviderInterface): void {
    this.providers.set(provider.id, provider);
  }

  setActive(id: string): void {
    if (!this.providers.has(id)) {
      throw new Error(`AI provider '${id}' not registered`);
    }
    this.activeProviderId = id;
  }

  getActive(): AIProviderInterface {
    const provider = this.providers.get(this.activeProviderId);
    if (!provider) {
      throw new Error(`No active AI provider. Configure one in Settings.`);
    }
    return provider;
  }

  getAll(): AIProviderInterface[] {
    return Array.from(this.providers.values());
  }

  getActiveId(): string {
    return this.activeProviderId;
  }
}

export const aiRegistry = new AIProviderRegistry();
