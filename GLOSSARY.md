# Workout Logger

A personal tool for recording full-body strength training live, as it happens, and following progress through 12-week Cycles.

## Language

### Training structure

**Movement Pattern**:
One of six fixed categories of human movement: Push, Pull, Hinge, Squat, Lunge, Carry. Every Session covers each pattern at most once.
_Avoid_: Category, muscle group, body part

**Exercise**:
A specific movement performed to train one Movement Pattern (e.g. Bench Press for Push).
_Avoid_: Movement, lift

**Retired Exercise**:
An Exercise you no longer use. It is kept in history but can't be added to new Session Templates. It can be un-retired to use it again. Exercises are retired, never deleted.

**Unilateral Exercise**:
An Exercise performed one side at a time. Reps (or time, for a Carry) are entered per side, and both sides count toward every measure.

**Bodyweight Exercise**:
An Exercise performed without external load. Measured by Volume only, never Tonnage.

**Session**:
One visit to the gym, in which one Exercise is performed for each of the six Movement Patterns. Logged live while it happens.
_Avoid_: Workout, training, routine

**Active Session**:
The single Session currently in progress. It can be discarded. Once finished, a Session can be edited but never discarded.
_Avoid_: Current workout, open session

**Session Type**:
The format a Session follows, chosen when the Session starts: Normal, EMOM, or AMRAP.
_Avoid_: Style, protocol

**Normal**:
A Session where each Slot is worked through its Sets before moving to the next, each Slot using its own Rep Scheme.

**Rep Scheme**:
How the reps within a Set are performed in a Normal Session: Straight, Ladder, or Reverse Ladder. Chosen per Slot. Only the Set's total reps are recorded.

**Straight**:
All of a Set's reps done in one continuous run (e.g. 10 left, then 10 right).

**Ladder**:
A way of performing the reps within a Set in rising steps, alternating sides on single-arm Exercises: 1 left, 1 right, 2 left, 2 right, and so on, until the Set's reps are done.

**Reverse Ladder**:
Like a Ladder, but the steps fall: 4 left, 4 right, 3 left, 3 right, and so on down to 1.

**EMOM**:
Every minute on the minute, rotating through the Session's Exercises one per minute. Each minute is one Set.

**AMRAP**:
As many Rounds as possible within a time cap.

**Round**:
One pass through every Exercise of an AMRAP Session, in order, with fixed reps (or time) and load.
_Avoid_: Circuit, lap

**Slot**:
The part of a Session for one Movement Pattern: its Exercise and all of that Exercise's Sets. A Session has up to six Slots, and any of them can be marked Skipped.
_Avoid_: Section, block, station

**Set**:
One continuous effort on an Exercise, recorded as reps × load, or as time × load for a Carry.
_Avoid_: Bout

**Session Template**:
A named lineup of six Exercises, one per Movement Pattern (e.g. "Session A"). A Cycle rotates between a few of them.
_Avoid_: Routine, plan, workout

**Cycle**:
A 12-week period made of three Waves, during which each Session Template stays the same.
_Avoid_: Program, mesocycle

**Wave**:
Four consecutive Training Weeks: Baseline, two Progression Weeks, then a Deload.
_Avoid_: Block, microcycle

### Progression

**Training Week**:
A calendar week (Monday to Sunday). Every Session in it shares the same Week Type.

**Week Type**:
The role a Training Week plays in its Wave: Baseline, Progression, or Deload.
_Avoid_: Phase, block

**Baseline**:
Week 1 of a Wave. Sets the reference effort that the following weeks build on. In the second and third Waves of a Cycle, it starts from the previous Wave's week 2.

**Progression Week**:
Weeks 2 and 3 of a Wave. Each adds either one Set or 2.5 kg compared with the previous week. Bodyweight Exercises add one Set only. Applies to Normal Sessions. EMOM and AMRAP Sessions carry the Week Type as a label only.

**Deload**:
Week 4 of a Wave. Volume is half of week 3's.

### Measures

**Volume**:
The amount of work done, ignoring load: sets × reps.
_Avoid_: Workload

**Tonnage**:
Total weight moved: sets × reps × load, in kg. Never includes Carry or Bodyweight Exercises.
_Avoid_: Volume load, total weight

**Carry Volume**:
The Carry's equivalent of Volume: sets × time, in seconds. Never added to rep-based Volume.

**Carry Load-Time**:
The Carry's equivalent of Tonnage: sets × time × load, in kg·s, where load is the total weight carried across both hands. Never added to Tonnage.
