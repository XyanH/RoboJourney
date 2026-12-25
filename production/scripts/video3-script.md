# Video 3: The Mathematics Behind Robot Motion

- Audience: Undergraduate and professional audiences
- Learning outcome: Students should be able to formulate forward kinematics using homogeneous transformation matrices and determine the end effector position and orientation.
- Length: 4:39 (279.58 s), 1920 × 1080, 30 fps
- Narration: Kiro, fish.audio voice "Paula" (id c2623f0c075b4492ac367989aee1576f), model s3-pro-free
- Timings are from the rendered layout. Narration sets the length of each line.

## Scenes

### 1. Introduction (0:00.0 to 0:14.4)

On screen:
- from i1: Forward kinematics, in matrix form Position and orientation in one 3 × 3 object.

Narration:
- 0:00.0 (i1): This video gives forward kinematics a systematic form, using homogeneous transformation matrices.
- 0:06.7 (i2): A single matrix can hold a position and an orientation together. That makes it straightforward to chain many joints.

### 2. Reference frames (0:14.4 to 0:50.8)

On screen:
- from f2: Frame 0 Base. Fixed to the ground.
- from f3: Frame 1 and frame 2 Frame 1: elbow, angle θ₁. Frame 2: end effector, angle θ₁ + θ₂.
- from f1: Reference frames Each link carries its own frame.

Narration:
- 0:14.4 (f1): A reference frame is a coordinate system attached to a body. Each link of the robot carries its own frame.
- 0:21.4 (f2): Frame zero is the base frame. It is fixed to the ground and never moves.
- 0:26.3 (f3): Frame one sits at the elbow and turns with link 1. Frame two sits at the end effector, and its angle is theta one plus theta two.
- 0:35.9 (f5): On the picture, the red arrow is the X axis of each frame, and the teal arrow is its Y axis.
- 0:43.2 (f4): Describing motion as transforms between these frames keeps the bookkeeping clear as the number of links grows.

### 3. Homogeneous transformation matrices (0:50.8 to 1:26.9)

On screen:
- from h1: equation: T = \begin{bmatrix} R & p \\ 0 & 1 \end{bmatrix}
- from h2: equation: R = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}
- from h3: equation: p = \begin{bmatrix} x \\ y \end{bmatrix}

Narration:
- 0:50.8 (h1): A homogeneous transformation matrix combines a rotation and a translation in one 3 by 3 array.
- 0:57.8 (h2): The top left two by two block is the rotation. It turns the frame through the angle theta.
- 1:03.6 (h3): The right-hand column is the translation. It shifts the frame along X and Y.
- 1:09.1 (h4): The bottom row, zero, zero, one, is fixed. It makes the matrix square, so transforms can be multiplied in sequence.
- 1:17.5 (h5): Matrix multiplication does not commute, so the order of the links matters. Multiplying them in the wrong order gives a different hand position.

### 4. Matrix composition and forward kinematics (1:26.9 to 2:30.1)

On screen:
- from c1: equation: {}^{0}T_{1} = \mathrm{Rot}(\theta_1)\,\mathrm{Trans}(L_1, 0)
- from c3: equation: {}^{1}T_{2} = \mathrm{Rot}(\theta_2)\,\mathrm{Trans}(L_2, 0)
- from c4: equation: {}^{0}T_{2} = {}^{0}T_{1} \times {}^{1}T_{2}
- from c5: equation: {}^{0}T_{2} = \begin{bmatrix} \cos(\theta_1+\theta_2) & -\sin(\theta_1+\theta_2) & L_1\cos\theta_1 + L_2\cos(\theta_1+\theta_2) \\ \sin(\theta_1+\theta_2) & \cos(\theta_1+\theta_2) & L_1\sin\theta_1 + L_2\sin(\theta_1+\theta_2) \\ 0 & 0 & 1 \end{bmatrix}

Narration:
- 1:26.9 (c1): To describe the arm, we write one transform for each link. The first transform takes the base frame to frame one at the elbow.
- 1:35.8 (c2): It is a rotation by theta one, followed by a translation of L one along the first link.
- 1:41.9 (c2b): Rot turns the frame. Trans moves it along its own X axis. Both are 3 by 3 matrices, so they can be multiplied.
- 1:50.4 (c3): The second transform takes frame one to frame two. It is a rotation by theta two, followed by a translation of L two.
- 1:58.10 (c3b): Rotations add. Frame two sits at theta one plus theta two, because the second transform is applied in frame one, which has already turned.
- 2:08.6 (c4): Multiplying the two transforms gives the transform from the base to the end effector.
- 2:14.0 (c4b): Each extra joint adds one more factor to the product. A robot with six joints has six factors in its chain.
- 2:21.7 (c5): Its translation column is the hand position, and its top left block is the rotation, through theta one plus theta two.

### 5. Standard worked example (2:30.1 to 3:34.0)

On screen:
- from w1: Standard worked example L₁ = 8 cm, L₂ = 6 cm, θ₁ = 30°, θ₂ = 60°
- from w2: equation: {}^{0}T_{1} = \begin{bmatrix} 0.866 & -0.5 & 6.928 \\ 0.5 & 0.866 & 4 \\ 0 & 0 & 1 \end{bmatrix}
- from w3: equation: {}^{1}T_{2} = \begin{bmatrix} 0.5 & -0.866 & 3 \\ 0.866 & 0.5 & 5.196 \\ 0 & 0 & 1 \end{bmatrix}
- from w4: equation: {}^{0}T_{2} = \begin{bmatrix} 0 & -1 & 6.928 \\ 1 & 0 & 10 \\ 0 & 0 & 1 \end{bmatrix}
- from w5: Position (6.93, 10.00) cm · Orientation 90°

Narration:
- 2:30.1 (w1): Now the standard worked example. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 30 degrees, and theta two is 60 degrees.
- 2:41.3 (w2): The first transform has cosine 30 of about 0.866 and sine 30 of 0.5. Its translation is 6.928 along X and 4 along Y.
- 2:54.4 (w3): The second transform uses theta two of 60 degrees. Its translation, in frame one, is 3 along X and 5.196 along Y.
- 3:04.10 (w4): Multiplying the two gives the final matrix. Its top row is 0, minus 1, 6.928. The middle row is 1, 0, 10. The bottom row is 0, 0, 1.
- 3:18.7 (w5): The translation gives a position of 6.93 centimetres across and 10.00 centimetres up. This matches the trigonometric result from Video 2. The rotation block gives an orientation of 90 degrees.

### 6. Kiro's Challenge #3 (3:34.0 to 4:39.6)

On screen:
- from q1: Kiro's Challenge #3 Given the transformation matrix:
- from q1: equation: {}^{0}T_{2} = \begin{bmatrix} 0 & -1 & 8 \\ 1 & 0 & 6 \\ 0 & 0 & 1 \end{bmatrix}
- from q2: A. Position (8, 6), orientation 0° B. Position (6, 8), orientation 90° C. Position (8, 6), orientation 90°
- from pause: Pause now if you need more time.
- from exp: Answer: C Position (8, 6) cm, orientation 90°.
- from app: Application Controllers evaluate these products many times per second.
- from sum: Summary One matrix holds position and orientation. Matrix products chain the links. The method extends to 3D.

Narration:
- 3:34.0 (q1): Kiro's challenge. Given the transformation matrix shown, what are the end effector position and orientation?
- 3:41.4 (q2): A: position 8, 6, orientation 0 degrees. B: position 6, 8, orientation 90 degrees. C: position 8, 6, orientation 90 degrees.
- 3:54.2 (pause): Pause now if you need more time.
- 3:59.5 (obs): Let us check. Theta one is 0 and theta two is 90 degrees. Link 1 lies along X, and link 2 points up, so the hand is at 8, 6.
- 4:10.4 (exp): The answer is C. The last column holds the translation, 8 and 6. The upper left two by two block is a rotation of 90 degrees.
- 4:20.6 (app): In practice, a robot controller evaluates these products many times per second, to find the hand and plan its motion.
- 4:28.3 (sum): To summarise: one matrix gives both position and orientation. Multiplying matrices chains the links together. The same method extends to three dimensions.

## Mini challenge (Predict, Observe, Explain)

Scene "Kiro's Challenge #3" runs 3:34.0 to 4:39.6. The 5-second countdown appears while the hold item plays.

- 3:34.0: Kiro's challenge. Given the transformation matrix shown, what are the end effector position and orientation?
- 3:41.4: A: position 8, 6, orientation 0 degrees. B: position 6, 8, orientation 90 degrees. C: position 8, 6, orientation 90 degrees.
- 3:54.2: Pause now if you need more time.
- 3:59.5: Let us check. Theta one is 0 and theta two is 90 degrees. Link 1 lies along X, and link 2 points up, so the hand is at 8, 6.
- 4:10.4: The answer is C. The last column holds the translation, 8 and 6. The upper left two by two block is a rotation of 90 degrees.
- 4:20.6: In practice, a robot controller evaluates these products many times per second, to find the hand and plan its motion.
- 4:28.3: To summarise: one matrix gives both position and orientation. Multiplying matrices chains the links together. The same method extends to three dimensions.

## Key terms

- **Reference frame**: A coordinate system attached to a body, such as the base, the elbow or the end effector.
- **Rotation matrix R**: The 2 × 2 block that turns a frame by an angle.
- **Translation p**: The column that shifts a frame along X and Y.
- **Homogeneous transformation**: A 3 × 3 matrix that holds rotation and translation together.
- **Matrix composition**: Multiplying transforms along the chain: ⁰T₂ = ⁰T₁ × ¹T₂.
- **Orientation**: The direction the end effector faces, read from the rotation block.

## References

- CSC4702/CCS4702 group project brief, section C (Video 3 audience and deliverables).
- RoboJourney blueprint, section 6 (Video 3 outline, matrix composition, worked example, Challenge #3).
- Spong, M. W., Hutchinson, S. and Vidyasagar, M. (2006) Robot Modeling and Control. Wiley. Background on homogeneous transforms and forward kinematics. Check the chapter and edition before the script is published.
