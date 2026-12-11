# Long Tail Trading hackathon: winning plan

Dec 12, 2026 · @Himanshu Malik

## Verdict

Build **Graveyard**: a Solana launch-cohort risk engine that backtests every pool that launched, dead ones included, and proves its numbers instead of asserting them. It beats the listed prompts for three reasons.

- It sits on the data edge the organizers point at. The track page says Coingecko keeps pools and tokens that have since died, and this track's lens is "are the numbers right, and is the risk handled".
- Coingecko has already published the problem. A study of 18.67M Pump.fun launches (Jan 2024 to Jun 2026) found 4.55% still traded after 90 days, and 68.67% made their last trade on launch day, [as reported by Crypto Briefing](https://cryptobriefing.com/pump-fun-token-survival-rate-study/). Graveyard turns that statistic into a tool a trader can act on.
- The bar is lower than it looks. Winners of the [2025 Coingecko MCP hackathon](https://www.coingecko.com/learn/mcp-hackathon-winners-2025) were a Siri voice app, a trading simulator and chat bots, judged on innovation, usefulness and community votes. An entry that validates its own numbers is a different class.

Two deadlines come first.

- **Analyst API key:** the access form closes 12 Dec 23:59 UTC (13 Dec 05:29 IST). Claim it before anything else, and have your Superteam Earn profile link ready, since the form matches you through it.
- **Final submission:** 15 Dec 23:59 UTC (16 Dec 05:29 IST), per the [access form](https://tally.so/r/4arjxO). Aim to submit by 15 Dec 18:00 IST.

One thing I could not verify from documentation: whether dead pools stay reachable through the endpoints Graveyard needs. The first three hours of the build settle it, and the plan has a fallback.

## Inspiration and the gap

I found no tool that combines a survivorship-free launch cohort with position sizing. The closest work either publishes statistics or checks exit value for one token. I cannot prove none exists.

| Source | What it does | What Graveyard takes | Where it differs |
| --- | --- | --- | --- |
| [Coingecko Pump.fun survival study, via Crypto Briefing](https://cryptobriefing.com/pump-fun-token-survival-rate-study/) | Counts survivors across 18.67M launches | Survival base rates as the starting point | The study publishes rates; Graveyard lets you test a rule and size a position against them |
| [arXiv survival analysis of 832,941 Pump.fun launches](https://arxiv.org/abs/2607.02823) | Kaplan-Meier survival; 0.198% graduation with a Wilson 95% interval | Show every rate with n and a Wilson interval | Research paper, not a trading tool |
| [Gauntlet model methodology](https://medium.com/gauntlet-networks/gauntlets-model-methodology-ea150ff0bafd) | Models slippage and relative liquidity to score protocol risk | Make liquidity cost an explicit assumption shown beside each result | Built for protocols, not one trader's position |
| [Man Group on liquidity risk](https://www.man.com/insights/limitations-liquidity-risk-frameworks) | Days to liquidate at a participation rate, typically under 10% of average daily volume | Cap each exit fill at a share of candle volume, so dead pools trap you in the simulation | Applied per candle on DEX pools |
| [Builder Kit Screener recipe](https://faint-thicket-5vqq.here.now/recipes/trading-screener/) | Screen, check, score, decide, alert, with a decision log; shows no backtest and describes no Solana integration | Log the rule that fired for every simulated trade | Not a screener; the kit says a reskinned recipe won't be considered |
| [ExitGuard](https://glama.ai/mcp/servers/kkwrg6ick9) | Paper value vs realizable exit for long-tail Solana tokens, using a Jupiter quote and the same Coingecko endpoints | A small exit check inside Pool Check | Not the core; this space is taken |
| [Low-cap Solana backtesting write-up](https://ketchupjl.github.io/backtesting) | Sweeps entry filters with take-profit, stop and time-stop rules | The rule shape | Graveyard replays such rules on a universe fixed at launch time |

Ideas I ruled out:

| Idea | Why not |
| --- | --- |
| Exit-liquidity or portfolio exit value | ExitGuard already does it with these endpoints |
| Tokenized-asset premium tracker | The prompt itself says it needs a reference price from another source |
| Funding and basis monitor | Derivatives venues are not Solana-native, so the Solana integration is thin |
| Execution-quality report | Best plan B. The trade fields I saw carry block number, timestamp and hash but no in-block ordering, so proving sandwich attribution correct in four days is hard |

## The idea: problem and solution

Graveyard tells a Solana trader what usually happens to pools like the one they are about to buy, and how much they can risk on it.

**The user:** an active Solana trader or small fund that buys pools in their first hours or days.

**The problem** has three parts.

1. Backtests run on tokens that still exist today, so every rule looks better than it would have in real time.
2. Nobody shows the base rate: of pools that looked like this one at launch, how many were dead within a day.
3. Position size is a gut call, with no link to how often a pool like this traps you.

**The solution** is three screens on one cohort database.

1. **Graveyard Report.** Every Solana pool launched in the window, outcome-labelled as alive, faded, collapsed or dead, with the funnel from launched to tradable. Each rate shows n and a 95% Wilson interval.
2. **Strategy Lab.** Rules (entry filter at launch plus a delay, take-profit, stop, time stop, size) replayed on the cohort's minute candles, with pool fees, a friction grid and a participation cap on exits.
3. **Pool Check and Sizer.** Paste a pool. Graveyard buckets it using launch-time features only, shows the base rates for that bucket, checks your size against the pool's reserve and volume, and returns the largest size that keeps risk of ruin under a limit you set.

**Stretch: Wallet Mirror.** Connect a Solana wallet and compare its realized trades with the cohort baseline for the same kind of pool.

## The golden USP

Backtest what launched, not what survived, and show the lie as a toggle.

- **Survivorship Toggle.** The same rule on the same dates, run on two universes: pools alive today, and every launch. The gap is the survivorship premium. Report whatever sign and size the run produces; never pre-write the headline.
- **Break-even friction.** I did not find historical reserve snapshots among the endpoints, so Graveyard does not pretend to know slippage. It reports the highest per-side cost at which a rule still breaks even, next to the pool fee. The spike should check whether liquidity events allow a reserve reconstruction.
- **No-look-ahead guard.** A test suite fails the build if any signal reads a candle after the entry candle. Fills happen at the next candle's open. When take-profit and stop both fall inside one candle, the stop wins. A badge in the UI links to the tests.
- **Receipt on Solana (stretch).** Sign a Memo transaction carrying the hash of the rule, the dataset snapshot and the results, so anyone can check a run was not edited afterwards.
- **A publishable finding.** The Graveyard Report doubles as the post for your build-in-public thread tagging @coingecko\_api and @superteam.

The pitch line: *"Every Solana backtest tests the survivors. Graveyard tests the launch, and shows you the gap."*

## Architecture and endpoints

Ingest once, label outcomes once, and let every screen read the same cohort. Every endpoint below appears in Coingecko's [endpoint overview](https://docs.coingecko.com/reference/endpoint-overview).

&#91;embedded content: pipeline · 4 stages, 3 screens, 2 Solana pieces\]

The Strategy engine is where the Survivorship Toggle runs; the web app reads its results, and the two Solana pieces are stretch goals.

| Endpoint | Used for | Plan |
| --- | --- | --- |
| `/onchain/pools/megafilter` | Enumerate Solana pools by creation-hour slice, DEX, reserve and volume | Analyst+ |
| `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` | Outcomes and strategy replay: second, minute, hour and day candles, up to 1,000 per call, history to Sep 2021 | Analyst for deep history |
| `/onchain/networks/solana/pools/multi/{addresses}` | Current pool state | No restriction listed |
| `/onchain/networks/solana/pools/{pool}/trades` | Trade sizes for fill realism; the last 300 trades in 24 hours, with longer lookbacks and paging | Analyst for depth |
| `/onchain/networks/solana/pools/{pool}/trades/range` | Trades inside an absolute time window | Analyst+ |
| `/onchain/networks/solana/tokens/{address}/top_holders` | Concentration when you check a pool; Solana returns at most 40 holders | Analyst+ |
| `/onchain/networks/solana/tokens/{address}/holders_chart` | Holder-count trend over 7 days, 30 days or max | Analyst+ |
| `/onchain/networks/{network}/pools/{pool}/liquidity_events` | Spike test: can a reserve path be rebuilt | Analyst+ |
| `/onchain/networks/{network}/wallets/{address}/trades` | Wallet Mirror (stretch) | Analyst+ |

Optional: the WebSocket onchain OHLCV stream at `stream.coingecko.com` for live candles inside Pool Check.

## 4-day build plan

The plan fits the four days left, with a three-hour spike first to settle the biggest unknown. Dates are IST.

**Spike: first three hours of Sat 12 Dec**

| Test | Pass means | If it fails |
| --- | --- | --- |
| Network id `solana` works on pools, OHLCV, trades and top holders | Each call returns data | Stop and query the Coingecko Docs MCP |
| Dead pools are reachable: take 20 Solana pools created 30 to 60 days ago with near-zero volume | They list, and OHLCV reaches back to launch | Switch to a forward cohort: poll new pools and megafilter slices every few minutes from tonight, label outcomes at 1h, 6h, 24h and 72h, and say so in the README |
| Megafilter depth: slice by `pool_created_hour_min` and `pool_created_hour_max` | Several thousand pools enumerate | Narrow the window or add a DEX filter |
| Wallet endpoints accept Solana (the balances docs I read list no Solana network; wallet trades are reported to support it) | Trades return for a known wallet | Wallet Mirror falls back to pasted addresses with pool trades, or is cut |
| Sustained rate of 500 requests per minute for 10 minutes | Backoff handles any 429 | Lower concurrency |

**Rate budget.** Analyst allows 500k calls at 500 per minute until 31 Dec. Three OHLCV calls per pool (1-minute for the first \~16 hours, 15-minute for 7 days, hourly for 30 days) across 5,000 pools is about 15,000 calls, roughly 30 minutes at the limit, plus enumeration.

**Days**

| Day | Deliverable | Gate | Cut if late |
| --- | --- | --- | --- |
| Sat 12 Dec | Key claimed, spike done, ingest with SQLite cache, cohort enumerator, outcome labeler | At least 3,000 labelled pools in the database by midnight | Shrink the launch window |
| Sun 13 Dec | Strategy engine, friction grid, break-even friction, look-ahead tests, Survivorship Toggle | One rule runs end to end, the toggle returns a number, tests are green | Use minute candles only |
| Mon 14 Dec | Web app with Report, Lab and Pool Check plus Sizer; Solana wallet connect; live deploy | A stranger opens the link and runs a rule | Cut Wallet Mirror first, then the Memo receipt |
| Tue 15 Dec | Feature freeze at 12:00. README, 2 to 4 screenshots, 3-minute video, X thread. Submit on Earn by 18:00 | Submission confirmed on Earn | Nothing; protect this day |

**Suggested stack.** TypeScript throughout: Node ingest scripts using the Coingecko TypeScript SDK, SQLite for the cache, a pure TypeScript engine tested with vitest, and a Next.js front end. Host the live demo on a 007575.xyz subdomain.

## Judging map and submission checklist

Every judging criterion has a visible answer in the product.

| Criterion | What the judge sees |
| --- | --- |
| Usefulness | Pool Check answers "what happens to pools like this, and how much can I risk" before a buy. A trader can use it next week. |
| Coingecko data at work | Megafilter enumerates the cohort; pool OHLCV drives outcomes and replays; pool trades test fill realism; top holders and holders chart feed the buckets. Dead-pool history is the foundation, not a garnish. |
| Execution | One command from the README; a cached dataset snapshot so a judge need not re-pull thousands of pools; a green test badge. |
| Solana integration | Solana pool, trade and holder data; wallet connect; optional signed Memo receipt. |
| Design and demo | The Survivorship Toggle lands inside the first minute of a 3-minute video. |
| This track's lens | n and Wilson interval on every rate, break-even friction, the look-ahead guard, and an assumptions panel beside each result. |

**Submission checklist**

- [ ] Claim the Analyst key through the access form (closes 12 Dec 23:59 UTC)
- [ ] Live app link
- [ ] Public GitHub repo with no keys committed, plus `.env.example`
- [ ] README with setup steps, a "How Coingecko API is used" section, a "How Solana is used" section, and 2 to 4 screenshots or GIFs
- [ ] Demo video of 3 minutes or less on YouTube, Loom or X, viewable by anyone with the link
- [ ] Coingecko attribution wherever its data appears, following the [attribution guide](https://brand.coingecko.com/resources/attribution-guide)
- [ ] Ship aggregate statistics only, not a raw dump of Coingecko data: the access terms bar reselling it, so ask in the builders Telegram if unsure
- [ ] Progress posts on X tagging @coingecko\_api and @superteam
- [ ] One project in this one track
- [ ] Submit on Superteam Earn before 15 Dec 23:59 UTC

## 3-minute demo script

The toggle is the centrepiece. Fill every bracket from your own run; do not write a number before the engine has produced it.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00 to 0:20 | Graveyard Report: the funnel from launched to still tradable | "Coingecko's own research found most Pump.fun tokens stop trading fast. Almost every Solana backtest ignores them." |
| 0:20 to 0:45 | Strategy Lab: build an ordinary rule with an entry filter, take-profit, stop and time stop | "Here is a normal rule on \[N\] pools launched between \[dates\]." |
| 0:45 to 1:30 | Flip the Survivorship Toggle | "Same rule, same dates. Survivors only: \[result\]. The whole launch: \[result\]. That gap is the lie." |
| 1:30 to 1:55 | Break-even friction and the assumptions panel | "We don't invent slippage. This rule breaks even only below \[x\]% per side. Pool fee here is \[y\]%." |
| 1:55 to 2:25 | Pool Check on a live pool, then the Sizer | "Pools in this bucket: \[rate\] dead within \[window\], n = \[n\], interval \[low, high\]. Your size is capped at \[$\]." |
| 2:25 to 2:45 | Look-ahead tests green; Memo receipt on a Solana explorer if built | "Every run is checked for look-ahead and can be signed on Solana." |
| 2:45 to 3:00 | Repo, README, Coingecko attribution | "Backtest the launch, not the survivors." |

## Dike layer: verdict and eligibility

Add Dike's ideas as a new module inside Graveyard, in a new repo, rather than entering Dike itself.

**Why a new repo.** The track says projects must be built during the hackathon, and an existing project may enter only with a new, clearly separate feature built from 1 Dec, which the README must describe. [Dike](https://ethglobal.com/showcase/dike-zn1gm) is an ETHGlobal New Delhi 2025 entry: Solidity on Sepolia, with Pyth, Self and PyUSD. None of that is Solana or Coingecko, so entering it would put the old code next to the only parts that count. A new repo with a first commit on 12 Dec, and a "Prior work" section in the README naming Dike, keeps the entry clean.

**Code ownership.** The [repo page](https://github.com/srijan399/Dike) I read shows no contributors and no license, and the showcase lists no team. If Dike is yours, you can reuse your own code and must say so in the README. If it is not, rebuild the mechanics from the public description and copy nothing. Tell me which, and I will adjust only that line.

| Dike piece | Decision | Why |
| --- | --- | --- |
| Prediction trees: child predictions funded by the parent stake | Keep | The idea that makes Dike distinctive, and it needs data to be judged safe |
| Fixed loan of up to 60% of the initial stake | Change: compute the safe ceiling from the cohort | The showcase states 60% as a fixed figure; I saw no derivation for it |
| AMM that moves odds with trades | Keep as a paper YES/NO pool, opening odds seeded from cohort base rates | The pricing formula is not described on the pages I read |
| Liquidation when the position falls below loan plus interest; a losing parent liquidates its children | Keep, modelled in the engine | The README describes both rules but defers the math to a whitepaper that is not linked |
| Pyth feeds for price outcomes | Replace with Coingecko pool OHLCV | A pool launched hours ago is unlikely to have a Pyth feed; I did not check Pyth's coverage |
| Human validators verified through Self | Drop | Survival and collapse rules are computable from candles; a challenge window replaces the validators |
| Solidity on Sepolia, PyUSD | Drop | The track needs Solana, and the FAQ allows paper trading or devnet |

## The Dike layer: what gets built

Two tiers: a Tree Stress Test inside the Strategy Lab, which is cheap and carries the idea, and paper Survival Markets, which are bigger and come only if a gate is passed. The layer's USP: **Dike fixes the loan at 60%; Graveyard computes the safe ceiling from the launch cohort.**

**Tier 1: Tree Stress Test**

- A branching rule is replayed over the cohort in time order, with no look-ahead. A parent stake opens a position; once it is marked up, child positions open in later launches, financed by a loan of up to a fraction f of the parent stake at interest rate r.
- Equity is the marked value of open positions minus the loan and accrued interest. A tree liquidates when equity reaches a threshold, and a losing parent liquidates its children, as the Dike README describes.
- Output: liquidation rate, median and tail outcome against a flat strategy using the same capital, and the largest f at which liquidation probability stays under a limit you set, shown with n and a Wilson interval.
- It is a simulation of a financing rule, not a lending product. Report whatever the data says: 60% may prove safe, unsafe, or dependent on the pool bucket.

**Tier 2: paper Survival Markets**

Framing for the Trading track: a way to hedge a new-pool bag that cannot be shorted, by buying NO on survival.

- **Market types.** Survival: a non-anomalous trade of at least $V occurs between T+23h and T+24h. Collapse: the close at T+6h is below half the close at T+1h. V and the thresholds are editable and shown.
- **Pricing.** A constant-product YES/NO pool with opening odds seeded from the cohort rate for the pool's bucket, with n displayed. Slippage is shown on every trade.
- **Trees.** The same loan mechanics as Tier 1, with the cap defaulting to the computed ceiling.
- **Resolution.** Deterministic from Coingecko pool OHLCV and trades. The [trades endpoint](https://docs.coingecko.com/reference/pool-trades-contract-address.md) flags anomalous trades and excludes them by default. Use a volume-weighted price over a window rather than one candle, require a minimum liquidity, and open a challenge window that re-resolves from second-level candles.
- **Manipulation risk.** Thin pools can be pushed cheaply to flip a market. The measures above reduce it; they do not remove it, and the demo should say so.
- **Solana.** Wallet connect holds paper positions through signed messages. A Memo transaction on devnet at market creation and at resolution carries the hash of the rule, the data window and the outcome. A custom Anchor program is out of scope unless the team has a dedicated Solana developer.
- Paper only, no real funds, not financial advice. The FAQ allows paper trading.

**Why it wins.** Dike's testnet build could not be backtested. On the launch cohort the whole mechanism can be replayed, so Graveyard can say how often a tree like Dike's would have liquidated, with the sample size beside it.

## Amended plan with the Dike layer

The core stays first. The Dike layer starts only after a go/no-go gate on Sunday night. I assumed a team of three; I did not know your size.

| Role | Owns |
| --- | --- |
| Data | Spike, ingest, labeler, snapshot, then live Pool Check calls |
| Engine | Strategy engine, Survivorship Toggle, tests, then Tree Stress Test and the AMM functions |
| App and Solana | UI, wallet connect, Memo receipts, Markets screen, deploy, README and video |

Two people: merge Data into Engine's first day and App into the second, and do Tier 1 only unless the gate is comfortably passed. One person: core plus Tier 1 only.

| Day (IST) | Work | Gate |
| --- | --- | --- |
| Sat 12 Dec | Core spike, ingest and labeler as planned. Engine also writes a one-page spec of the tree math from the Dike README; ask the Dike authors for the whitepaper the README mentions | G1, midnight: at least 3,000 labelled pools |
| Sun 13 Dec | Strategy engine, toggle and look-ahead tests; UI shell with wallet connect; AMM pure functions with unit tests | G2, go/no-go for Tier 2: toggle returns a number, tests green, snapshot exported. If it fails, drop everything below Tier 1 |
| Mon 14 Dec | Tree Stress Test; Markets screen; Pool Check live; Memo receipts; deploy | G3: a stranger opens the live link and runs a rule and a tree |
| Tue 15 Dec | Freeze at 12:00. README with a Prior work section naming Dike and what was reused; screenshots; video; submit by 18:00 | Submission confirmed on Earn |

**Cut order if time runs short:** Wallet Mirror, Memo receipts, Markets screen, live WebSocket candles. **Never cut:** the Survivorship Toggle, the look-ahead tests and the Tree Stress Test.

**Risks**

| Risk | Mitigation |
| --- | --- |
| Two products in four days | Gate G2, and Tier 1 as the fallback layer |
| Eligibility reading of "existing project" | New repo, dated commits, Prior work section; ask in the builders Telegram if unsure |
| Dike's math is not in what I read | Ask its authors for the whitepaper, or define our own rules and say so in the README |
| Judges read markets as off-track | Lead with the hedge framing and keep the Strategy Lab and Toggle first in the demo |
| Thin-pool manipulation of resolutions | Anomaly filter, windowed price, minimum liquidity, challenge window, stated limits |
| Leverage optics | Paper only, results shown as measured, no real funds |

**Amended 3-minute demo**

| Time | On screen | Say |
| --- | --- | --- |
| 0:00 to 0:20 | Graveyard Report funnel | "Most launches stop trading fast. Almost every Solana backtest ignores them." |
| 0:20 to 1:00 | Survivorship Toggle on one rule | "Same rule, same dates. Survivors: \[result\]. Whole launch: \[result\]." |
| 1:00 to 1:15 | Break-even friction | "We don't invent slippage. Break-even is \[x\]% per side." |
| 1:15 to 2:00 | Tree Stress Test with the liquidation-vs-loan chart | "Dike fixes the loan at 60%. On \[N\] launches the ceiling at \[limit\] liquidation risk is \[f\]%." |
| 2:00 to 2:30 | Pool Check, then a paper NO position as a hedge if the Markets screen is built | "Pools like this: \[rate\], n = \[n\], interval \[low, high\]." |
| 2:30 to 2:50 | Tests green; Memo receipt on a Solana explorer if built | "Every run is checked for look-ahead and can be signed on Solana." |
| 2:50 to 3:00 | Repo, README, Coingecko attribution | "Backtest the launch, not the survivors." |

## Sources

Facts as of 12 Dec 2026. Fetched and read: [Long Tail Builder Kit](https://faint-thicket-5vqq.here.now/index.html), [Screener recipe](https://faint-thicket-5vqq.here.now/recipes/trading-screener/), [Coingecko endpoint overview](https://docs.coingecko.com/reference/endpoint-overview), [2025 MCP hackathon winners](https://www.coingecko.com/learn/mcp-hackathon-winners-2025), [wallet balances reference](https://docs.coingecko.com/reference/wallet-token-balances.md), [pool trades reference](https://docs.coingecko.com/reference/pool-trades-contract-address.md), [Crypto Briefing on the survival study](https://cryptobriefing.com/pump-fun-token-survival-rate-study/).

Seen in search results only: [API access form](https://tally.so/r/4arjxO), [pool OHLCV reference](https://docs.coingecko.com/reference/pool-ohlcv-contract-address), [megafilter guide](https://www.coingecko.com/learn/megafilter-endpoint), [top holders changelog](https://docs.coingecko.com/changelog/onchain-token-top-holder-address), [Gauntlet methodology](https://medium.com/gauntlet-networks/gauntlets-model-methodology-ea150ff0bafd), [Man Group](https://www.man.com/insights/limitations-liquidity-risk-frameworks), [arXiv survival analysis](https://arxiv.org/abs/2607.02823), [ExitGuard](https://glama.ai/mcp/servers/kkwrg6ick9), [low-cap backtesting write-up](https://ketchupjl.github.io/backtesting).

The 4.55% and 68.67% survival figures come from a news report of a Coingecko study; the original report was not linked there and I did not find it.

Dike material, fetched and read: [showcase page](https://ethglobal.com/showcase/dike-zn1gm) and [repository page](https://github.com/srijan399/Dike). Both are stored copies, and the repository page did not show its contract files.
