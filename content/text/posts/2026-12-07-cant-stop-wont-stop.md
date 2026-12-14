---
author: ajfisher
date: 2026-12-07 13:50:00+11:00
layout: post
slug: cant-stop-wont-stop
title: "Can't stop, won't stop: Automated verification of long-running agentic loops"
tags: ai, development, agents, presentation, conference
excerpt: >
  How do you get a coding agent to keep working for hours and still know when to
  stop and ask you a question? Transcript and slides from my AI Engineer Sydney
  2026 talk.
twitter_excerpt: >
  An agent can fix a broken test. Who decides whether a former manager can see
  an employee's new notes? Slides and transcript from AI Engineer Sydney.
featureimage: ../../img/posts/presentations/aiesyd26/engineering-handover.webp
imageby: ajfisher - ChatGPT Images
listimage: ../../img/posts/presentations/aiesyd26/review-markup.webp
smalltitle: true
---

I gave this talk at [AI Engineer
Sydney](https://webdirections.org/ai-engineer/speakers/aj-fisher/)
on 7 December 2026. The slides are embedded below, followed by an
[edited transcript](#cant-stop-wont-stop) based on my speaker notes.

<p class="mediacontainer"><iframe
  title="Can't stop, won't stop slides"
  src="https://aiesyd26.ajf.io/embed/" loading="lazy" allowfullscreen></iframe></p>

<p class="caption"><a href="https://aiesyd26.ajf.io/">Can't stop, won't stop</a>
- (CC) ajfisher</p>

You can [open the slides full screen](https://aiesyd26.ajf.io/) or grab the
[verification checklist, worked examples and further reading](/aiesyd26/#resources).

## Can't stop, won't stop

Thank you, David, for that wonderful introduction. Hello, everybody. I'm
really pleased to be here today to talk about engineering our systems and our
processes for long-running autonomous development.

### A different engineer every day

I want you to imagine a dev arriving on your team today. Tomorrow, you're
going to get a different engineer. And a different one the day after that. And
the day after that.

They can all write code competently.

The problem is everything they don't know. Why does your system exist? What's
already been decided? What needs to stay consistent? Where does their
authority begin and end?

> Our engineering environments are inherently social.

In a human team, most of that lives in our relationships and our shared
history, alongside what we've written down over the life of the product.

We're asking transient agents to do substantial amounts of work without an
environment that gives them all that information, support and context.

So that's what I want to talk about today. How do our systems, processes and
people all need to change so we can trust agents to work for extended periods
of time?

### The tests pass. Did we build the right thing?

Let's start with the development loop that everyone knows. This is your basic
[Ralph loop](https://ghuntley.com/loop/).

![In phase 0 a person sets the goal and assesses the result. Failed tests send
the agent back to its build step.](../../img/posts/presentations/aiesyd26/phase-0.webp)
*The loop most of us start with.*

The human supplies the intent. The agent goes away and builds. Tests and CI
provide backpressure when things fail so the agent can repair them. At the
end, the human assesses completeness against the original intent.

Here we're able to delegate individual implementation tasks. The agent can fix
what the tests tell it is broken, but the human is still doing the broader
assessment of what's right.

This becomes our first bottleneck.

We can generate code much faster than a human can review it.

Passing tests by themselves don't demonstrate that the right thing has
actually been built.

We're relying on our reviewers to notice assumptions the tests haven't
captured, or a requirement the implementation missed.

The agent can only correct based on the [feedback available to
it](/2026/06/13/fail-fast-fix-faster/).

So the obvious next thing is to throw a little constructive sand in the gears.
We add some independent review into the feedback loop.

### Who catches what the tests miss?

Our original loop stays in place, but we're adding more sources of feedback.
Maybe it's a specialist subagent looking at security or QA, or an adversarial
reviewer challenging the approach.

![In phase 1 an independent reviewer feeds findings back to the coding agent
alongside test failures.](../../img/posts/presentations/aiesyd26/phase-1.webp)
*The coding agent gets a second pair of eyes on its work.*

Now the agent can implement, test, receive critique, make repairs and do more
of the review-and-fix cycle without human intervention all the time.

### Who entered those hours?

Here's an example from an internal app. We added a way for an admin to enter
hours on behalf of an employee.

The manager checking that timesheet needed to see who'd entered the hours and
why. They can't just assume the hours came from the employee.

The review agent spotted that someone could approve the timesheet without
seeing those details.

So it fed that back and the coding agent went and fixed it.

![The reviewer flags that a manager can approve a week without seeing who
edited it or why. The agent fixes the problem and tests the change in the
same loop.](../../img/posts/presentations/aiesyd26/timesheets-missing-details.webp)
*Nobody had to step in between the review and the fix.*

That's useful backpressure that allows the loop to progress towards the
intent.

Now, the human is still part of this loop.

We still assess completeness and retain the consequential decisions. What's
changed is how much corrective work happens before the agent hands back.

### More correction, harder handover

But now different things begin to break.

Reviewers disagree.

We get nitpicks and invented work based on assumptions that aren't even true
for this system.

![Two reviewers tell the agent to add and remove the same thing. A third
asks it to fix a passing test.](../../img/posts/presentations/aiesyd26/phase-1-breaks.webp)
*That “failing” test? All 93 tests in the file passed.*

The development agent may accept it because it hasn't got a reliable basis for
pushing back against somewhat reasonable suggestions.

So we get big, bloated changes and pull requests (PRs) with extensive review
threads attached.

We've delegated more corrective work, but we haven't made the human's final
assessment any easier.

In fact, we've probably made it harder.

![A growing pile of changes sits between the agent's review loop and the
person assessing the result.](../../img/posts/presentations/aiesyd26/harder-handoff.webp)
*By the time it gets back to us, there's a lot more to review.*

We've added critique, but now we need a common definition of what good looks
like for everyone working on the change.

### When should the agent push back?

We need to put common context somewhere it can be accessed by all agent
sessions. The builder and the reviewers all use the same references. What's
the intended behaviour? What are the acceptance criteria? What architectural
decisions have we made? What are the system invariants, the things that have
to stay true?

![In phase 2 the builder, tests and reviewer all refer to the same criteria,
decisions and invariants.](../../img/posts/presentations/aiesyd26/phase-2.webp)
*What are we judging the change against?*

And when the agent says it's done, it has to show how it checked the change
against what was asked for and those references.

### A reasonable suggestion

In that same app from before, a review agent suggested showing a manager more
of the notes history.

Sounds completely reasonable.

But say an employee moves teams. Their old manager would then be able to read
private notes added after the employee stopped reporting to them.

![A reviewer asks for a fuller audit trail. The reply explains how that would
expose later HR notes to a former
manager.](../../img/posts/presentations/aiesyd26/reasonable-suggestion.webp)
*This came up in the same pull request as the missing timesheet details.*

So that came back to us and we said no.

We kept the privacy rule, made it clearer in the documentation and added
tests.

![The team rejects the request and records the privacy rule in ADR 0015.
A test checks that former approvers only see the reasons tied to their own
decisions.](../../img/posts/presentations/aiesyd26/timesheets-private-history.webp)
*The next reviewer can check the decision and the test that goes with it.*

That gave the agents something concrete to judge the critique against.

Now we can let the agent take on more of the implementation decisions. It can
refine its technical approach, but it can't change the outcome just to fit
that approach.

We spend more time being clear about what we want, what's got to stay true,
and what decisions need to come back to us. Rules now carry across all
sessions. Agents working in the system don't get to invent their own success
criteria.

But evidence for the changes can be incomplete, stale or completely irrelevant
to the change we're assessing.

A PR description saying "no invariants affected" doesn't tell us how that's
been checked.

If we're going to use evidence to decide whether work can progress, we need to
be able to enforce it. Which brings us to the next phase.

### When is the work ready to hand back?

Now we get the repo to enforce those rules directly. Before the agent hands
the work back as finished, the required checks and reviews must all be
complete. Anything the reviewers found needs a proper fix or a clear
explanation of why it doesn't apply. That's part of the check.

![In phase 3 the repository checks the evidence before handing the change
back for human assessment.](../../img/posts/presentations/aiesyd26/phase-3.webp)
*The agent doing the work can’t waive the checks.*

Those checks only apply to the latest code in the PR. If the agent has a clean
review and then makes another change, those earlier reviews don't count. They
don't cover the new code.

We make that a condition of handing the work back. It can't pass that gate
unless everything is in order.

The agent can keep building and fixing things, but all the checks happen
independently of it. It can't skip them.

That lets us run much bigger pieces of work. It can build, get feedback and
make corrections across multiple PRs before surfacing the whole stack back to
us. Then we still decide whether the overall result is correct.

Now, this isn't perfect. Verification gets more complicated and more
expensive. Agents create extra process and paperwork, these little
bureaucracies of rules and governance.

### Success creates the next bottleneck

![Twenty pull requests in one stack, with 21,775 lines added and 26 review
rounds.](../../img/posts/presentations/aiesyd26/scale-and-comprehension.webp)
*One stack of pull requests. Each dot is a round of review.*

And then there's the volume.

Here's a single stack. Twenty PRs, nearly 22,000 lines added and a couple of
dozen review rounds on GitHub. The agent can progress much further than our
review tools can meaningfully explain.

I'll come back to that in a moment, but first let's consider what we've done
as we've evolved our base loop.

We've changed the nature of the system.

We haven't made the agent infallible. And so we've leant into the fact that it
will make mistakes and engineered around that.

And we've changed where the human sits as well.

### Trusting the setup around the agent

This is the key principle I want you to take away. We're designing trust in
the setup we've engineered around an agent that we know will make mistakes.

Our goal isn't just to create a software factory. What we're trying to
engineer is a trust factory.

Individual agents can be transient. That's fine. But the rules of the system
stay in place, which is what allows us to build trust that it's working.

### Design the system to stop

The other principle is designing the system to stop even though our goal is to
have it run as long as possible.

![A failed test goes back to the agent. A conflict in the requirements goes to a
person for a decision.](../../img/posts/presentations/aiesyd26/keep-going-or-stop.webp)
*Which of these problems can another trip around the loop solve?*

Broken tests and routine review findings are things we want the agent to work
through within agreed boundaries. That's the whole point of the correction
loops and positive friction.

But a contradiction in requirements or a proposed change to an invariant is a
different type of problem. It needs a different response. More retries and
reviews won't resolve who's got the authority to take the decision.

The agent needs to recognise when it's allowed to exercise its own judgement
and when it has to ask. It shouldn't just keep thrashing away.

An agent that asks for clarification when its authority to act runs out is
behaving exactly as we want it to.

That's the system working as designed.

> To make agents that keep going, we've got to engineer when they have to
> stop.

### Where do you start?

So let's consider how to apply this.

[Claude Ship](https://claude.com/resources/articles/introducing-claude-ship)
is starting to automate much of this review, correction and approval process.
But installing it doesn't put your organisation at Phase 3. You still need to
engineer the context, constraints, evidence and authority that make all of
that delegation feasible.

So how do we build this into an existing codebase? You have to do this
iteratively, in chunks.

Start with your codebase, your current review practices and the constraints of
your team.

Find a point where a human has to intervene.

Understand what it is they're checking and what delegating a small,
constrained piece of that work would look like.

![A small part of the human review is marked out as a candidate for
automation.](../../img/posts/presentations/aiesyd26/next-intervention.webp)
*Which bit of your last review could you turn into a check?*

Then add the smallest reliable feedback or verification mechanism that enables
that check.

Be explicit about what the agent can do and what still needs to come back to
you.

![The agent can now build, run tests and perform the new check. A person
still assesses the result.](../../img/posts/presentations/aiesyd26/smallest-mechanism.webp)
*In the timesheet example we can test what a former manager sees. Who gets
access is still our decision.*

Run it alongside your existing process. Look at how it's failing, look at the
false positives, and iterate. Then update the responsibilities of the human
and the agents together.

![The new check runs alongside the existing review so the team can compare
the results and spot false positives.](../../img/posts/presentations/aiesyd26/run-alongside.webp)
*Where did the check and the human reviewer disagree?*

That last part is key. If the process changes but nobody knows who's
responsible, you've created a whole different set of problems. You either
engineer the system to be trustworthy or you'll just second guess it.

Your risks, systems and team determine how you do this. The goal is to
progressively grow what you can safely delegate, so the system can run more
autonomously for extended periods of time.

![Four nested boxes show how tests, critique, shared criteria and evidence
checks extend what the agent can do before handing back to a
person.](../../img/posts/presentations/aiesyd26/grow-the-envelope.webp)
*Each phase moves the point where we need to step in.*

Now, for the non-routine work, we end up back with a human having to perform
some kind of review.

### How do I review the whole change?

At this PR stack level, our current tools start to break. Diffs and per-PR
discussions describe individual changes.

It's really difficult to see the cumulative behavioural change and how it
relates to the original objective.

At this level we need to see completely different things.

What's actually changed? What's consequential? Which claims have evidence, and
where do uncertainty and risk sit?

Those are the things that tell me where I need to exercise my judgement and
where I need to direct my attention, which is the scarce resource in the
system.

That's the problem I'm starting to explore with a project called
[Wayline](https://github.com/ajfisher/wayline). It's super early work, but
come and chat if you're running into this problem.

### Back to that contractor

I'll finish off back where I started. Think about that capable contractor
arriving tomorrow, and the next one after.

We want meaningful work completed without constant supervision and hand
holding. But we also want them to know what must stay consistent and when they
need to ask for help.

As we grow the amount of independently delegated work, the environment,
processes and human oversight all have to evolve too.

> The human is never removed from the system. Where we intervene is what
> changes.

### Get in touch

I've been AJ Fisher. Please come and chat afterwards about autonomous systems,
verification or AI in science. Thank you very much.

[Download the agent verification checklist
(PDF)](/assets/aiesyd26/verification-checklist.pdf) or have a look at the
[worked examples and resources](/aiesyd26/).
