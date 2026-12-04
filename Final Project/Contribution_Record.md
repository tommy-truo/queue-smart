# Team 39 — Final Project Contribution Record

Repository: https://github.com/tommy-truo/queue-smart

## Tommy Truong (GitHub username `tommy-truo`)

| Group Member Name | What is your contribution? | Discussion Notes |
| --- | --- | --- |
| Tommy Truong | Added a suggested best time to join on the Join Queue page. After a customer selects a service, **Find best time to join** shows the three hours that usually have the shortest wait, based on past visits from joining until the person was called. An optional **Called by** time hides hours where that usual call would be later than the time they need. A closed queue still shows those hours, and the live wait estimate is unchanged. | Reused the existing queue visit times and the same wait measurement as the admin wait-by-hour report. The suggestion is loaded only after the customer opens it, and choosing another service closes it. Verified the ranking, deadline, closed queue, and customer-only access with backend tests, and checked the Join Queue flow in the browser. |

### Commit evidence

| Commit | Work | Branch |
| --- | --- | --- |
| [93743bf](https://github.com/tommy-truo/queue-smart/commit/93743bf365cc06bbede5bce035e353f6dae4368e) | Added suggested best times on the Join Queue page, including the suggestion API and tests. | `feat/smart-join-times` Merged to `main` in pull request #22. |

## Scope and handoff

- The control is on Join Queue for a signed-in customer. It is not a separate page.
- The hours come from served `QueueEntry` rows (`joinedAt` to `calledAt`) for the selected service. The History table is not used.
- The list is the three shortest averages. Hours with no served visits are left out.
- **Called by** keeps an hour when the start of that hour plus its average wait is at or before the chosen time.
- The live estimate on Join Queue is still the current line. This record does not claim the reports page or the wait-by-hour chart.
- Copy Tommy's row into the group's final project contribution table. Other members should add their own verified contributions; this record is not the complete group submission.
