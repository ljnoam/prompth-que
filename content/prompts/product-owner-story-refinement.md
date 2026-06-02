---
id: product-owner-story-refinement
type: prompt
title: Product Owner Story Refinement
summary: Helps a Product Owner turn raw needs into clear user stories and acceptance criteria.
roles:
  - product-owner
tools:
  - Polarion
  - Codex
domains:
  - requirements-engineering
businessAreas:
  - product-management
tags:
  - user-stories
  - acceptance-criteria
  - backlog
maturity: reviewed
author: product-enablement
version: 1.1.0
createdAt: 2026-05-22T00:00:00.000Z
updatedAt: 2026-06-02T00:00:00.000Z
variables:
  - name: raw_need
    label: Raw need or request
    type: textarea
    required: true
  - name: target_user
    label: Target user
    type: text
    default: product user
    required: true
  - name: acceptance_depth
    label: Acceptance criteria depth
    type: select
    options:
      - concise
      - detailed
      - exhaustive
    default: detailed
    required: true
examples:
  - label: Backlog request
    values:
      raw_need: Users need a faster way to find reusable prompts by tool and role.
      target_user: software engineer
      acceptance_depth: detailed
  - label: Compliance workflow
    values:
      raw_need: Reviewers need evidence that requirements have acceptance criteria before implementation starts.
      target_user: product owner
      acceptance_depth: concise
relatedItems:
  - polarion-requirement-quality-rule
  - gitlab-mr-description-rule
---

# Story refinement prompt

Review the request below for a {{target_user}} and rewrite it as a clear user story.

## Raw need

{{raw_need}}

## Acceptance criteria style

Use a {{acceptance_depth}} level of detail.

## Output

Return a user story, measurable acceptance criteria, open questions, dependencies, and suggested validation evidence.
