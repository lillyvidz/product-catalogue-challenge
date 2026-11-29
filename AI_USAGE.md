# AI usage notes

## Tools and models

- GitHub Copilot Chat in VS Code was used to reason about the architecture, write the scaffold and implementation, and draft these notes.
- The model name was not exposed in the session context, so it is intentionally not guessed. Record the exact model shown in the VS Code model picker before submission if the assessment expects it.
- No external agent or paid service was used.

## Instructions and plan

- `.github/copilot-instructions.md` records repository-specific guidance.
- Plan: build a native SwiftUI client against the existing Node API; keep catalogue rules behind a source adapter; exercise critical behavior with Node's built-in tests; document assumptions and the local email limitation.

## Prompts and decisions that shaped the result

1. The assignment's constraints and acceptance criteria were supplied as the project brief.
2. The challenge allows a React web, iOS, or Android client. The iOS option was selected, using SwiftUI and the existing Node backend; all Fake Store API access stays server-side.
3. The ambiguous “top rated” criterion was resolved as sorting by the API rating value and taking five.
4. The no-paid-services constraint led to a local in-memory mail sink behind a replaceable mailer interface, rather than inventing SMTP credentials or claiming external email delivery.

## Review and limitations

- The iOS app was built with `xcodebuild` for the iOS Simulator. An initial project-file build-phase mistake let Xcode produce an empty app target; checking the build steps exposed the missing Swift source phase, which was corrected before the successful build.
- `npm install` failed with `E401` because the environment's saved npm registry credentials are invalid. The API's `dotenv` dependency is therefore unavailable here, so live catalogue loading could not be verified in the simulator; all 7 backend tests pass.
- The earlier browser client remains in `client/` as an unused prototype; the iOS app is the client documented for this submission.
- Before submission, run the backend tests and manually verify all acceptance flows in the simulator, record the exact model name if available, and update the actual time-spent estimate.

## Time spent

Actual elapsed time was not measured by the available tools. Do not treat this as a completed time report: record the real planning, building, testing, and review time before submitting.