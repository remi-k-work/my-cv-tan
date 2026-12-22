# ADR-0011: Motion always animates — no reduced-motion handling

Status: accepted
Date: 2026-12-22

## Context

The portfolio is adopting browser view transitions as a progressive
enhancement (see `.scratch/view-transitions/spec.md`) on top of an existing
`motion` / Base UI / CSS animation system. The standard guidance for both the
View Transition API and React's `<ViewTransition>` is emphatic that animation
must honour `prefers-reduced-motion`. The site owner decided against it: this
portfolio keeps every animation enabled by default, with no reduced-motion
handling, to keep the motion system simple.

## Decision

All animations — view transitions and everything already on `motion`, Base UI,
and CSS — animate unconditionally. No `prefers-reduced-motion` media query
exists anywhere in `src/`, and none is added as part of the view-transitions
work.

## Considered Options

- **Zero out view-transition animation durations under
  `prefers-reduced-motion: reduce`** (the standard recipe): rejected — the owner
  chose simplicity over per-preference adaptation; the site's motion is short
  (~350ms) and scoped to the **Page region**.
- **Per-animation reduced-motion variants**: rejected — it would double the
  motion surface for a small-audience CV site.

## Consequences

- Visitors with `prefers-reduced-motion: reduce` set also see transitions and
  ambient motion.
- Adding the standard media block later is a single small CSS addition, so this
  stays cheap to reverse. Revisit if visitor feedback reports motion discomfort.
