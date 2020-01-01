# Collateral lanes over LayerZero

A collateral token moves between its source chain and Reya through a pair of LayerZero's stock Console contracts: a
lockbox (`OFTLockUnlock`) on the source chain and an OFT (`OFTBurnMint`) on Reya. A lane is one source chain of a
token. These cannonfiles deploy and set up the lanes. They replace the setup commands of the Foundry scripts in
[`packages/collateral-oft`](../../../collateral-oft/README.md), which keeps the contracts' build and the tools.

[`docs/collateral-oft-cannon.md`](../../../../docs/collateral-oft-cannon.md) has the design, the stages, the rehearsal
and what is not done. This file is the map.

| Path                                       | What it is                                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `packages.toml`                            | The two packages every lane clones. Pinned in `../omnibus/collateral_oft.lock.json`       |
| `abis.toml`                                | ABI fragments for calls on contracts that are not part of a package                       |
| `<environment>/chains.toml`                | Per chain: LayerZero's contracts, confirmations, verifiers, admin and role holders        |
| `<environment>/lanes.toml`                 | Per token and lane: tokens, salt, enforced gas and limits                                 |
| `<environment>/stages.toml`                | The packages a later stage reads an earlier one from, and the order of the stages         |
| `<environment>/addresses.json`             | Every contract's address, for review. Checked against the pinned build                    |
| `<environment>/open_lanes.json`            | The lanes whose peers are set, each with the contracts and wiring it was opened with      |
| `<environment>/limit_revisions.json`       | Per lane end, every set of limits it has had. Rendered and read back, never edited        |
| `<environment>/handover_lanes.json`        | Mainnet: the lanes the handover covers, and the stage each is at                          |
| `<environment>/deployer_transactions.json` | Mainnet: every send of the deployer, with its transactions. The history check counts them |
| `<environment>/<chain>/`                   | The cannonfiles of one chain. Rendered, never edited by hand                              |

In a chain's folder:

| File                | Package                          | What it does                                                    |
| ------------------- | -------------------------------- | --------------------------------------------------------------- |
| `lanes.toml`        | `reya[-devnet]-collateral-lanes` | Deploys each contract, wires it, grants its roles, sets limits  |
| `peers.toml`        | `reya[-devnet]-collateral-peers` | Sets each contract's peer, which opens the lane                 |
| `token_rights.toml` | included by the omnibus (Reya)   | Puts each OFT on its token's mint and burn lists                |
| `retired_ofts.toml` | included by the omnibus (Reya)   | Takes the OFT a lane ran on before off the Periphery and tokens |
| `handover.toml`     | `reya-collateral-handover`       | Mainnet: the deployer hands every power to the chain's multisig |
| `accept.toml`       | `reya-collateral-accept`         | Mainnet, source chains: the multisig accepts                    |
| `accept_steps.toml` | included by the omnibus (Reya)   | Mainnet: the Reya Safe accepts, in the omnibus's transaction    |

Mainnet's handover goes lane by lane. `handover.toml` and a source chain's acceptance hold the lanes that
`handover_lanes.json` names and does not have at `complete`, and a chain with none has neither. The Reya Safe's
`accept_steps.toml` holds a lane from its stage `acceptance` on, and `token_rights.toml` from `rights` on.
`docs/collateral-oft-cannon.md` has the order, under "The handover, lane by lane".

`devnet` is live: its seven lanes were deployed and opened with these cannonfiles on 29 November 2026, in place of the
ones deployed by script (`docs/collateral-oft-cannon.md`, "The devnet run, as executed"), and all seven are listed in
`devnet/open_lanes.json`. `network` (mainnet) has its lanes and its peers since 10 December 2026. Its six
lanes are through the handover since 21 December 2026: every contract is its chain's multisig's, and each OFT can mint
and burn its token. It is rehearsed on forks through the handover and the acceptance by the multisig of each chain. Its
values were confirmed on 10 December 2026.
`packages/tests/scripts/collateral-oft-unconfirmed.json` lists the values of an environment that are not confirmed,
none today, and while it lists any for an environment the live runner refuses to send a build of it.

## Changing something

Change a value in `chains.toml` or `lanes.toml`, then render and check:

```bash
node packages/tomls/scripts/render-collateral-oft.mjs devnet --write
yarn test:collateral-oft-static
```

Once a lane's peers are set on the live chains, list it as open, and commit the file:

```bash
COLLATERAL_OFT_OPEN_LANES=usdcArbitrumSepolia,wethArbitrumSepolia yarn test:collateral-oft-static
```

From then on the static check refuses any change that would give that lane another contract, library, executor or
verifier. A change of its limits or of its enforced gas stays possible.

A change of limits adds a line to `limit_revisions.json` when it is rendered, and so does a change back to limits the
lane had before. Commit it with the settings. On a live lane the build then makes two calls for each end whose limits
changed: it brings the lane's usage up to date, and then sets the limits. A line of that file is never changed or
removed once the environment is deployed.

A change to lanes that are deployed is a new version of the lanes package, since Cannon's registry takes a version
once. Raise the version in `commons_lanes.toml`, build and publish it on every chain of the environment, and only
then move `collateralLanesRecord` in `stages.toml` to it. `docs/collateral-oft-cannon.md` has the steps under
"Changing lanes that are deployed".

An account that may mint or burn a token is written twice: in `lanes.toml`, and in
`packages/tests/scripts/collateral-oft-holders.json`. The static check reads every cannonfile under `packages/tomls`
against that file, so a new holder anywhere fails until it is added there.

A change of a token, an endpoint, an admin, a fee deposit or a salt moves that lane's addresses. The static check then
fails on `addresses.json` until it is written again and the change reviewed:

```bash
COLLATERAL_OFT_WRITE_ADDRESSES=1 yarn test:collateral-oft-static
```
