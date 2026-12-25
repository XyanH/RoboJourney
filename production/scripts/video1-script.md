# Video 1: How Does a Robot Arm Move?

- Audience: Junior school (ages 13-15)
- Learning outcome: Students should be able to identify basic robotic arm components and explain how joint movement affects the end effector position.
- Length: 4:22 (262.17 s), 1920 × 1080, 30 fps
- Narration: Kiro, fish.audio voice "Paula" (id c2623f0c075b4492ac367989aee1576f), model s3-pro-free
- Timings are from the rendered layout. Narration sets the length of each line.

## Scenes

### 1. Meet Kiro (0:00.0 to 0:28.5)

On screen:
- from i1: Meet Kiro
- from i4: Three chapters 1. Discover: how the arm moves 2. Calculate: where the hand is 3. Understand: the maths

Narration:
- 0:00.0 (i1): Hi! I'm Kiro, and I'm a robot arm. Today I want to show you how a robot arm moves its hand.
- 0:06.2 (i2): Look at me. I have a base, two bendy parts, and a hand at the end. Let's find out how they work together.
- 0:12.10 (i4): This video is the first of three chapters. We begin with how the parts move, then we calculate where the hand is, and then we learn the maths behind it.
- 0:22.2 (i3): Robot arms are not only for science labs. You may have seen one already. Let me show you where.

### 2. Robot arms in the real world (0:28.5 to 1:10.0)

On screen:
- from r1: Factory
- from r2: Surgery
- from r3: Mars rover

Narration:
- 0:28.5 (r1): Factories use robot arms to weld, paint and pick up parts, all day long.
- 0:34.1 (r1b): Factory arms can work for hours without a break, and they repeat the same movement very precisely.
- 0:40.7 (r2): In hospitals, surgeons use robot arms with very small tools, for careful operations.
- 0:47.1 (r2b): The arm makes small, steady movements, and the surgeon controls them from a console.
- 0:52.6 (r3): On Mars, a rover uses its arm to hold a camera and to pick up rock samples.
- 0:58.4 (r3b): Small arms that sit on a desk are used in classrooms, so students can try robot motion for themselves.
- 1:05.2 (r4): Every one of these arms has the same basic parts. Let us look at them.

### 3. Base, links, joints and end effector (1:10.0 to 2:07.1)

On screen:
- from p4: Your arm and Kiro's arm Shoulder = joint 1 Upper arm = link 1 Elbow = joint 2 Forearm = link 2 Hand = end effector

Narration:
- 1:10.0 (p1): Every arm has a base. It is fixed to a table or the floor, so it stays in one place.
- 1:16.2 (p2): Links are the rigid parts between joints. Kiro has two links, and they never bend.
- 1:22.1 (p3): A joint is where two parts meet and can turn. Kiro has two joints. Its hand is at the end.
- 1:29.1 (p3b): A joint's angle tells you how far that joint has turned from its starting position.
- 1:34.0 (p3c): The joints are the only places where Kiro can turn, so they decide how the arm moves.
- 1:39.6 (p4): Here is a human arm for comparison. Your shoulder is joint one, and your upper arm is link one. Your elbow is joint two, your forearm is link two, and your hand is the end effector.
- 1:53.1 (p4b): Real robot arms have motors at their joints. Those motors do the job your muscles do in your shoulder and elbow.
- 2:00.6 (p5): Together, the base, the links, the joints and the end effector make up the whole arm.

### 4. Joints move the hand (2:07.1 to 2:56.5)

On screen:
- from mv1: Shoulder turns Joint 1 moves the whole arm.
- from mv3: Elbow turns Joint 2 moves only the forearm.
- from mv4: The hand Its path is the dashed line.

Narration:
- 2:07.1 (mv1): Watch what happens when Kiro turns its first joint, the shoulder.
- 2:11.4 (mv2): The whole arm swings around. Every part after the shoulder moves too, so the hand travels a long way.
- 2:18.5 (mv2b): Picture the hand as a pen. The dashed line shows the path it has drawn so far.
- 2:24.1 (mv3): Now Kiro turns only its elbow. Only the forearm swings, and the hand moves in a new direction.
- 2:30.9 (mv3b): The hand now moves in a smaller arc, because only the forearm is swinging.
- 2:35.10 (mv4): A joint moves everything beyond it. That is why the joint angles decide where the hand ends up.
- 2:42.1 (mv5): Try it on your own arm. Turn your shoulder and your whole arm moves. Bend your elbow, and only your forearm moves.
- 2:49.9 (mv6): Use the same idea whenever a robot needs to reach something. Choose the joint, and the hand follows.

### 5. Kiro's Challenge #1 (2:56.5 to 3:53.6)

On screen:
- from ch1: Kiro's Challenge #1 Which joint should Kiro rotate to move only its forearm? A. Shoulder joint B. Elbow joint C. Both joints
- from pause: Pause now if you need more time.
- from exp: Answer: B, the elbow joint Only the forearm swings.

Narration:
- 2:56.5 (ch1): Kiro's challenge. Which joint should Kiro rotate if it wants to move only its forearm, while keeping its upper arm still?
- 3:04.6 (ch2): A: the shoulder joint. B: the elbow joint. C: both joints.
- 3:10.5 (ch3): Make your prediction now. Say your answer out loud before you see the answer.
- 3:15.1 (pause): Pause now if you need more time.
- 3:20.4 (obs_s): Let's test the shoulder first. Turning it swings the whole arm, so the upper arm moves too. That is not what Kiro wants.
- 3:28.8 (obs): Let's see. Kiro turns only the elbow. The upper arm stays still, and only the forearm moves.
- 3:36.2 (exp): The answer is B, the elbow joint. Turning the elbow changes the forearm's direction. The upper arm stays still, because it is joined to the shoulder.
- 3:45.9 (exp2): The rule is simple: to move a part, turn the joint at its start, because that joint moves everything after it.

### 6. Summary and next chapter (3:53.6 to 4:22.2)

On screen:
- from sm1: Learning summary Base, links, joints, end effector A joint moves everything after it Joint angles set the hand position
- from sm4: Next: Video 2, Calculate

Narration:
- 3:53.6 (sm1): Let's remember. A robot arm has a base, links, joints, and an end effector.
- 3:59.9 (sm2): Turning a joint moves every part after it. The joint angles decide where the hand goes.
- 4:06.2 (sm3): This idea is called forward kinematics. It means finding the hand position from the joint angles.
- 4:12.9 (sm4): But how does Kiro know exactly where its hand is? In the next video, Kiro learns to calculate it, using angles and trigonometry.

## Mini challenge (Predict, Observe, Explain)

Scene "Kiro's Challenge #1" runs 2:56.5 to 3:53.6. The 5-second countdown appears while the hold item plays.

- 2:56.5: Kiro's challenge. Which joint should Kiro rotate if it wants to move only its forearm, while keeping its upper arm still?
- 3:04.6: A: the shoulder joint. B: the elbow joint. C: both joints.
- 3:10.5: Make your prediction now. Say your answer out loud before you see the answer.
- 3:15.1: Pause now if you need more time.
- 3:20.4: Let's test the shoulder first. Turning it swings the whole arm, so the upper arm moves too. That is not what Kiro wants.
- 3:28.8: Let's see. Kiro turns only the elbow. The upper arm stays still, and only the forearm moves.
- 3:36.2: The answer is B, the elbow joint. Turning the elbow changes the forearm's direction. The upper arm stays still, because it is joined to the shoulder.
- 3:45.9: The rule is simple: to move a part, turn the joint at its start, because that joint moves everything after it.

## Key terms

- **Base**: The fixed bottom of the arm.
- **Link**: A rigid part between two joints. Kiro has two.
- **Joint**: Where two parts meet and turn. Its angle tells you how far it has turned.
- **End effector**: The tool or hand at the end of the arm.
- **Forward kinematics**: Working out where the hand is from the joint angles.

## References

- CSC4702/CCS4702 group project brief, section C (Video 1 audience and deliverables).
- RoboJourney blueprint, section 4 (Video 1 outline, teaching approach and Challenge #1).
- Factory, surgical and Mars rover arms are drawn in code as illustrations, not photographs.
