// Interface Layer: MCP Tool Handler for code review

import { z } from 'zod';
import { CodeReview } from '../../domain/entities/CodeReview.js';
import { ReviewCriteria } from '../../domain/value-objects/ReviewCriteria.js';
import { ReviewType } from '../../domain/types.js';
import { ICodeAnalyzer } from '../../domain/services/ICodeAnalyzer.js';
import { MarkdownFormatter } from '../../infrastructure/formatters/MarkdownFormatter.js';

// Input schema validation
export const ReviewCodeArgsSchema = z.object({
  code: z.string().min(1, 'Code cannot be empty'),
  filePath: z.string().optional().default('untitled.ts'),
  prompt: z.string().min(1, 'Prompt cannot be empty'),
  reviewType: z
    .enum(['architecture', 'quality', 'security', 'performance', 'ddd', 'clean-architecture', 'all'])
    .optional()
    .default('all'),
  language: z.string().optional(),
  config: z
    .object({
      severity: z.enum(['all', 'critical', 'high', 'medium']).optional().default('all'),
      includeScore: z.boolean().optional().default(true),
    })
    .optional(),
});

export type ReviewCodeArgs = z.infer<typeof ReviewCodeArgsSchema>;

export class ReviewCodeHandler {
  constructor(
    private readonly analyzers: ICodeAnalyzer[],
    private readonly formatter: MarkdownFormatter
  ) {}

  async handle(args: unknown): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
    try {
      // Validate input
      const validatedArgs = ReviewCodeArgsSchema.parse(args);

      // Create review criteria
      const criteria = new ReviewCriteria(
        validatedArgs.prompt,
        validatedArgs.reviewType as ReviewType,
        [] // Rules are embedded in analyzers for now
      );

      // Create code review entity
      const codeReview = new CodeReview(
        this.generateId(),
        validatedArgs.code,
        validatedArgs.filePath,
        criteria
      );

      // Execute analysis with relevant analyzers
      const relevantAnalyzers = this.analyzers.filter((analyzer) =>
        analyzer.supports(criteria.reviewType)
      );

      for (const analyzer of relevantAnalyzers) {
        const results = analyzer.analyze(codeReview.code, codeReview.filePath);
        results.forEach((result) => codeReview.addResult(result));
      }

      // Generate markdown report
      const markdown = this.formatter.format(codeReview);

      return {
        content: [
          {
            type: 'text',
            text: markdown,
          },
        ],
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: unknown): { content: Array<{ type: string; text: string }>; isError: boolean } {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return {
      content: [
        {
          type: 'text',
          text: `❌ Error during code review: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }

  private generateId(): string {
    return `review-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}