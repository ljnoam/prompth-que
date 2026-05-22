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
version: 1.0.0
createdAt: 2026-05-22T00:00:00.000Z
updatedAt: 2026-05-22T00:00:00.000Z
visibility: internal
relatedItems:
  - gitlab-mr-description-rule
  - codex-implementation-skill
---

Review this change as a senior engineer. Prioritize correctness, regressions, edge cases, and missing tests. Return findings first with file and line references.
