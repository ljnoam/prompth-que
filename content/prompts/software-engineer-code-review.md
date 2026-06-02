---
id: software-engineer-code-review
type: prompt
title: Software Engineer Code Review
summary: Guides Codex through a focused code review for implementation risks and missing tests.
roles:
  - software-engineer
tools:
  - Codex
  - GitLab
domains:
  - software-engineering
businessAreas:
  - platform-engineering
tags:
  - code-review
  - testing
  - maintainability
maturity: reviewed
author: engineering-enablement
version: 1.1.0
createdAt: 2026-05-22T00:00:00.000Z
updatedAt: 2026-06-02T00:00:00.000Z
variables:
  - name: language
    label: Programming language
    type: select
    options:
      - TypeScript
      - Python
      - Java
      - Go
      - Rust
      - C#
    default: TypeScript
    required: true
  - name: focus_areas
    label: Review focus areas
    type: textarea
    default: Implementation correctness, error handling, missing tests, performance hotspots
    required: false
  - name: pr_diff
    label: Pull request diff
    type: textarea
    required: true
examples:
  - label: TypeScript backend refactor
    values:
      language: TypeScript
      focus_areas: Null safety, async error handling, missing integration tests
      pr_diff: diff --git a/src/api/orders.ts ...
  - label: Python data pipeline
    values:
      language: Python
      focus_areas: Type hints, pandas memory usage, error recovery
      pr_diff: diff --git a/pipelines/etl.py ...
relatedItems:
  - gitlab-mr-description-rule
  - codex-implementation-skill
---

# Code review prompt

You are a senior {{language}} engineer performing a focused code review.

## Focus areas

{{focus_areas}}

## Diff to review

```diff
{{pr_diff}}
```

## Output

Produce a markdown report with sections: Critical, Important, Nits, and Missing tests.
