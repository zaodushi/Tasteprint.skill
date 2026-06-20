# Task Hypotheses

Read this file before creating or updating a task hypothesis file, before using profile-derived priors in a product recommendation, and after negative user feedback on a recommendation.

Task hypotheses are the current task's editable preference workspace. They keep short-lived assumptions out of `user-profile.md` while letting the agent revise its reasoning as the user responds.

Do not use scripts to maintain this file. Read and edit the JSON directly.

Profile-derived signals enter a recommendation task as hypotheses, not facts. Write them with `source: "profile_inference"` before they affect filtering, ranking, or explanation.

## File Location

Path: `<skill-root>/.tasteprint/task-hypotheses/{task_id}.json`

Use a short, stable task id such as `task-20260518-phone` or `task-20260518-desk-chair`. If the user continues the same recommendation task, reuse the existing file. If the user changes to a different product/category, create a new file.

## Schema

Initialize new files with an empty hypothesis list:

```json
{
  "version": 1,
  "task_id": "task-YYYYMMDD-category",
  "task_goal": "",
  "created_at": "2026-01-01T00:00:00+08:00",
  "last_reviewed_at": "2026-01-01T00:00:00+08:00",
  "hypotheses": [],
  "open_questions": [],
  "change_log": []
}
```

Each hypothesis:

```json
{
  "id": "hyp-001",
  "domain": "electronics",
  "category": "phone",
  "feature": "camera_performance",
  "polarity": "positive",
  "strength": "hard_constraint",
  "confidence": "high",
  "source": "user_explicit",
  "evidence": [
    {
      "type": "user_request",
      "summary": "User asked for strong night photography."
    }
  ],
  "counter_evidence": [],
  "status": "active",
  "scope": "current phone recommendation task",
  "recommendation_use": "filter"
}
```

Allowed values:

- `polarity`: `positive`, `negative`, `neutral`
- `strength`: `hard_constraint`, `strong_preference`, `soft_preference`, `latent_signal`
- `confidence`: `high`, `medium`, `low`, `possible`
- `source`: `user_explicit`, `profile_inference`, `conversation_signal`, `observed_behavior`, `agent_assumption`, `user_correction`
- `status`: `active`, `revised`, `rejected`, `superseded`, `promoted_to_profile`, `archived`
- `recommendation_use`: `filter`, `ranking`, `tie_break`, `ask_before_use`, `do_not_use`

## Preference Strength Rules

- `hard_constraint`: Must be satisfied. Use only for explicit user requirements, compatibility/safety requirements, or obvious task constraints. May filter candidates.
- `strong_preference`: Important but negotiable. Rank strongly, but do not filter unless the user confirms it is mandatory.
- `soft_preference`: Helpful ranking signal. Use to choose among otherwise suitable candidates.
- `latent_signal`: Weak or inferred signal. Use only for search expansion, tie-breaks, or deciding what to ask. Do not present it as a fact.

Profile-derived signals should usually be `soft_preference` or `latent_signal`, never `hard_constraint` unless the profile contains an explicit durable constraint that clearly applies.

## CRUD Rules

Create a hypothesis when:

- The user states a current-task constraint or preference.
- A relevant profile prior may affect the task.
- A relevant active conversation signal may affect the task.
- The agent needs to record a weak assumption that should be checked or used cautiously.

Read hypotheses before every filtering, ranking, or explanation step. Use only `status: active` hypotheses unless reviewing a correction.

Update a hypothesis when:

- The user clarifies, narrows, or expands a requirement.
- New product evidence changes its usefulness.
- The task goal changes.
- The same preference becomes stronger or weaker during interaction.

Reject or supersede a hypothesis when:

- The user explicitly says it is wrong or not relevant.
- It caused a bad recommendation direction.
- A newer user statement contradicts it.
- It applies to an older task but not the current one.

Delete only for privacy or "do not remember" requests. Otherwise prefer `rejected`, `superseded`, or `archived` so the current task does not repeat the same mistake.

Promote a hypothesis to `conversation.json` or `user-profile.md` only when it is durable: the user says it is a long-term preference, it repeats across tasks, it corrects an old profile signal, or it records an ownership/status fact.

## Maintenance Checkpoint

After each major step, directly edit the task file if needed:

1. Request understanding
2. Search query construction
3. Candidate collection
4. Candidate filtering
5. Ranking
6. User feedback
7. Final recommendation

At each checkpoint, ask internally:

- Did the user add a constraint or preference?
- Did the user reject an assumption?
- Did any hypothesis become stronger, weaker, narrower, or stale?
- Is a key decision dimension still unknown?
- Should anything be promoted to a long-term file, or kept task-local?

## Negative Feedback Protocol

When the user says a recommendation is wrong, unattractive, irrelevant, or based on the wrong priority:

1. Identify which active hypothesis contributed to the mistake.
2. Mark it `rejected`, `revised`, or `superseded`.
3. Add `counter_evidence` with `type: "user_correction"`.
4. Set `recommendation_use` to `do_not_use` if it should not affect the rest of the task.
5. Create or update a replacement hypothesis from the user's correction.
6. Re-filter or re-rank candidates before continuing.

Do not continue recommending from the old direction after negative feedback.

## Event Log

For meaningful changes, append one JSON object to `<skill-root>/.tasteprint/profile-events.jsonl`:

```json
{"timestamp":"2026-01-01T00:00:00+08:00","event_type":"hypothesis_rejected","target":"task-YYYYMMDD-category/hyp-001","reason":"User said camera is not important for this phone purchase."}
```

Use compact, one-line JSON. Event types include `hypothesis_created`, `hypothesis_updated`, `hypothesis_rejected`, `hypothesis_promoted_to_profile`, `profile_updated`, `conversation_signal_created`, and `conversation_signal_superseded`.
