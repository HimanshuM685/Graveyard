# Graveyard

Backtest the launch, not the survivors. A Solana launch-cohort risk engine built for the Coingecko Long Tail hackathon.

- **Report**: every launched pool, outcome-labelled (alive/faded/collapsed/dead), each rate with n and a 95% Wilson interval.
- **Strategy Lab**: rules replayed on minute candles with pool fee, friction and a volume participation cap on exits. The **Survivorship Toggle** runs the same rule on survivors vs the whole launch.
- **Tree Stress Test**: Dike-style financed position trees; computes the safe loan ceiling from the cohort instead of a fixed 60%.
- **Pool Check + Sizer**: launch-time buckets, peer base rates, largest safe size.

## Run
```
pnpm install
cp .env.example .env        # add CG_API_KEY (Analyst)
pnpm spike                  # verify dead-pool history is reachable
pnpm ingest 4 10 3000       # pools launched 4-10 days ago
pnpm snapshot               # data/snapshot.json for the app
pnpm dev                    # without a snapshot the app runs on a labelled SYNTHETIC sample
pnpm test
```

## How Coingecko API is used
Megafilter enumerates Solana pools by creation-hour slice; pool OHLCV (minute, hour) drives outcome labels and replays. Attribution in the footer. Only the app's derived results are served; `data/` is gitignored (access terms bar redistributing raw data).

## How Solana is used
Solana pool data via Coingecko onchain endpoints. Wallet connect and Memo receipts: not built yet.

## Assumptions
Flat 0.25% pool fee (`FEE_PCT`); tree math is our reading of Dike's README; unsold exit remainder valued at 0. Paper simulation, not financial advice.

## Prior work
Dike (ETHGlobal New Delhi 2025) inspired the tree mechanic. This repo's first commit is 12 Dec 2026, built for this hackathon.
