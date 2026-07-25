import type { CsvRow, ExtractionResult } from '../../../shared/index.js';
import type { AiProvider, PromptBuilder } from '../domain';
import { AiExtractionError } from '../domain';
import { DefaultPromptBuilder } from './default-prompt-builder';

/**
 * OpenAI-compatible hosted provider for future use with
 * hosted OpenAI, Gemini, Claude, etc.
 *
 * Accepts an optional PromptBuilder for full prompt customization.
 */
export class OpenAIProvider implements AiProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly promptBuilder: PromptBuilder;

  constructor(
    apiKey: string,
    opts: {
      model?: string;
      baseUrl?: string;
      promptBuilder?: PromptBuilder;
    } = {},
  ) {
    if (!apiKey) {
      throw new Error('OpenAIProvider requires an API key');
    }
    this.apiKey = apiKey;
    this.model = opts.model ?? 'gpt-4o';
    this.baseUrl = opts.baseUrl ?? 'https://api.openai.com/v1';
    this.promptBuilder = opts.promptBuilder ?? new DefaultPromptBuilder();
  }

  async extract(records: CsvRow[]): Promise<ExtractionResult[]> {
    const prompt = this.promptBuilder.build(records);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 4096,
        }),
        signal: AbortSignal.timeout(60000),
      });
    } catch (err) {
      throw new AiExtractionError(
        `AI provider request failed: ${err instanceof Error ? err.message : String(err)}`,
        { provider: 'openai' },
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new AiExtractionError(
        `AI provider returned ${response.status}: ${response.statusText}`,
        { provider: 'openai', statusCode: response.status, raw: body },
      );
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new AiExtractionError('AI provider returned non-JSON response', {
        provider: 'openai',
      });
    }

    const content = this.extractContent(json);
    return this.parseResults(content, records.length);
  }

  private extractContent(json: unknown): string {
    const body = json as Record<string, unknown>;
    const choices = body.choices as Array<Record<string, unknown>> | undefined;
    if (!choices || choices.length === 0) {
      throw new AiExtractionError('AI provider returned no choices', { provider: 'openai' });
    }
    const message = choices[0].message as Record<string, unknown> | undefined;
    const content = message?.content as string | undefined;
    if (!content) {
      throw new AiExtractionError('AI provider returned empty message content', {
        provider: 'openai',
      });
    }
    return content;
  }

  private parseResults(content: string, expectedCount: number): ExtractionResult[] {
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/g, '');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\[[\s\S]*\]/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          throw new AiExtractionError('AI response is not valid JSON after extraction attempt', {
            provider: 'openai',
          });
        }
      } else {
        throw new AiExtractionError('AI response is not valid JSON', { provider: 'openai' });
      }
    }

    if (!Array.isArray(parsed)) {
      throw new AiExtractionError('AI response is not a JSON array', { provider: 'openai' });
    }

    if (parsed.length !== expectedCount) {
      throw new AiExtractionError(
        `AI returned ${parsed.length} records but ${expectedCount} were expected`,
        { provider: 'openai' },
      );
    }

    return parsed as ExtractionResult[];
  }
}