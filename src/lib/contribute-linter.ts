export interface LintIssue {
  level: 'error' | 'warning' | 'suggestion';
  field: string;
  message: string;
  fixHint?: string;
}

export interface ExistingTaxonomies {
  roles: string[];
  tools: string[];
  domains: string[];
  businessAreas: string[];
  tags: string[];
}

export interface LintInput {
  frontmatter: Record<string, unknown>;
  body: string;
  type: string;
  existingTaxonomies: ExistingTaxonomies;
}

const taxonomyFields = ['roles', 'tools', 'domains', 'businessAreas', 'tags'] as const;

export const lintContribution = (input: LintInput): LintIssue[] => {
  const issues: LintIssue[] = [];
  const summary = typeof input.frontmatter.summary === 'string' ? input.frontmatter.summary : '';

  if (summary && summary.length < 40) {
    issues.push({
      level: 'suggestion',
      field: 'summary',
      message: `Summary is short (${summary.length} chars). Aim for 40-120 to give context.`
    });
  }

  if (summary && summary.length > 200) {
    issues.push({
      level: 'warning',
      field: 'summary',
      message: 'Summary is over 200 chars; trim it for catalog scannability.'
    });
  }

  if (input.type === 'prompt') {
    const verbs = [
      'review',
      'generate',
      'analyze',
      'summarize',
      'explain',
      'write',
      'translate',
      'extract',
      'classify',
      'compare',
      'evaluate',
      'design',
      'plan'
    ];
    const hasVerb = verbs.some((verb) => new RegExp(`\\b${verb}\\b`, 'i').test(input.body));

    if (!hasVerb) {
      issues.push({
        level: 'warning',
        field: 'body',
        message: 'No clear instruction verb detected. Prompts usually start with review/generate/analyze/...'
      });
    }

    if (!/^##\s+Output\b/m.test(input.body)) {
      issues.push({
        level: 'suggestion',
        field: 'body',
        message: 'Consider adding an `## Output` section describing the expected response format.'
      });
    }
  }

  if (Array.isArray(input.frontmatter.tags) && input.frontmatter.tags.length > 8) {
    issues.push({
      level: 'warning',
      field: 'tags',
      message: `You have ${input.frontmatter.tags.length} tags. Aim for 3-6; more dilutes navigation.`
    });
  }

  for (const field of taxonomyFields) {
    const values = input.frontmatter[field];

    if (!Array.isArray(values)) {
      continue;
    }

    for (const value of values) {
      if (typeof value !== 'string') {
        continue;
      }

      if (!input.existingTaxonomies[field].includes(value)) {
        issues.push({
          level: 'suggestion',
          field,
          message: `"${value}" is a new ${field.slice(0, -1)} value. Make sure it's intentional and not a near-duplicate.`
        });
      }
    }
  }

  if (input.body.trim().length < 100) {
    issues.push({
      level: 'warning',
      field: 'body',
      message: 'Body is very short. Reusable assets benefit from context, examples, and edge cases.'
    });
  }

  if (Array.isArray(input.frontmatter.variables)) {
    const declared = new Set(
      input.frontmatter.variables
        .map((variable) => (typeof variable === 'object' && variable !== null && 'name' in variable ? variable.name : undefined))
        .filter((name): name is string => typeof name === 'string')
    );
    const used = new Set([...input.body.matchAll(/\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g)].map((match) => match[1] ?? ''));

    for (const usedName of used) {
      if (!declared.has(usedName)) {
        issues.push({
          level: 'error',
          field: 'variables',
          message: `Body uses {{${usedName}}} but it's not declared in variables.`
        });
      }
    }

    for (const declaredName of declared) {
      if (!used.has(declaredName)) {
        issues.push({
          level: 'warning',
          field: 'variables',
          message: `Variable "${declaredName}" is declared but never used in the body.`
        });
      }
    }
  }

  return issues;
};
