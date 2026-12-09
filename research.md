Research · White paper · Working draft

# Checking AI work with golden data.

How Canary designs verification for AI-assisted data transfer: independent checks, a set of known-correct examples, an explicit error budget, and a person for anything the checks cannot settle.

Authors: Jack Rissling with Ashton Ellis
Date: December 2026
Status: Working paper. Design stage; parameters are illustrative, not measured on a client engagement.

(Diagrams are on the HTML page: /research/index.html. Each is described below.)

## 01 · Abstract

Moving data between business systems is simple one record at a time and expensive when many systems each want the data in a slightly different shape. We call this a golden problem: one system on one side, n systems on the other, and the same simple transfer repeated for each. Writing and maintaining a separate rule-based pipeline for every pair does not scale well for a small business.

This paper describes an AI-assisted alternative and, more importantly, how to check it. Four independent AIs convert each record. Deterministic checks and batch reconciliation test the result. A risk router and a person handle anything the machines disagree on or that is likely to be hard. The system is measured against a golden dataset of known-correct examples, and its residual error is written down as an explicit budget rather than assumed to be small.

We give the budget formulas, explain the difference between false alarms (Type I) and misses (Type II), lay out a cost-per-record framework, and state plainly what has not been measured yet.

## 02 · The problem

A golden problem is data transfer between one system and n systems that each expect the data slightly differently. It runs in either direction. In fan-in, many sources feed one destination. In fan-out, one source feeds many destinations. Either way, each single transfer is easy. The cost is in building, testing, and maintaining a distinct pipeline for each of the n systems, and in trusting the output when nobody can read every record.

That second part is the real risk. A model that is right most of the time still puts wrong values into the destination system some of the time, and a wrong value that nobody sees is worse than a visible failure. So the question is not only “can an AI do the transfer” but “how would we know, and how often would we be wrong without noticing.”

[Figure 1: Fan-in and fan-out. An adapter reads or writes each system’s format; the canonical record in the middle stays the same. Adding a system means adding an adapter and example records, not building a new end-to-end pipeline. Diagram description: Two panels. Fan-in: several source systems feed one canonical record, which goes to one destination. Fan-out: one source feeds a canonical record, which goes to several destinations. An adapter handles each system.]

## 03 · Approach

The pipeline has the same shape in both directions. A record is accepted only when all four AIs agree on every field and every deterministic check passes. Anything else goes to a person, and nothing is retried automatically.

- **Transfer.** AI 1 converts the canonical record into the destination format.

- **Independent outputs.** AIs 2–4 each do the same conversion from the source without seeing AI 1’s output. They use different model families and prompts so their mistakes are less likely to line up. Outputs are compared field by field.

- **Deterministic checks, every record.** A canonical hash covers fields that are not a judgment call. A rule validator checks types, required fields, allowed codes, and duplicate IDs.

- **Reconciliation, per batch.** Control totals such as record counts and sums are compared with an independent source of truth. A batch that fails is held.

- **Risk routing.** Records likely to be hard go to a person even when everything agrees. What counts as risky is defined per domain.

- **Expert resolution.** The person’s version must pass the deterministic checks and a fresh AI comparison. If they override all four AIs, a second independent person must approve.

Four rules fall out of this design, each closing off a common failure. Checkers flag but never edit. Every fix re-passes all checks. No record is retried until it passes. No single person overrides a unanimous flag. Records move through a queue, so network or API failures can be retried without re-running the AIs, and every step is logged.

[Figure 2: The verification pipeline. Rule: nothing reaches the destination system unless the machines agree and the checks pass, or a person has resolved it and the fix has been re-checked. Diagram description: A canonical record goes to four independent AIs. Outputs are compared field by field and run through deterministic checks, then batch reconciliation and a risk router. Clean records are accepted. Disagreements, failed checks or risky records go to an expert whose fix must re-pass all checks before acceptance.]

## 04 · Golden dataset

The golden dataset is a set of records whose correct answer is known, drawn from historical work that people already entered and verified by hand, plus expert labeling where needed. It is the yardstick. Each model is scored against a held-out part of it, divided by time or by source system rather than at random, so the score reflects data the model has not seen. Hard cases such as unusual formats and ambiguous fields are oversampled, because a random sample contains very few of them. Near-duplicates are removed.

The golden set is also how the system improves. Disagreements and misses are resolved by a person, and those corrections feed back into training and new rules. This is a form of active learning: spend human attention on the records that teach the system the most. Audit records and test sets are never used for training, so the estimates stay unbiased.

In production, a random 0.5% of accepted records is audited, and planted known errors measure how often each layer, including the expert, catches a mistake. If two AIs fail together much more often than chance would predict, that pair is not independent and one model should be replaced.

[Figure 3: The golden dataset loop. The gold marker is the held-out set of known-correct examples; it is used to score, never to train. Diagram description: A loop of five steps: golden dataset of known-correct examples, score the system, collect disagreements and misses, a person resolves them, the system learns from the fixes, then repeat.]

## 05 · Error budget

Instead of claiming the system is “accurate,” we write down how a wrong record could still be accepted and add up the chances. There are three routes, shown in Figure 4. The first is plain bad luck: with four independent AIs, the chance that all four are wrong on the same record is the single-model error rate multiplied by itself four times. The second is the one that matters most as models get better: a hard record that fools every AI the same way, is not caught by the deterministic checks, and is not routed to a person. The third is a person’s fix that is itself wrong and still passes the re-check.

[Figure 4: The three terms of the error budget. Their sum, q, is the chance a wrong record is accepted without anyone noticing. Diagram description: Three ways a wrong record can be accepted — independent failures, correlated failures, and an expert fix slipping past the re-check — add up to the total undetected error rate q.]

| Symbol | Meaning | Illustrative value |
|---|---|---|
| `m` | Error or miss rate of each AI | 0.05 at launch, 0.005 at target |
| `m_E` | Share of errors the expert misses | 0.05 |
| `h` | Share of records that are hard | 0.001 |
| `c` | Chance all AIs fail together on a hard record | 0.5 |
| `v` | Share of correlated errors caught by checks and reconciliation | 0.5 |
| `d` | Share of hard records caught by risk routing | 0.8 |

These values are illustrative placeholders chosen to show how the arithmetic works. Each deployment replaces them with measured values.

With those placeholders, the total comes out near 1 in 5,200 records at launch (each AI at 95% accuracy) and near 1 in 16,000 at a target of 99.5% per AI. The point of the exercise is the shape, not the number. At launch the largest term is expert fixes slipping past a weak re-check. At the target accuracy, correlated AI failures dominate, so model diversity (lower `c`) and risk routing (higher `d`) matter more than further gains in single-model accuracy.

| Term | Launch (m = 0.05) | Target (m = 0.005) |
|---|---|---|
| Independent failures | 6.3 × 10⁻⁶ | 6.3 × 10⁻¹⁰ |
| Correlated failures | 6.0 × 10⁻⁵ | 6.0 × 10⁻⁵ |
| Expert fix slips through | 1.25 × 10⁻⁴ | 1.3 × 10⁻⁶ |
| **Total** | **≈ 1.9 × 10⁻⁴** | **≈ 6.1 × 10⁻⁵** |

Illustrative arithmetic under the placeholder values above. Not a measured result.

Over n records, the expected number of undetected errors is `μ = n × q`, with a spread of about `σ = √(n × q × (1 − q))`. Claiming a low rate also has a verification cost: if a random audit of n records finds zero errors, the true rate is below roughly 3/n with 95% confidence (the “rule of three”), so proving a rate of 1 in 5,200 takes about 15,600 error-free audited records.

## 06 · Type I vs Type II

Take the working assumption, or null hypothesis, to be “this record is correct.” A Type I error is a false alarm: a correct record gets flagged. A Type II error is a miss: a wrong record is accepted. They are not equally costly. A false alarm costs a person a few minutes. A miss puts wrong data in your accounting, tax, or customer system.

[Figure 5: Type I and Type II errors for a transfer record. The design accepts more Type I errors in order to keep Type II errors rare. Diagram description: A two by two grid. If a correct record is flagged, that is a Type I false alarm that costs rework time. If a correct record is accepted, it is fine. If a wrong record is flagged, it is caught. If a wrong record is accepted, that is a Type II miss that puts wrong data in the destination system.]

The design keeps Type I errors cheap in three ways. Checkers flag but never edit, so a false flag cannot corrupt a correct record. Flagged records go to a person rather than being retried, so a false flag cannot hand a shared AI mistake another chance to pass. What is left is expert fatigue: the more that is flagged, the less attention each flag gets, and the higher `m_E` climbs. That is a capacity limit, managed by tuning.

| Lever | Effect on Type II (misses) | Type I cost |
|---|---|---|
| Risk routing (raise `d`) | Fewer correlated errors pass unseen | More records sent to a person |
| Checker sensitivity | Fewer misses | More correct records flagged |
| Reconciliation tolerance | Smaller mismatches caught | More batches held |
| Model diversity (lower `c`) | Fewer shared AI mistakes | Slightly more disagreements |
| Second expert on hard records | Expert misses cut sharply | Double expert time on those records |

**Tuning.** Measure the baseline with planted errors. Raise one lever a step, starting with risk routing, and re-measure the miss rate and the size of the review queue. Plant known errors in the queue to track `m_E` as volume grows. Stop when `m_E` starts to rise and back off one step: that is the operating point. Repeat whenever models, data sources, destinations, or staffing change.

## 07 · Cost per record

Whether this approach is worth it is an arithmetic question, and it depends on how many systems there are and how many records flow through them. We compare three ways to do the work. Notation: `n` is the number of varying systems, `x` is records per year, `T` is years.

| Approach | Cost | Grows with |
|---|---|---|
| Manual entry | `C_human = H + y × x × T` — (H hiring and training, y loaded wage per record) | Records, O(x) |
| Separate pipelines | `C_pipe = n × (B + M × T)` — (B build per pipeline, M yearly maintenance) | Systems, O(n); any-to-any, O(n²) |
| AI system | `C_AI = (F + F_m × T) + n × a + c × x × T` — (F build, F_m maintenance, a onboarding per system, c cost per record) | Systems and records, O(n + x) |

With `r` records per system per year, the AI system becomes cheaper than separate pipelines once the number of systems exceeds `n* = (F + F_m × T) ÷ [(B + M × T) − (a + c × r × T)]`. A single very high-volume system can still justify its own pipeline: the AI system wins for a given system only when `r < (B + M × T − a) ÷ (c × T)`. In practice that suggests a hybrid, with dedicated pipelines for the few highest-volume systems and the AI system for the long tail.

This is a framework, not a quote. We do not publish worked dollar figures here because every input is an estimate until it has been measured for a specific client.

## 08 · Limitations

- **Nothing here is a measured result.** The parameters in the error budget are illustrative placeholders. The 95% launch and 99.5% target accuracies are design assumptions, not performance we have achieved.

- **The architecture is a proposal.** It has been specified in detail but has not been validated end to end on a client engagement. The example domains in our internal design (CRM to accounting software, a real estate firm to tax authorities) are hypothetical.

- **Independence is assumed, then tested.** Four AIs from different families are less likely to fail together, not guaranteed. Correlated failure is the hardest term to measure and, at higher accuracy, the largest.

- **People are part of the error rate.** The model assumes an expert misses about 5% of errors. That figure needs measuring, and it worsens as review volume rises.

- **Verification is itself expensive.** Showing a very low error rate takes tens of thousands of clean audited records, which small volumes may never produce. For low-volume work the honest claim is a design, a process, and an audit trail, not a statistic.

- **Costs are estimates.** The break-even point depends on build and maintenance costs that must be replaced with real ones.

- **Not a security or compliance review.** Data handling, access, and regulatory requirements are settled per deployment.

## 09 · For a small business

A small business rarely has dozens of systems, and it should not need a four-model pipeline for every task. What carries over is the discipline. Start from a set of your own examples where the right answer is known. Get a second, independent check on anything important. Define in advance which records are risky enough that a person always looks. Keep a record of what was flagged, what was changed, and why. Measure before claiming accuracy.

In a Canary engagement this shows up as written tests agreed during scoping, a review step that your team approves, and a handover that names who checks what. The amount of checking is set to the stakes: a wrong value in a marketing list is not a wrong value in a tax filing. What is used on any project is stated in the written scope, and we do not promise an error rate we have not measured.

← Back to services   Talk to us about a workflow
