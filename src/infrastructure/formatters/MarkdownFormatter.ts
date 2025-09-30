// Infrastructure: Markdown Report Formatter

import { CodeReview } from '../../domain/entities/CodeReview.js';
import { Severity } from '../../domain/types.js';

export class MarkdownFormatter {
  format(codeReview: CodeReview): string {
    const sections: string[] = [];

    // Header
    sections.push('# Code Review Report\n');

    // Summary
    sections.push(this.formatSummary(codeReview));

    // Issues by severity
    sections.push(this.formatIssues(codeReview));

    // Recommendations
    sections.push(this.formatRecommendations(codeReview));

    // Metrics
    sections.push(this.formatMetrics(codeReview));

    // Footer
    sections.push(this.formatFooter());

    return sections.join('\n');
  }

  private formatSummary(codeReview: CodeReview): string {
    const score = codeReview.calculateScore();
    const totalIssues = codeReview.getTotalIssues();
    const critical = codeReview.getResultsBySeverity(Severity.CRITICAL).length;
    const high = codeReview.getResultsBySeverity(Severity.HIGH).length;
    const medium = codeReview.getResultsBySeverity(Severity.MEDIUM).length;

    // Detect if file might be unsupported language
    const fileExt = codeReview.filePath.split('.').pop()?.toLowerCase();
    const isLikelyUnsupported = !codeReview.hasIssues() && !['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs'].includes(fileExt || '');

    let languageWarning = '';
    if (isLikelyUnsupported) {
      languageWarning = `\n> ⚠️ **Language Support Notice**: This analyzer is optimized for TypeScript/JavaScript. The file extension \`.${fileExt}\` may not be fully supported. A score of 10/10 with no issues might indicate limited pattern detection for this language.\n`;
    }

    return `
## 📊 Summary

- **File**: \`${codeReview.filePath}\`
- **Review Type**: ${codeReview.criteria.reviewType}
- **Date**: ${new Date().toISOString()}
- **Overall Score**: ${score}/10
- **Total Issues**: ${totalIssues} (${critical} Critical, ${high} High, ${medium} Medium)
${languageWarning}
---
`;
  }

  private formatIssues(codeReview: CodeReview): string {
    const sections: string[] = ['## 🔍 Issues Found\n'];

    // Critical Issues
    const critical = codeReview.getResultsBySeverity(Severity.CRITICAL);
    if (critical.length > 0) {
      sections.push(`### ❌ Critical Issues (${critical.length})\n`);
      critical.forEach((result, index) => {
        sections.push(
          `${index + 1}. **Line ${result.location.line}**: ${result.message}\n` +
            `   - **Category**: ${result.category}\n` +
            `   - **Impact**: ${result.impact || 'Not specified'}\n` +
            `   - **Suggestion**: ${result.suggestion}\n`
        );
        if (result.codeSnippet) {
          sections.push(`   \`\`\`typescript\n   ${result.codeSnippet}\n   \`\`\`\n`);
        }
      });
    }

    // High Priority Issues
    const high = codeReview.getResultsBySeverity(Severity.HIGH);
    if (high.length > 0) {
      sections.push(`### ⚠️ High Priority Issues (${high.length})\n`);
      high.forEach((result, index) => {
        sections.push(
          `${index + 1}. **Line ${result.location.line}**: ${result.message}\n` +
            `   - **Category**: ${result.category}\n` +
            `   - **Suggestion**: ${result.suggestion}\n`
        );
      });
    }

    // Medium Priority Issues
    const medium = codeReview.getResultsBySeverity(Severity.MEDIUM);
    if (medium.length > 0) {
      sections.push(`### 💡 Medium Priority Issues (${medium.length})\n`);
      medium.forEach((result, index) => {
        sections.push(
          `${index + 1}. **Line ${result.location.line}**: ${result.message}\n` +
            `   - **Suggestion**: ${result.suggestion}\n`
        );
      });
    }

    if (codeReview.getTotalIssues() === 0) {
      const fileExt = codeReview.filePath.split('.').pop()?.toLowerCase();
      const isSupportedLanguage = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs'].includes(fileExt || '');

      if (isSupportedLanguage) {
        sections.push('✅ **No issues found!** Your code follows DDD and Clean Architecture principles.\n');
      } else {
        sections.push(`⚠️ **No issues detected**, but this may be due to limited support for \`.${fileExt}\` files.\n\n`);
        sections.push('**Current Support**: TypeScript/JavaScript (`.ts`, `.tsx`, `.js`, `.jsx`)\n\n');
        sections.push('**For other languages**: This analyzer may not detect language-specific patterns. Consider:\n');
        sections.push('- Using language-specific linters (e.g., `golangci-lint` for Go, `pylint` for Python)\n');
        sections.push('- Manually reviewing against DDD and Clean Architecture principles\n');
      }
    }

    sections.push('---\n');
    return sections.join('\n');
  }

  private formatRecommendations(codeReview: CodeReview): string {
    const sections: string[] = ['## ✅ Recommendations\n'];

    const critical = codeReview.getResultsBySeverity(Severity.CRITICAL);
    const high = codeReview.getResultsBySeverity(Severity.HIGH);

    if (critical.length > 0) {
      sections.push('### Immediate Actions (Critical)\n');
      critical.forEach((result, index) => {
        sections.push(`${index + 1}. Fix: ${result.message} at line ${result.location.line}`);
      });
      sections.push('');
    }

    if (high.length > 0) {
      sections.push('### Short-term Improvements (High Priority)\n');
      high.forEach((result, index) => {
        sections.push(`${index + 1}. Address: ${result.message} at line ${result.location.line}`);
      });
      sections.push('');
    }

    sections.push('---\n');
    return sections.join('\n');
  }

  private formatMetrics(codeReview: CodeReview): string {
    const score = codeReview.calculateScore();
    const critical = codeReview.getResultsBySeverity(Severity.CRITICAL).length;
    const high = codeReview.getResultsBySeverity(Severity.HIGH).length;
    const medium = codeReview.getResultsBySeverity(Severity.MEDIUM).length;
    const low = codeReview.getResultsBySeverity(Severity.LOW).length;

    return `
## 📈 Metrics

| Metric | Value |
|--------|-------|
| Overall Score | ${score}/10 |
| Critical Issues | ${critical} |
| High Priority | ${high} |
| Medium Priority | ${medium} |
| Low Priority | ${low} |
| **Total Issues** | **${codeReview.getTotalIssues()}** |

---
`;
  }

  private formatFooter(): string {
    return `
*Generated by MCP Code Review Server | Based on DDD & Clean Architecture Principles*
`;
  }
}