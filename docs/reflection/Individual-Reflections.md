# RoboJourney: Individual Reflections

**Course:** CSC4702/CCS4702 Robotics
**Academic Session:** Semester 1, 2026/2027
**Group:** 2

## 1. Hong Xyan

### Software Quality, Testing and Deployment

Through this project, I learned that developing an educational website involves more than implementing its features. The accuracy, usability and reliability of the platform are also important.

My main contributions included project coordination, software testing, bug fixing, YouTube integration and website deployment.

During browser testing, I discovered that some coordinate frame labels were clipped when the robot arm reached certain positions. The automated browser testing detected 32 boundary violations. I reproduced the issue, adjusted the simulator view range and performed regression testing to ensure that the problem was resolved without affecting the forward kinematics calculations.

After the changes, all 44 automated tests passed, and the browser testing reported no failures. I also gained practical experience in using Git branches, pull requests and Vercel for deployment.

I also conducted offline testing with the internet disconnected. All 12 manual checks passed, including video playback, simulator functionality and interactive challenges. This helped me understand the importance of keeping essential learning resources available locally.

This project helped me understand the importance of testing before releasing software. Even when a system appears to work normally, automated testing can reveal problems that may be missed during manual testing.

In future projects, I would like to introduce testing earlier in the development process and collect feedback from actual users.

## 2. Yap Zi Yan

### Educational Communication

This project provided an opportunity to explore how robotics concepts can be communicated to learners with different educational backgrounds.

Forward kinematics involves mathematical concepts that may be difficult for younger students. However, comparing a robot arm to a human arm makes its basic components and movements easier to understand.

I found the progression from simple visual explanations to trigonometry and transformation matrices particularly meaningful. Using the same robot and worked example across all three videos helps learners connect new concepts with their previous knowledge.

This project also highlights the importance of clear language, consistent terminology and suitable visual explanations when developing educational materials.

In future educational projects, I would like to explore how learner feedback can be used to improve explanations and identify concepts that require additional examples.

## 3. Chung Hao Jun

### AI-Assisted Development

Through this project, I explored how artificial intelligence can support software development and educational content production.

AI-assisted development using Claude helped with implementing the learning platform and its supporting components. However, generated content and code still require human review to ensure that they meet the project requirements and provide accurate information.

One important aspect of RoboJourney is the shared robot model used across the educational videos and interactive simulator. This approach helps maintain consistency in the robot's appearance, mathematical calculations and behaviour.

The project demonstrates that AI can support development efficiency, but technical understanding and verification remain important. AI-generated solutions should be evaluated rather than accepted without review.

In future projects, I would like to improve the way requirements, technical instructions and testing criteria are provided to AI development tools.

## 4. Harrendrapathy A/L Pupathy

### Interactive Learning and User Experience

This project helped me explore the role of interactive technology in robotics education.

Traditional learning materials often focus on explaining equations and theoretical concepts. RoboJourney provides an alternative approach by allowing learners to adjust joint angles and observe the movement of a robot arm directly.

The mini challenges also encourage active participation through the Predict, Observe and Explain approach. Instead of receiving an answer immediately, learners make a prediction, observe the result and understand the explanation.

I found that maintaining a consistent robot character and visual design across different learning levels can help make complex topics more approachable.

In future projects, I would like to explore additional accessibility features and gather feedback from learners to understand how interactive educational platforms can better support different learning needs.