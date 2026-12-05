# Agent verification checklist

Pick a small part of a pull request you would usually check yourself. Try it
with a repo and review process you already have.

## Checklist

### Find one thing you check by hand

Think of a recent pull request where you had to step in to correct the agent
output. Pick one question or instruction you keep coming back to and a
small element an agent could check.

### Write down what should happen

Say what should change, what needs to keep working and which decisions still
apply. Put it where an agent and reviewers can both find it.

### Create one check you can repeat

Try one test or a short browser check that gives the agent something it can fix.
Give a separate reviewer the same notes and ask them to look for what the check
might miss.

### Say when to stop and ask

Let it fix a failed check and try again. Decide how many tries it gets. Have it
stop and ask if it runs out of tries, instructions conflict or a rule needs to
change. Your team decides what will ship.

### Try it alongside your usual review

Keep doing the check yourself at first. Compare what the new check catches,
misses or flags by mistake. Once it works reliably, agree who does what before
handing that check over to automation.

### Ask for handovers you can check

Have the repo require checks and perform review on the latest commit. Ask for
links, what was fixed and what needs your attention. For a PR stack, ask what
changes for users across all the PRs to understand behavioural change.

## Example: email reminders notifications

**What should happen** Reminders should stop when someone turns them off.
Password reset emails will still need to go out.

**How to check** Turn reminders off on a test account. Check that a reminder is
skipped and a password reset email still arrives.

**When to ask** If someone asks an agent to stop all emails, check with the
team before changing how password resets work.

## Wayline

[Wayline](https://github.com/ajfisher/wayline) shows what changed in a PR and
which checks and reviews apply to its latest commit.
