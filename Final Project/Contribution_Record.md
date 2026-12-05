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

## Charles McCallum (GitHub username `Muuurbles`)

| Group Member Name | What is your contribution? | Discussion Notes |
| --- | --- | --- |
| Charles McCallum | Added rules-based priority to the queue. The server now picks a person's priority when they join instead of taking it from the request. A customer whom staff removed from the same service earlier that day (for example after missing their call) rejoins as high priority, so they go ahead of everyone except the person being served. Everyone else joins as medium. Added the signed-in person's name to the header next to Log out. | Reused the existing priority ordering, the History table's `removed` outcome, and the join route. A priority sent by the customer is ignored, so customers cannot raise their own place. Verified the rule, same-day and same-service limits, and ordering with backend tests. |

### Commit evidence

| Commit | Work | Branch |
| --- | --- | --- |
| [9aca81f](https://github.com/tommy-truo/queue-smart/commit/9aca81f8fe28e49c910695c711d8aa36b04d8dab) | Set queue priority with rules on the server and added tests. | `main` |
| [43d631f](https://github.com/tommy-truo/queue-smart/commit/43d631f3bbb64f540cfaabb6b8f18455ea82931b) | Showed the signed-in user's name in the header. | `main` |

## Scope and handoff

- Charles's priority rule lives in `priorityFor` in `backend/src/modules/queue.ts`. No rule assigns low priority yet.

- The control is on Join Queue for a signed-in customer. It is not a separate page.
- The hours come from served `QueueEntry` rows (`joinedAt` to `calledAt`) for the selected service. The History table is not used.
- The list is the three shortest averages. Hours with no served visits are left out.
- **Called by** keeps an hour when the start of that hour plus its average wait is at or before the chosen time.
- The live estimate on Join Queue is still the current line. This record does not claim the reports page or the wait-by-hour chart.
- Copy Tommy's row into the group's final project contribution table. Other members should add their own verified contributions; this record is not the complete group submission.
