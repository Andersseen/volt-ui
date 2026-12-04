# Security Policy

## Supported versions

Security fixes go into a new release of the latest published line of each package; older lines are not patched.

| Package              | Receives fixes                     | Not maintained        |
| -------------------- | ---------------------------------- | --------------------- |
| `@voltui/components` | the latest published `1.x` minor   | earlier minors, `0.x` |
| `@voltui/cli`        | the latest published `1.x` minor   | earlier minors, `0.x` |
| `@voltui/agent`      | the latest published `0.x` release | earlier releases      |

Source copied into your project by `@voltui/cli` is yours: a fix reaches it when you copy it again (`volt diff`
shows what changed).

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use GitHub's
**Security → Report a vulnerability** private reporting flow for this repository.
Include affected versions, reproduction steps, impact and any suggested
mitigation.

Reports will be acknowledged within seven days. Confirmed issues will receive a
coordinated fix and advisory before public technical details are discussed.
