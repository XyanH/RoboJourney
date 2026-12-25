# Individual reflections: drafts

**These are drafts, not finished reflections.** Each member must rewrite their own section in their own words and experience before submission. Replace every [TODO] with what actually happened. Do not submit these as written.

## Video 1 lead, junior school: [Member 1]

I was responsible for the Video 1 script, storyboard, MP4, subtitles, website summary, key terms, Challenge #1, Kiro's lines and the references.

For ages 13 to 15, I decided to explain the arm through a human arm from the first minute. Shoulder is joint 1, upper arm is link 1, elbow is joint 2, forearm is link 2, and the hand is the end effector. Students already know their own arm, so they do not need new words for the parts. I kept all the mathematics out, and I said the angles as words such as "the first joint".

The hardest part was the real-world scenes. The factory, surgery and Mars rover arms are drawn in code, not filmed, so they could look like clip art. I kept each drawing to one arm on a simple base, so the eye stays on the joints. [TODO: add any change you made after reviewing the drafts.]

I learned that a joint moves every part beyond it. The script says this rule twice, once after Challenge #1 and once in the summary, because I wanted a student to remember it when they reach Video 2.

## Video 2 lead, high school: [Member 2]

I was responsible for the Video 2 script, storyboard, MP4, subtitles, website summary, key terms, Challenge #2, Kiro's lines and the references.

My audience already knows sine and cosine, but not yet how to use them on a two-link arm. So I built the idea one link at a time. A link of 8 cm at 30° gives x = 6.93 cm and y = 4.00 cm. Students can check both numbers with a calculator before the second link appears.

The hardest idea was that θ₂ is measured from link 1, not from the X axis. I gave link 2 its own scene, showing its direction as θ₁ + θ₂, before writing the two-link equations. [TODO: describe how you checked whether the scene worked.]

I learned that a worked example with two different numbers catches mistakes. If you use θ₂ as link 2's angle in the standard example, you get x = 9.93 cm, not 6.93 cm. The website uses that wrong answer as one of its options, with an explanation.

## Video 3 lead, undergraduate: [Member 3]

I was responsible for the Video 3 script, storyboard, MP4, subtitles, website summary, key terms, Challenge #3, Kiro's lines and the references.

For this audience I used a plainer, more formal tone and the standard notation: ⁰T₁, ¹T₂ and ⁰T₂. I also drew the red X and teal Y arrows on each frame, so the viewer can see which frame each matrix describes.

The hardest part was keeping every number matched to Video 2. The first transform has 0.866, −0.5 and 6.928. The second has 0.5, −0.866, 3 and 5.196. Their product gives 6.928 and 10 in the last column, and a 90° rotation block. I checked each entry against the Video 2 numbers before rendering. [TODO: add any mismatch you found and how you fixed it.]

I learned that matrix multiplication does not commute. Reversing the order gives a different hand position, so I put that warning in the script and in the site's feedback. Viewers who go on to the website will meet the same matrices there, so the notation had to match exactly.

## Website and simulator lead: [Member 4]

I was responsible for the website, the simulator, the nine challenges with their explanations, Kiro's scripted lines, the reflection page and the automated checks.

For the site I chose scripted lines over an AI chatbot. Kiro greets the visitor, gives hints, and reacts to each answer, so every response can be checked before it ships. I used the same POE sequence as the videos: lock in an answer, watch Kiro's arm move, then read the verdict.

The hardest part was writing an explanation for every wrong option. The content file checks that each wrong option has one, and that the computed values match the stated answer. A challenge fails the check if either is missing. [TODO: add the result of the offline test on a machine with no internet.]

I learned that one shared robot model keeps the website and the videos in agreement, so I did not have to fix the same number in two places. Each simulator level also reuses the same arm, so a learner who moves from Level 1 to Level 2 sees the same drawing with more numbers added.
