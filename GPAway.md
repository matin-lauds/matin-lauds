<img src="leaves/guide.svg" width="100%" alt="GPAway. Degree planning.">

[Open GPAway](https://gpaway.cn/) &nbsp; · &nbsp; [Source repository](https://github.com/matin-lauds/GPAway) &nbsp; · &nbsp; [Amireux](https://github.com/matin-lauds)

# Credits and grades

A student earns nine credits in a term. Only seven count toward the grade point average. GPAway makes both totals visible so that students can see how a course affects their degree and their grades.

Students maintain GPAway independently for undergraduates at Wenzhou-Kean University. The university determines course registration, transfer credit, minor approval, and graduation eligibility.

## Which credits count toward the GPA?

Consider three courses under the default grading rules. The first two carry letter grades. The third carries a passing grade and earns credit toward the degree.

| Grade | Credits earned | Credits in the GPA | Grade points |
|:---|---:|---:|---:|
| A | 3 | 3 | 12 |
| B | 4 | 4 | 12 |
| Pass | 2 | 0 | 0 |
| **Total** | **9** | **7** | **24** |

The A contributes three credits at 4.0 points each. The B contributes four at 3.0. Dividing the 24 grade points by the seven graded credits gives a **GPA of 3.43**. When no course contributes graded credits, the application leaves the GPA undefined.

[Grading logic](https://github.com/matin-lauds/GPAway/blob/main/assets/core-app.js)

## From a transcript to a degree plan

A student begins with an entry year, major, and concentration. GPAway compares the courses already completed with the applicable four-year plan. The student can then inspect the prerequisites for an outstanding requirement and check whether the same course appears in a minor.

A proposed course remains part of a personal plan. Registration takes place through the university. If the academic record changes after a draft was prepared, GPAway asks the student to review the draft again before saving it.

[Degree plans](https://github.com/matin-lauds/GPAway/blob/main/assets/major-plans.js) &nbsp; · &nbsp; [Course rules](https://github.com/matin-lauds/GPAway/blob/main/api/_lib/plan-rules.js)

## The course catalog

The catalog includes 4,553 distinct course codes across the two campuses. The planning materials cover 21 undergraduate majors and concentrations, 20 Wenzhou-Kean minors, and 54 additional Kean minors.

The same course code may carry different requirements at another campus or for a different entry year. Students can consult the source documents and confirm substitutions with their department.

[Catalog builder](https://github.com/matin-lauds/GPAway/blob/main/scripts/build-catalog.cjs) &nbsp; · &nbsp; [Source documents](https://github.com/matin-lauds/GPAway/tree/main/docs)

## Personal records

Students can save a separate JSON backup of their academic records. The privacy portal handles requests for a personal data export, login history, and account deletion.

[Privacy portal](https://privacy.gpaway.cn/) &nbsp; · &nbsp; [Return to the portfolio](https://github.com/matin-lauds)
