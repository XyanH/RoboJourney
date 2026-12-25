# Video 2: Where Is the Robot's Hand?

- Audience: High school and pre-university students
- Learning outcome: Students should be able to calculate the end effector position of a 2-link robotic arm using trigonometry.
- Length: 4:46 (286.05 s), 1920 × 1080, 30 fps
- Narration: Kiro, fish.audio voice "Paula" (id c2623f0c075b4492ac367989aee1576f), model s3-pro-free
- Timings are from the rendered layout. Narration sets the length of each line.

## Scenes

### 1. Kiro's mission (0:00.0 to 0:22.1)

On screen:
- from m1: How does a robot know where its hand is?

Narration:
- 0:00.0 (m1): Hi, I'm Kiro. I'm a robot arm with two links. I know how long each link is, and how far each joint has turned.
- 0:08.2 (m2): There is one thing I can't see directly, and that is where my hand is. My angles alone do not tell me that.
- 0:15.4 (m3): In this video, I'll calculate my hand position with trigonometry. That is the second step in our story.

### 2. Coordinates, links and angles (0:22.1 to 1:02.5)

On screen:
- from a1: Coordinates X across, Y up, in cm. Base at (0, 0).
- from a2: Link lengths Link 1 = 8 cm Link 2 = 6 cm
- from a3: Angles θ₁: X axis to link 1 θ₂: link 1 to link 2 Anticlockwise is positive

Narration:
- 0:22.1 (a1): We measure positions on graph paper. The X axis runs across, the Y axis runs up, and both are in centimetres.
- 0:30.10 (a2): The base sits at the origin, the point zero, zero. Link 1 is 8 centimetres long, and link 2 is 6 centimetres long.
- 0:40.1 (a3): Theta one is the angle from the X axis up to link 1. Theta two is the angle from link 1 to link 2.
- 0:48.1 (a4): Positive angles turn anticlockwise, the way a clock hand runs backwards.
- 0:53.4 (a5): Each joint angle is measured from the part before it. That is why theta two is measured from link 1, not from the X axis.

### 3. One link: sine and cosine (1:02.5 to 1:43.3)

On screen:
- from s3: equation: x = L\cos\theta
- from s4: equation: y = L\sin\theta
- from s5: equation: x = 8\cos 30^\circ = 6.93\ \text{cm}
- from s5: equation: y = 8\sin 30^\circ = 4.00\ \text{cm}

Narration:
- 1:02.5 (s1): Start with one link on its own. It has length L, and it sits at an angle theta from the X axis.
- 1:09.7 (s2): Draw a line from the base to the tip. With the X axis, it forms a right-angled triangle.
- 1:16.1 (s3): The horizontal side is x. Its length is L times cos theta, using the adjacent side of the triangle.
- 1:23.8 (s4): The vertical side is y. Its length is L times sin theta, using the opposite side.
- 1:29.10 (s5): With L equal to 8, and theta equal to 30 degrees, x is 8 times cos 30, which is 6.93 centimetres. And y is 8 times sin 30, which is 4 centimetres.

### 4. Two links: the forward kinematics equations (1:43.3 to 2:37.4)

On screen:
- from t2: Link 2 direction θ₁ + θ₂ from the X axis
- from t3: equation: x = L_1\cos\theta_1 + L_2\cos(\theta_1 + \theta_2)
- from t4: equation: y = L_1\sin\theta_1 + L_2\sin(\theta_1 + \theta_2)
- from t5: Forward kinematics Joint angles in, hand position out.

Narration:
- 1:43.3 (t1): Now add link 2. It starts at the elbow, so its angle is measured from link 1.
- 1:49.1 (t2): Link 2 points at theta one plus theta two from the X axis. Its tip is the hand.
- 1:55.5 (t2b): So the hand is reached in two steps: first to the end of link 1, then along link 2 from there.
- 2:02.1 (t3): The horizontal position of the hand is x. Link 1 gives L one times cos theta one. Link 2 gives L two times cos of theta one plus theta two.
- 2:13.4 (t3b): Check the equation with theta two at zero. Link 2 then lines up with link 1, and the two terms add to give L one plus L two, times cos theta one.
- 2:25.0 (t4): The vertical position is y. It is found the same way, using sine.
- 2:30.1 (t5): These two equations are called forward kinematics. Give them the joint angles, and they return the hand position.

### 5. Standard worked example (2:37.4 to 3:37.10)

On screen:
- from w1: Standard worked example L₁ = 8 cm · L₂ = 6 cm θ₁ = 30° · θ₂ = 60°
- from w3: equation: x = 8\cos 30^\circ + 6\cos 90^\circ = 6.93
- from w4: equation: y = 8\sin 30^\circ + 6\sin 90^\circ = 10.00
- from w5: Hand at (6.93, 10.00) cm Orientation 90°

Narration:
- 2:37.4 (w1): Now the standard worked example. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 30 degrees, and theta two is 60 degrees.
- 2:48.5 (w2): First, theta one plus theta two is 30 plus 60, which is 90 degrees. So link 2 points straight up.
- 2:56.7 (w3): For x, take 8 times cos 30 degrees, plus 6 times cos 90 degrees. Cos 30 is about 0.866, and cos 90 is 0. So x is 6.93 centimetres.
- 3:12.8 (w4): For y, take 8 times sin 30 degrees, plus 6 times sin 90 degrees. Sin 30 is 0.5, and sin 90 is 1. So y is 4, plus 6, which is 10 centimetres.
- 3:27.9 (w5): So Kiro's hand is at 6.93 centimetres across and 10.00 centimetres up. The hand points at 90 degrees.

### 6. Kiro's Challenge #2 (3:37.10 to 4:46.1)

On screen:
- from q: Kiro's Challenge #2 Where is the end effector? A. (14, 0) cm B. (8, 6) cm C. (6, 8) cm D. (0, 14) cm
- from pause: Pause now if you need more time.
- from exp: Answer: B Hand at (8, 6) cm. Link 1 along X, link 2 up Y.
- from sum1: Summary Joint angles in, hand position out. Sine and cosine for each link. Angles are anticlockwise.

Narration:
- 3:37.10 (q): Kiro's challenge. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 0 degrees, and theta two is 90 degrees. Where is the end effector? A: 14 across, 0 up. B: 8 across, 6 up. C: 6 across, 8 up. D: 0 across, 14 up.
- 4:01.4 (pause): Pause now if you need more time.
- 4:06.7 (obs): Let's see. With theta one at 0 degrees, link 1 lies flat along the X axis. Now theta two turns link 2 to 90 degrees, so it points straight up.
- 4:18.3 (exp): The answer is B: 8 across and 6 up. Link 1 runs 8 centimetres along the X axis, and link 2 runs 6 centimetres up the Y axis.
- 4:29.4 (sum1): Let us sum up. Forward kinematics turns joint angles into a hand position, using sine and cosine for each link.
- 4:37.6 (sum2): In the next video, Kiro writes the same calculation as matrices. That is how engineers handle robots with many joints.

## Mini challenge (Predict, Observe, Explain)

Scene "Kiro's Challenge #2" runs 3:37.10 to 4:46.1. The 5-second countdown appears while the hold item plays.

- 3:37.10: Kiro's challenge. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 0 degrees, and theta two is 90 degrees. Where is the end effector? A: 14 across, 0 up. B: 8 across, 6 up. C: 6 across, 8 up. D: 0 across, 14 up.
- 4:01.4: Pause now if you need more time.
- 4:06.7: Let's see. With theta one at 0 degrees, link 1 lies flat along the X axis. Now theta two turns link 2 to 90 degrees, so it points straight up.
- 4:18.3: The answer is B: 8 across and 6 up. Link 1 runs 8 centimetres along the X axis, and link 2 runs 6 centimetres up the Y axis.
- 4:29.4: Let us sum up. Forward kinematics turns joint angles into a hand position, using sine and cosine for each link.
- 4:37.6: In the next video, Kiro writes the same calculation as matrices. That is how engineers handle robots with many joints.

## Key terms

- **Coordinate system**: The X axis across and the Y axis up, in centimetres, with the base at (0, 0).
- **Link length**: How long a link is. Link 1 is 8 cm and link 2 is 6 cm.
- **Joint angle θ₁, θ₂**: θ₁ is measured from the X axis to link 1. θ₂ is measured from link 1 to link 2.
- **Sine and cosine**: For a link of length L at angle θ: x = L cos θ and y = L sin θ.
- **Forward kinematics**: Equations that turn joint angles into a hand position.

## References

- CSC4702/CCS4702 group project brief, section C (Video 2 audience and deliverables).
- RoboJourney blueprint, section 5 (Video 2 outline, equations, standard worked example, Challenge #2).
