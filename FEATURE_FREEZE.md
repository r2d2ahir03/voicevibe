# VoiceVibe Feature Freeze Rules

> **Purpose:** Prevent overbuilding. Protect focus. Ship only what validates the core hypothesis.

---

## Current MVP Scope (LOCKED)

These features exist. Do not expand them:

- Record voice → get instant feedback
- Score (0-100) with 3 actionable tips
- WPM, volume, pause, and filler detection
- Audio playback of recording
- Re-record to beat previous score

**Nothing else ships until validation criteria are met.**

---

## Features NOT To Build Yet

| Feature | Why Not Now |
|---------|-------------|
| User accounts / auth | No signal that users want to return; adds friction to first try |
| Save/export recordings | Unproven that users value history over fresh practice |
| Social sharing | Vanity metric; doesn't prove utility |
| Leaderboards / gamification | Premature engagement tricks before core value is validated |
| Integrations (Zoom, Meet, Slack) | Enterprise complexity before consumer PMF |
| Mobile app | Web works on mobile; native adds maintenance burden |
| AI coaching / advanced analysis | Current heuristics are untested; don't compound unknowns |
| Multiple languages | English-only until core loop is validated |
| Dark mode / themes | Cosmetic; zero impact on validation |
| Onboarding tutorial | If users need a tutorial, the UI is too complex |
| Analytics dashboard | Violates no-tracking constraint; focus on direct feedback |
| Payment / subscription | No monetization until retention is proven |
| Team/org features | B2B pivot before B2C validation is premature |
| Offline mode | Adds complexity; requires service workers |
| Custom scoring weights | Users haven't asked; assumes preferences we don't know |

---

## Feature Gate Criteria

A feature is **allowed** only when ALL of these are true:

### 1. Validation Signal Exists
- [ ] 5+ users have explicitly requested it (unprompted)
- [ ] Request came from users who completed 3+ recording sessions
- [ ] Users can articulate *why* they need it (not just "would be cool")

### 2. Core Loop Is Working
- [ ] 40%+ of first-time users complete at least one full recording
- [ ] 20%+ of users return within 7 days without prompting
- [ ] Users report learning something new about their speaking

### 3. Complexity Check
- [ ] Feature can ship in <1 day of work
- [ ] Feature does not require new infrastructure (DB, auth, storage)
- [ ] Feature does not increase onboarding friction
- [ ] Removing the feature later would be trivial

### 4. Focus Test
- [ ] Building this does NOT delay talking to users
- [ ] Team can explain how this feature improves the core metric (repeat usage)
- [ ] Feature is not a "nice to have" disguised as a "must have"

---

## Signs It's Too Early to Add Complexity

Stop and reassess if you observe any of these:

| Warning Sign | What It Means |
|--------------|---------------|
| Users try once and never return | Core value prop is broken; features won't fix it |
| You're building for imagined users | Talk to real users instead of coding |
| "Users will love this" without evidence | Assumption, not validation |
| Feature request from <3 users | Noise, not signal |
| Building to match competitors | Copying ≠ product-market fit |
| Excited about tech, not outcomes | Engineering-driven, not user-driven |
| Spending hours on edge cases | Over-engineering before finding the main case |
| Can't explain the feature in one sentence | Too complex for MVP |
| Feature requires "just one more thing" | Scope creep in disguise |
| More code than user conversations this week | Wrong ratio |

---

## The One Question Test

Before any feature work, ask:

> **"Will this help us learn faster whether people want to practice speaking with VoiceVibe?"**

- **Yes** → Maybe build it (check criteria above)
- **No** → Don't build it
- **Not sure** → Talk to 3 users first

---

## Exceptions Process

If you believe a feature should bypass the freeze:

1. Write one paragraph explaining the user need (with evidence)
2. Explain what you'll learn by building it
3. Define how you'll measure if it worked
4. Get sign-off from the team

No exceptions for "it's easy to build" or "competitors have it."

---

## Review Schedule

Re-evaluate this freeze after:
- 50 total users have tried the product, OR
- 10 users have used it 3+ times, OR
- 4 weeks have passed

Whichever comes first.

---

*Last updated: February 2026*
