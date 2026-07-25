import type { CsvRow, ExtractionResult } from '../../../shared/index.js';
import type { AiProvider, PromptBuilder } from '../domain';
import { AiExtractionError } from '../domain';
import { DefaultPromptBuilder } from './default-prompt-builder';

/**
 * Default AI provider that connects to an OpenAI-compatible gateway.
 *
 * Accepts an optional PromptBuilder for full prompt customization.
 */
export class LocalGatewayProvider implements AiProvider {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly apiKey: string;
  private readonly promptBuilder: PromptBuilder;

  constructor(
    opts: {
      baseUrl?: string;
      model?: string;
      apiKey?: string;
      promptBuilder?: PromptBuilder;
    } = {},
  ) {
    this.baseUrl = opts.baseUrl ?? 'http://localhost:20128/v1';
    this.model = opts.model ?? 'oc/deepseek-v4-flash-free';
    this.apiKey = opts.apiKey ?? 'sk-accc8c6b3c2bd5f3-j2vvlb-94b6dda2';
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
        }),
        signal: AbortSignal.timeout(120000),
      });
    } catch (err) {
      throw new AiExtractionError(
        `AI provider request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new AiExtractionError(
        `AI provider returned ${response.status}: ${response.statusText}`,
        { provider: 'local-gateway', statusCode: response.status, raw: body },
      );
    }

    let json: unknown;
    const rawText = await response.text();
    try {
      // Strip SSE trailing markers that some gateways append (no newline before data:)
      const doneIdx = rawText.lastIndexOf('data: [DONE]');
      const text = doneIdx >= 0 ? rawText.slice(0, doneIdx) : rawText;
      json = JSON.parse(text.trim());
    } catch {
      throw new AiExtractionError('AI provider returned non-JSON response');
    }

    const content = this.extractContent(json);
    return this.parseResults(content, records.length);
  }

  private extractContent(json: unknown): string {
    const body = json as Record<string, unknown>;
    const choices = body.choices as Array<Record<string, unknown>> | undefined;
    if (!choices || choices.length === 0) {
      throw new AiExtractionError('AI provider returned no choices');
    }
    const message = choices[0].message as Record<string, unknown> | undefined;
    const content = message?.content as string | undefined;
    if (!content) {
      throw new AiExtractionError('AI provider returned empty message content');
    }
    return content;
  }

  private parseResults(content: string, expectedCount: number): ExtractionResult[] {
    // Strip code fences if present
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/g, '');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Try to find and extract a JSON array from the response
      const match = cleaned.match(/\[[\s\S]*\]/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          throw new AiExtractionError('AI response is not valid JSON after extraction attempt');
        }
      } else {
        throw new AiExtractionError('AI response is not valid JSON');
      }
    }

    if (!Array.isArray(parsed)) {
      throw new AiExtractionError('AI response is not a JSON array');
    }

    if (parsed.length !== expectedCount) {
      throw new AiExtractionError(
        `AI returned ${parsed.length} records but ${expectedCount} were expected`,
      );
    }

    return parsed as ExtractionResult[];
  }
}