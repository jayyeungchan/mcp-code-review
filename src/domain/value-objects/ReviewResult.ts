// Value Object: ReviewResult

import { Severity, Category } from '../types.js';
import { CodeLocation } from './CodeLocation.js';

export class ReviewResult {
  constructor(
    public readonly severity: Severity,
    public readonly category: Category,
    public readonly message: string,
    public readonly location: CodeLocation,
    public readonly suggestion: string,
    public readonly impact?: string,
    public readonly codeSnippet?: string
  ) {
    if (!message.trim()) {
      throw new Error('Message cannot be empty');
    }
    if (!suggestion.trim()) {
      throw new Error('Suggestion cannot be empty');
    }
  }

  equals(other: ReviewResult): boolean {
    return (
      this.severity === other.severity &&
      this.category === other.category &&
      this.message === other.message &&
      this.location.equals(other.location)
    );
  }
}