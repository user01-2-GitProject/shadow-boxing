# Reddit private feeds — filed material (Jimmy pasted the menu 2026-10-27 21:35)

Reddit gives every account private RSS/JSON feeds (Settings → feeds), keyed to the account by a private token in each feed URL. The full menu Jimmy pasted:

- **Private listings:** your front page; your saved links
- **Private profile pages:** links you've upvoted / downvoted / hidden
- **Your inbox:** everything; unread messages; messages only; comment replies only; self-post replies only; mentions of your username only
- **Your moderator inbox:** everything; unread messages
- **Moderator listings:** modqueue; reports; spam; edited; moderation log; unmoderated posts

## Why it matters for us (iggy's read, NOT an order)
- The **moderator listings** (modqueue, reports, unmoderated posts) and **moderator inbox** are exactly what watching r/shadow_boxing_dev's mod duties takes — a feed watcher could surface new reports/queue items without Jimmy babysitting the sub, and without Reddit API credentials.
- The **mentions** feed is a cheap u/Pawating mention watch.
- The feed URLs contain a private per-account token — treat any pasted feed link as a credential (never print it, never log it, secure storage only).

## Status
Filed only, per Jimmy's standing rule that a pasted dump is material, not an order. Nothing wired. If he says the word, he pastes the specific feed links and iggy builds the watcher.
