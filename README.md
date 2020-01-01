# reya-deployments

- variables follow camel case
- invoke commands follow snake case

```
yarn
RPC_KEY=... yarn reya_network:test
RPC_KEY=... yarn reya_devnet:test
```

Cannon needs `CANNON_IPFS_URL=https+ipfs://repo.usecannon.com` and a
registry settings file — see [CANNON.md](CANNON.md), which also collects the
recurring failure modes (silent step skips, registry rate limits, CREATE2
collisions between sibling clones, publishing, resuming a partial build).

## The retired Cronos environment

The Cronos environment (its omnibus, fork suite and CI job) was removed from this repository on
1 December 2026. Nothing changed on-chain: Cronos stays deployed at `reya-omnibus:1.0.148@main` on the
Reya Cronos chain (89346162, deploy CID `QmXQAbHJugfrQE4gARgnLFXnLLySq8QoV2ZXB3g1Pr6t9y`). Its last
recipe, an unexecuted `1.1.0` candidate, is in git history.

Devnet runs on the same chain and still uses Cronos contracts by address, pinned in
`packages/tomls/src/omnibus/reya_devnet.toml`:

- the tokens rUSD, USDC, wETH, wBTC, wstETH, USDe, sUSDe, deUSD, sdeUSD, REYA, sREYA and the legacy
  sRUSD, and the exchange pass;
- the receipts rSelini, rAmber, rHedge, rKeyrock and rFlow, which still price subscriptions and
  redemptions through the Cronos Core;
- the LayerZero endpoint and the Socket controllers and connectors.

The tokens and receipts are owned by `0xaE173a960084903b1d278Ff9E3A81DeD82275556`, which is also
devnet's owner (read on-chain on 1 December 2026). Leave them and the Cronos Core untouched. To change
one, add an owner step to the devnet omnibus that targets the existing address. `yarn cannon:check`
forbids devnet from changing the shared receipts, so relax that rule deliberately in the same change.

## Native Perp OB migration

Mainnet executed the native upgrade of `reya-omnibus:1.0.166` to `1.1.0` on 28 Sep 2026
(Safe nonce 507, block 244533378). Each environment's fork suite upgrades its published
baseline to the current candidate: baselines and candidates are pinned in
`packages/tests/scripts/omnibus-baselines.mjs`, and the current mainnet baseline is described in
[CANNON.md](CANNON.md#current-mainnet-baseline-18-december-2026). Devnet stays on its
existing native deployment. Both use the shared market configuration and native router pins,
except where devnet runs a router ahead (see CANNON.md, "Clone-source pinning").
Token, receipt, custody and proxy identities are preserved. Mainnet's migration and
candidates preserve the live trading flags.

The ordinary environment commands run native execution and retain required
receipt/collateral coverage.

`yarn reya_network:perpob:test` additionally checks migration preservation at
mainnet block `240431867`, after the published receipt batch. Its terminal variant,
`yarn reya_network:perpob:terminal:test`, synthetically closes the 44 noncohort
markets with OI and locks all 70 markets outside ETH/BTC/SOL/XRP/HYPE.
These historical rehearsals record `release_acceptance=false`.

`yarn test:perpob-static` runs graph, runner, evidence and disposable-chain helper
regressions.

The environment suites read the chain in bulk. Anvil alone fetches a fork's storage one slot at a
time, which took most of an hour in CI. `packages/tests/scripts/fork-read-ahead.mjs` keeps the list
of slots the last run asked for (never their values), reads them at the new run's own fork block in
a few calls, and passes everything else on to the chain. The list lives in
`~/.cache/reya-fork-slots`, or in the Actions cache in CI. Deleting it is always safe: the next run
is slow and writes a new one.

Once a proposal is staged on usecannon.com, `RPC_KEY=... yarn test:payload-rehearsal` executes the
EXACT staged Safe transaction on a disposable mainnet fork with the real owner threshold and checks the
result (readback, negative cases, production-actor flows, carried-holder continuity, delayed resume with
liquidations). See
[docs/payload-rehearsal.md](docs/payload-rehearsal.md). After `yarn build`, run
`node packages/tests/scripts/verify-perpob-artifacts.mjs` for published package/CID,
Cannon tuple and compiled interface checks. See the [review guide](docs/pr542-merge-readiness.md) for scope, coverage and gates,
and the [funding evidence](docs/pr542-legacy-funding-gap.md) for the transfer and
bootstrap reconciliation. Earlier reports are [archived](docs/archive/pr542/README.md).

### Crypto market launches and relaunches

Review minimum order size, base spacing and price ticks against current peer venues
in both base units and USD terms before choosing launch parameters. Distinguish
fixed quantities from minimum-notional rules and fixed ticks from dynamic precision.
Keep the intended devnet/mainnet values aligned and rehearse the same order grids.
See the [sizing review checklist](docs/releases/crypto-preopen-bnb-doge-aave.md#required-review-for-future-crypto-launches-and-relaunches).
The second cohort (LINK, UNI, SUI, NEAR, ENA, PUMP) records its peer comparison and cap
rationale in [its release guide](docs/releases/crypto-preopen-link-uni-near-ena-pump-sui.md).
