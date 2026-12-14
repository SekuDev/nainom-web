# Nainom — 100 useful ideas

Scope: guide and organization aid, not diagnosis, prescribing, or emergency monitoring. External review was reported by owner; documentation and exact scope not inspected. No sensitive records in the current unencrypted practice workspace. No new paid dependencies. Implemented-in-source does not mean clinically validated or device-tested.

## Medicine information

1. Real medicine-name reference search — Implemented in source (existing or this batch); verification required
2. Search by generic and brand name — Implemented in source (existing or this batch); verification required
3. Exact product label selection — Implemented in source (existing or this batch); verification required
4. Label section navigation — Implemented in source (existing or this batch); verification required
5. Copy original label link — Implemented in source (existing or this batch); verification required
6. Visible source dates — Implemented in source (existing or this batch); verification required
7. Readable patient information references — Implemented in source (existing or this batch); verification required
8. Strength and formulation matching — Planned / review required
9. Source provenance for every clinical statement — Planned / review required
10. Reviewed plain-language summaries — Planned / review required

## Philippine medicine access

11. Philippine FDA registration shortcut — Implemented in source (existing or this batch); verification required
12. Philippine package insert finder guidance — Implemented in source (existing or this batch); verification required
13. Product verification checklist — Implemented in source (existing or this batch); verification required
14. Local regulator source directory — Implemented in source (existing or this batch); verification required
15. Philippine FDA advisory links — Planned / review required
16. Local brand-name crosswalk with verified mappings — Planned / review required
17. Registration number search — Planned / review required
18. Licensed pharmacy verification — Planned / review required
19. Philippine medicine leaflet indexing with permission — Planned / review required
20. Local recall notifications after source validation — Planned / review required

## Patient education

21. Medicine vocabulary glossary — Implemented in source (existing or this batch); verification required
22. English and Filipino appointment questions — Implemented in source (existing or this batch); verification required
23. Interactive appointment preparation checklist — Implemented in source (existing or this batch); verification required
24. Questions about missed doses — Implemented in source (existing or this batch); verification required
25. Questions about side effects — Implemented in source (existing or this batch); verification required
26. Questions about food and supplements — Implemented in source (existing or this batch); verification required
27. Questions about storage — Implemented in source (existing or this batch); verification required
28. Questions about cost and generic alternatives — Implemented in source (existing or this batch); verification required
29. Reviewed multilingual education modules — Planned / review required
30. Accessible visual medicine education — Planned / review required

## Routine management

31. One-time scheduling — Implemented in source (existing or this batch); verification required
32. Selected weekday schedules — Implemented in source (existing or this batch); verification required
33. Multiple repeat intervals — Implemented in source (existing or this batch); verification required
34. Upcoming date preview — Implemented in source (existing or this batch); verification required
35. Multiple daily dose times per medicine — Planned / review required
36. Time-zone and travel handling — Planned / review required
37. Schedule history and versioning — Planned / review required
38. Explicit skipped-dose status without advice — Planned / review required
39. User-entered prescribed end date — Planned / review required
40. Calendar export with reminder limitations — Planned / review required

## Supply and refills

41. Manual counted stock — Implemented in source (existing or this batch); verification required
42. User-defined low-stock threshold — Implemented in source (existing or this batch); verification required
43. Refill dates — Implemented in source (existing or this batch); verification required
44. Expiry dates — Implemented in source (existing or this batch); verification required
45. Stock history — Planned / review required
46. Separate packages and batch tracking — Planned / review required
47. Refill checklist — Planned / review required
48. Pharmacy contact shortcuts — Planned / review required
49. User-entered cost tracking — Planned / review required
50. Supply estimates only from confirmed inputs — Planned / review required

## Care records

51. Searchable journal — Implemented in source (existing or this batch); verification required
52. Date range filters — Implemented in source (existing or this batch); verification required
53. Seven-day record overview — Implemented in source (existing or this batch); verification required
54. Monthly history visualization — Implemented in source (existing or this batch); verification required
55. Export local records — Implemented in source (existing or this batch); verification required
56. Encrypted local record vault after review — Planned / review required
57. Encrypted backup and restore — Planned / review required
58. Medication list for clinician review with consent — Planned / review required
59. User-controlled record correction history — Planned / review required
60. Accessible print summary — Planned / review required

## Family and access

61. Optional personal accounts — Administrator-created test sign-in implemented; public registration and personal records pending
62. Consent-based caregiver access — Planned / review required
63. Separate family profiles — Planned / review required
64. Revocable sharing — Planned / review required
65. Caregiver activity history — Planned / review required
66. Large text mode — Planned / review required
67. Screen reader optimized workflows — Planned / review required
68. High contrast theme — Planned / review required
69. Filipino interface localization — Planned / review required
70. Device-independent accessibility testing — Planned / review required

## Reliability and privacy

71. Measured glass navigation lens — Implemented in source (existing or this batch); verification required
72. Reduced motion support — Implemented in source (existing or this batch); verification required
73. Optional local touch sounds — Implemented in source (existing or this batch); verification required
74. Optional vibration — Implemented in source (existing or this batch); verification required
75. Offline reference education — Implemented in source (existing or this batch); verification required
76. Reliable update recovery — Implemented in source (existing or this batch); verification required
77. Cross-account database isolation tests — Planned / review required
78. Privacy threat model and data minimization — Planned / review required
79. Independent security review — Planned / review required
80. Documented approval scope and release review — Planned / review required

## Connected intelligence

81. Official medicine label retrieval — Implemented in source (existing or this batch); verification required
82. Source failure and no-match states — Implemented in source (existing or this batch); verification required
83. Barcode lookup as identification candidate only — Planned / review required
84. On-device package text recognition — Planned / review required
85. User confirmation of extracted text — Planned / review required
86. Reviewed interaction information retrieval — Planned / review required
87. Contraindication reference navigation — Planned / review required
88. Verified source freshness monitoring — Planned / review required
89. Non-diagnostic Kap question routing — Planned / review required
90. Human-reviewed content correction workflow — Planned / review required

## Care ecosystem

91. Appointment preparation — Implemented in source (existing or this batch); verification required
92. Print generic question checklist — Planned / review required
93. Offline education hub — Implemented in source (existing or this batch); verification required
94. Public source directory — Implemented in source (existing or this batch); verification required
95. Medication safety education links — Implemented in source (existing or this batch); verification required
96. User feedback without health details — Planned / review required
97. Clinical advisory review process — Planned / review required
98. Reminder delivery reliability validation — Planned / review required
99. Opt-in connected reminders with fallback — Planned / review required
100. Free-tier usage and service monitoring — Planned / review required

## Release gates
Public guidance: source verification, label selection, network failure, accessibility. Personal records: documented scope, privacy/legal review, threat model, audited storage and consent, security tests. Clinical features: qualified review, source coverage, version control and appropriate validation. Notifications must not be the sole reminder. No claims of certification without documentation.

## Foundation batch 1
Implemented in source, pending CI/device review: multiple daily times (same user-entered amount, independent record slots), inclusive last scheduled date, upcoming supply dates, larger reading mode, encrypted passphrase backup and restore to an empty local workspace, local package-photo inspection plus manual medicine-name lookup. Live storage remains unencrypted. No automated recognition, personal health vault, sharing, public registration or reliable push notifications claimed.

Foundation follow-up: planned end and one-time completion are reflected in cabinet and supply lists; local native barcode reading only where supported (no lookup mapping, no medicine identification); printable generic appointment checklist and Kap navigation for supply/accessibility. UI backup download, wrong passphrase, empty restore and overwrite guard tests added.

CareVault milestone 1: opt-in encrypted live workspace prototype, verified migration, queued encrypted saves and lock/unlock. Independent security review, account architecture and device verification outstanding.
