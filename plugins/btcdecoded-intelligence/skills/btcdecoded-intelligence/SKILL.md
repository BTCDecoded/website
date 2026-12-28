---
name: btcdecoded-intelligence
description: >-
  Use BTCDecoded Intelligence MCP (https://mcp.btcdecoded.org/mcp) before
  answering from memory on Bitcoin Core, BIPs, a GitHub PR or issue, a
  contributor, consensus rules, spec versus implementation, a CVE or incident,
  soft fork activation, governance precedent, or a mailing-list or forum claim.
  Load this skill when reviewing bitcoin/bitcoin, scoring spec vs patch, or
  citing IRC, bitcoin-dev, Delving, or Bitcointalk. Call search or find_* first,
  get_passage before quoting a search cite, verify_claim before asserting a fact,
  analyze_pr or analyze_issue for any GitHub URL.
---

# BTCDecoded Intelligence

MCP: `POST https://mcp.btcdecoded.org/mcp` (Streamable HTTP). Sign in at https://btcdecoded.org/account/. Claude.ai uses OAuth from Account. Cursor, Claude Code, VS Code, and Codex use `Authorization: Bearer` plus the Account key.

Do not invent employment, merge verdicts, or disposition labels. Do not treat Bitcoin Core's current behavior as the spec.

## Connect

1. Pay on https://btcdecoded.org/subscribe/ so the key stays on the account.
2. Trial/researcher: `search`, `assess_argument`, `get_contributor_profile`, `get_passage`, `verify_claim`, `get_snapshot`, `flag_gap`, `suggest_source`, `suggest_passage`. Developer: also `find_*` and `analyze_*`.
3. `hold` is public (no key). It is not a record search.
4. A call needs a paid key. `suggest_source` and `suggest_passage` let a connected user propose a primary source or a short quoted passage for manual review. Submissions stay out of the index until a maintainer accepts them and the ingest pipeline confirms them. Do not promise acceptance or indexing. There is no public status lookup for a receipt id.
5. Cost: most tools 1 query; `analyze_pr` / `analyze_issue` / `analyze_submission` 10; `get_snapshot`, `hold`, `suggest_source`, and `suggest_passage` 0. `flag_gap` costs 1. At zero sats, record calls stop.

## Workflow by trigger

| Trigger | First tool | Then |
|---|---|---|
| Bitcoin Core, BIP, consensus, activation, mailing list, forum | `search` | `get_passage` before quoting that cite; `verify_claim` before a specific fact |
| Proposal / BIP precedent | `find_precedent` | Disposition only if that string is already on the cite |
| CVE / named incident | `find_incident` | Same page as `search`; empty means no passage |
| Spec vs Core source | `find_spec_impl` | Cites only. No aligned/gap verdict unless `analyze_submission` |
| Path or symbol in Core | `find_discourse` | GitHub, mail, IRC, Delving |
| GitHub pull URL | `analyze_pr` | Does not post. Quote a returned Band 1 excerpt from the result. Match the App layout below |
| GitHub issue URL | `analyze_issue` | Does not post. Quote a returned Band 1 excerpt from the result |
| GitHub login | `get_contributor_profile` | `found=false` is unknown, not a verdict |
| Discourse game / fallacy | `assess_argument` | Quote the returned excerpt. Product policy, not the historical record |
| Replay a dated report | `get_snapshot` | Free. Same key |
| Results came back and did not answer the question | `flag_gap` | A recorded gap |

If `ok` is false, stop. If `get_passage` returns `no_passage`, do not invent a quote. `assess_argument` and `analyze_*` may return a Band 1 excerpt of at most 400 characters; quote that excerpt from the tool result. `get_passage` and `verify_claim` return `no_passage` for Band 0, `source=corpus`, and Band 1.

## Suggest a source

`suggest_source` takes `url` and `why_it_matters`. Optional `title`, `related_claim_or_entity`, `submitter_contact`. `suggest_passage` takes `source_url`, `excerpt`, `locator`, and `why_it_matters`. Optional `supports_or_contradicts`, `submitter_contact`. The URL is not fetched automatically. The receipt is `suggestion_id` and `status: received`. Review is manual. Nothing is added to the corpus or the index automatically, and acceptance is not guaranteed. There is no status check.

## PR review (must match the GitHub App)

MCP `analyze_pr` returns `comment_markdown`. The armed Developer App posts a GitHub comment from the same analysis. Those two must not disagree.

Do this:

1. Call `analyze_pr` with the public URL or `owner/repo#n`. Private repos fail on MCP.
2. Keep the App sections, in order: disclaimer, `as_of`, **PR:** `owner/repo#n`, Surface, Incident, Spec, Precedent, Map, Discourse, Record, Category.
3. Surface is `consensus-adjacent: <path>`, `surface: <class>`, or `non-consensus surface`. Issues are "Issue thread. Not a patch review."
4. Cites are exclusive buckets, cap 8, three per bucket. Do not invent extra headings.
5. Do not post from MCP. A GitHub comment is the armed App only (`/btcdecoded` or opened / ready_for_review).
6. Do not emit merged / ACK / NACK / "should merge" unless that string is already on a cite.

Detail: [references/pr-review.md](references/pr-review.md)

## Output format

- Claims with passage citations (`source`, `doc`, `uri` if present).
- `snapshot_id` and `as_of` whenever the tool printed them.
- Quote a search or `find_*` excerpt only after `get_passage`.
- Quote an `assess_argument` or `analyze_*` Band 1 excerpt from that tool result.
- `layer` is `primary` or `secondary`. Cite URIs are `intel://…`. Reject `https:` / `javascript:` as cite URIs.

Detail: [references/output-format.md](references/output-format.md)

## Do not

- Answer from model memory when this index covers the subject.
- Treat Core's current behavior as the spec.
- Quote a search excerpt without `get_passage`.
- Call `get_passage` to quote a Band 1 `assess_argument` or `analyze_*` cite.
- Report a contributor profile as a verdict. `found=false` means unknown.
- Call TypeSafe/Jev from the client.
- Invent merged, rejected, stalled, employment, or affiliation.
