// Value Object: ReviewCriteria

import { ReviewType, ReviewRule } from '../types.js';

export class ReviewCriteria {
  constructor(
    public readonly prompt: string,
    public readonly reviewType: ReviewType,
    public readonly rules: ReviewRule[]
  ) {
    if (!prompt.trim()) {
      throw new Error('Prompt cannot be empty');
    }
  }

  hasRule(ruleId: string): boolean {
    return this.rules.some((rule) => rule.id === ruleId);
  }
}