Insights · N.02 · Systems explained

# Does this workflow actually need AI?

The difference between moving information and interpreting it.

By Wayne Shields · 2 min read

Some of the most useful automations have no AI in them. Choosing the simplest dependable method makes the result easier to explain and maintain.

## Use rules for fixed decisions.

If a request arrives with a service selected from a form, a rule can send it to the matching team. If an appointment has a date and time, a scheduled step can create a reminder. These tasks already contain the information needed to act.

There is little reason to ask a language model to interpret a field that has an agreed value. A direct connection is usually easier to test: this value leads to this destination.

## Consider AI when language needs interpretation.

A free-text message is different. Someone might describe the same service in several ways, include unrelated context, or ask two questions in one paragraph. An AI step can help propose a category or prepare a summary.

The distinction is practical: an integration moves information between tools; an AI model interprets or generates information. A single workflow can use both, but they solve different parts of the problem.

> An integration is the connection. AI is an optional step inside the workflow.

## Separate a suggestion from an action.

Suppose a model suggests that a message belongs with the support team. Validate the output against an allowed set of categories. Keep the original message available so a reviewer can check what was inferred.

A model’s answer should not automatically become permission to send a message, alter an account, or make a commitment. Define the actions the workflow may take and which ones need approval.

## Ask a builder to explain the boundary.

Ask which steps use fixed rules, which use a model, and what happens if the model returns an unusable answer. Ask where data goes and how access to connected tools is controlled.

A clear explanation should identify a trigger, an input, a transformation, and an output. If removing the AI step would leave the task working just as well, start without it.

← All insights
