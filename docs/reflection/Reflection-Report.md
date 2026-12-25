# RoboJourney reflection report

CSC4702/CCS4702 SEM1 2026/2027, Group 2. Members: [Member 1] (Video 1), [Member 2] (Video 2), [Member 3] (Video 3), [Member 4] (website and simulator).

## Topic and why we chose it

We chose forward kinematics of a two-link planar robot arm: given the joint angles, where is the hand? The idea is concrete enough to draw and calculate, and it leads from school trigonometry to the matrix methods used in undergraduate robotics.

Our robot is Kiro, a two-link arm with links of 8 cm and 6 cm. The three videos follow Kiro through Discover (how the arm moves), Calculate (where the hand is) and Understand (the matrix mathematics).

## Outreach intent

We want each viewer to finish a video able to explain how a robot arm finds its hand, and to check that claim with the simulator. Each video should stand alone.

## How we adapted the communication

**Video 1, junior school (ages 13 to 15).** This video uses no equations. Kiro compares its parts with a human arm: shoulder is joint 1, upper arm is link 1, elbow is joint 2, forearm is link 2, and the hand is the end effector. The main lesson is that a joint moves every part beyond it. Challenge #1 asks which joint moves only the forearm. The answer is the elbow. The opening shows factory, surgical and Mars rover arms, drawn in code, and Kiro speaks in a playful, direct tone.

**Video 2, high school.** This video introduces coordinate axes, anticlockwise angles, and sine and cosine. It starts with one link: 8 cm at 30° gives x = 6.93 cm and y = 4.00 cm. Then it adds link 2 and states the two-link equations, explaining why θ₂ is measured from link 1. The video ends on the standard example, (6.93, 10.00) cm.

**Video 3, undergraduate and professional.** The tone is more formal. Each link carries a reference frame, and the frames are multiplied in order: ⁰T₂ = ⁰T₁ × ¹T₂. Matrix multiplication does not commute, so link order matters. The final matrix returns (6.93, 10.00) and a 90° rotation.

## How the three videos connect

We kept one robot, one colour scheme (blue link 1, orange link 2, green end effector) and one worked example. The numbers from Video 2 return in Video 3 as the output of a matrix product, so viewers see the same answer with more mathematics behind it.

## Predict, Observe, Explain

Each mini challenge follows the Predict, Observe, Explain method from the brief. The video pauses for a prediction, the arm moves to show the result, and Kiro explains why. The website uses the same sequence, and each wrong option has its own explanation.

## The website

The site uses plain HTML, CSS and JavaScript, with no build step and no CDN. The simulator has sliders for both joints, and its readout grows with each level: hand position, then trigonometric equations, then the 3 × 3 matrix. There are nine challenges, three per level, and Kiro speaks through scripted lines. [TODO: add the result of the offline test.]

## How we made the videos

Each scene is an animated web page that draws Kiro with the same robot code as the simulator. A headless browser captures frames at 1920 × 1080 and 30 frames per second. FFmpeg joins them with the narration into an MP4 and burns in English subtitles. The narration is a synthetic fish.audio voice. Each line's audio is regenerated only when its text changes, to stay within the free tier.

We traded a synthetic voice and drawn scenes for live footage. This let the videos and the website share one robot model and one set of numbers.

## What worked

The shared robot model kept drawings and numbers consistent, and the same worked example at every level made the progression easy to follow.

## Limitations

The narration is synthetic, the scenes are drawn, and the real-world arms are illustrations. Video 1 runs 4:22, a little under the 4:30 blueprint outline. We have not yet tested the videos or the site with students in the target age groups. [TODO: add if done.]

## What we would improve

We would test each video with students at its level and revise lines where they get stuck. We would add photographs of real arms, with credits, and show key terms on screen during Video 3.

## Acknowledgments

Thanks to [TODO: teaching team] and [TODO: testers, if any]. Narration was generated with fish.audio.

## References

Members to verify each reference, edition and page number before submission.

1. Craig, J. J. *Introduction to Robotics: Mechanics and Control*. Pearson. Forward kinematics and homogeneous transforms. [TODO: verify edition]
2. Lynch, K. M. and Park, F. C. *Modern Robotics: Mechanics, Planning, and Control*. Cambridge University Press, 2017. Rigid-body transforms and frame composition. [TODO: verify]
3. KaTeX 0.16.11, the maths typesetting library bundled in `assets/vendor/katex/`. MIT licence.
4. Playwright 1.49.1, the headless browser used to capture frames and test the site. Version as set in the project Dockerfile.
5. FFmpeg, used to join frames and audio into MP4 files. [TODO: verify version]
6. fish.audio text-to-speech, used for narration. [TODO: verify free-tier terms of use]
