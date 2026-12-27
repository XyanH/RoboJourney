# RoboJourney: Exploring Forward Kinematics

## Group Reflection Report

**Course:** CSC4702/CCS4702 Robotics
**Academic Session:** Semester 1, 2026/2027
**Group:** 2
**Lecturer:** Ts. Dr. Nazleen Syahira Binti Mohd Suhaimi

**Group Members:**

- Hong Xyan
- Yap Zi Yan
- Chung Hao Jun
- Harrendrapathy A/L Pupathy

## 1.0 Topic Selection and Outreach Intent

Our group selected forward kinematics of a two-link planar robot arm because it is a fundamental concept in robotics that can be explained at different levels of difficulty. The main question behind our project is: How does a robot know where its hand is?

We introduced Kiro, a robot arm with two links measuring 8 cm and 6 cm. Through three interconnected educational videos and an interactive website, we aim to make robotics more accessible to learners with different educational backgrounds.

Our outreach objective is to help learners understand robotics through visual explanations, mathematical examples and hands-on exploration rather than memorising equations alone.

## 2.0 Communication Adaptation

### Chapter 1: Discover — Junior School

The first video introduces robotics without complex mathematics. Kiro compares its components to a human arm, including the shoulder, elbow, upper arm, forearm and hand. Simple animations and real-world illustrations help younger learners understand how robot joints affect movement.

### Chapter 2: Calculate — High School

The second video introduces coordinate systems, joint angles, sine and cosine. Learners begin with a single link before progressing to a two-link robot arm. A worked example demonstrates how the end-effector position can be calculated as (6.93, 10.00) cm.

### Chapter 3: Understand — Undergraduate and Professional

The third video introduces reference frames and homogeneous transformation matrices. It explains how matrix multiplication determines the position and orientation of the end effector. The same worked example is used to connect trigonometric calculations with matrix-based forward kinematics.

## 3.0 Learning Continuity and Engagement

All three videos use the same robot character, colour scheme, link lengths and standard example. This creates continuity while gradually increasing the mathematical difficulty.

We also applied the Predict, Observe and Explain approach. Learners first make a prediction, observe the robot's movement and then receive an explanation. English subtitles support accessibility and help learners follow the narration.

## 4.0 Interactive Learning Platform

RoboJourney was developed using HTML, CSS and JavaScript. The website includes educational videos, learning summaries, key terms, an interactive simulator and nine mini challenges.

The simulator allows learners to adjust both joint angles and observe changes in the robot's position and orientation. Three learning levels provide different amounts of mathematical information.

Kiro also provides scripted hints and explanations. Unlike an AI chatbot, scripted responses allow the team to control the accuracy and suitability of the educational content.

The platform was designed to support offline learning through locally stored resources.

## 5.0 Development, Testing and Deployment

AI-assisted development supported the implementation of the website and video production. Playwright was used for browser automation, FFmpeg for video processing and Fish Audio for synthetic narration.

During software testing, we identified a visual issue where coordinate frame labels extended beyond the simulator canvas at certain joint angles. Automated browser testing initially detected 32 boundary violations, with a minimum margin of −10.7 pixels.

The issue was resolved by increasing the simulator view range from ±18 cm to ±20 cm without changing the forward kinematics calculations. Regression testing recorded zero boundary violations, and the minimum simulator margin improved to 16.1 pixels.

All 44 automated tests passed, and the final local browser testing reported no failures.

GitHub was used for version control and collaboration. The three educational videos were uploaded to YouTube as unlisted videos, and the website was successfully deployed to Vercel.

Offline testing was conducted with the internet disconnected. All 12 manual checks passed, including local video playback, subtitles, navigation, simulator controls, mathematical equations, Kiro's hints and interactive challenges. This confirms that the core learning activities remain accessible without an internet connection.

## 6.0 Reflection and Limitations

This project demonstrated that effective robotics education requires both technical accuracy and communication appropriate to the audience. Maintaining a shared robot model helped ensure consistency between the videos, mathematical examples and simulator.

However, synthetic narration and illustrated scenes may provide less personal engagement than live demonstrations. Although internal software testing was completed, formal evaluation with learners from the three target audiences has not been conducted.

Future improvements could include collecting learner feedback, adding real-world demonstrations and providing additional language options.

## 7.0 Conclusion

RoboJourney combines robotics education, interactive learning and software engineering into one accessible platform. Through this project, we gained experience in adapting technical knowledge, developing educational resources, testing software and deploying a learning platform for community outreach.

## Acknowledgments

We would like to thank Ts. Dr. Nazleen Syahira Binti Mohd Suhaimi for her guidance throughout this project. We also acknowledge the collective efforts of our group members and the software tools that supported the development of RoboJourney.