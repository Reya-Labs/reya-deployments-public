# Working with Cannon

Field notes for this repo. Every entry below cost real debugging time at least
once — most of them present as something other than what they are.

## Current mainnet baseline (21 December 2026)

The latest completed mainnet release is **1.1.24**, built from completed **1.1.23** (below): four changes in one
Safe transaction, forty-four owner calls and no deployment. It was candidate 1.1.23 until the rotation took that
version.

The other five collateral lanes over LayerZero opened (RET-378): USDC from Arbitrum, and WETH, WBTC,
wstETH and sUSDe from Ethereum. Devnet's lanes are not changed. See
[scope, fees, checks and acceptance](docs/releases/other-lanes-rights-and-periphery.md).

- **The rights.** Each OFT went on the `mint` and `burn` lists of its token, next to the Socket
  controller, as 1.1.20 did for USDe. Ten calls.
- **The Periphery took the lanes.** Each OFT was allowed, became the route for its token and the chain at
  the other end, and got a maximum native fee (0.005 ETH) and a withdraw fee (3 USDC, 0.00185 WETH,
  0.000056 WBTC, 0.0015 wstETH, 2.4 sUSDe), as 1.1.21 did for USDe. Twenty calls.

ETH and BTC at 50x, from 25x and 40x: a new risk block for each market (216 and 217), with the entry 0.000237.
Four calls. Devnet got the same with its 1.1.30 (below). See
[values, effect and what follows the execution](docs/releases/eth-btc-50x-leverage.md).

Core's withdrawal limits, each the share of a token's balance in Core that may leave in three hours: rUSD
from 20% to 5%, WETH and WBTC from 25% to 20%, sUSDe from no limit to 1%, and deUSD and sdeUSD from no
limit to 0%, which froze them. Six calls. Devnet keeps its own. See
[values, effect and tests](docs/releases/core-withdrawal-limits.md).

The open-interest caps of four stocks, doubled: MSFT from 490 to 980, GOOGL from 1,460 to 2,920, AMZN from
2,000 to 4,000 and TSLA from 700 to 1,400. Each market's existing `setMarketConfiguration` step ran again
with the new cap. Four calls. Devnet doubled its own in 1.1.30 (below). See
[values, effect and what follows the execution](docs/releases/rwa-oi-caps-doubling-dec-2026.md).

The Cannon website built it from public mirror commit `c8be5f39` (the mirror of `main` at
`7b5c314d`, #625). Safe nonce 555 executed it on 21 December 2026 at 11:08:50 UTC (block 258058514,
transaction `0x86ff5afed7a05c4d012e8606fc4f8c152a3ea7113fba80d720c6ad7924e88685`, 2,896,563 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 11:15:45 UTC (block
161126484, transaction `0x83243de3c8a81debe2835478f1dfbb6fee9e7277d4bcb02ddd1b851d38863e27`);
`1.1.24` and `latest` resolve to CID **`QmNNAwpTSiP7qrd12QcDTJ9CzQB5qaW92k7aQrh7RMp7RH`**, the deployment
the Safe transaction recorded. Before the publish, each of the forty-four executed calls was matched to
one invoke step of that artifact (target, function and arguments, rendered and encoded as Cannon does),
with none missing or extra. Against 1.1.23 the artifact adds thirty steps (the lanes' calls), removes none
and changes twenty-three (fourteen calls that ran again with new values and nine blocks of settings), and
deploys nothing: 2,877 steps, and all 189 contract addresses are preserved. The configuration was read
back on mainnet after execution (block 258060135) and equals the state the review's fork rehearsal of
the same transaction reached: the five lanes on the Periphery and on their tokens' lists, risk blocks 216
and 217, the four caps and Core's six limits.

Published baselines and candidate versions are pinned in `packages/tests/scripts/omnibus-baselines.mjs`.
The mainnet candidate is 1.1.25 (below), not executed. Bump the candidate before another mainnet
change.
The versioned release notes below describe historical rehearsals, not the current baseline.

## Mainnet candidate 1.1.25 (26 December 2026)

Two changes on top of completed 1.1.24 (above), in one Safe transaction: seventeen owner calls, after five
deployments from the deployer. **Not executed.** What must be live first, the staging and the rehearsal are in
[the release's note](docs/releases/mainnet-1.1.25.md).

**The orders gateway goes from router 1.1.5 to 1.1.6** (network #772): stops signed for a part of the
position, perp limits with a trigger price, and a TWAP order type. Five deployments and one `upgradeTo`. The
matching engine on mainnet must refuse a trigger price on a limit order before this executes (reya-chain
#637). The shared router pin moved, so devnet dropped its own.

**Socket's controllers leave the `mint` and `burn` lists** of the eight tokens they bridged (RET-378): USDC,
WETH, WBTC, wstETH, USDe, sUSDe, deUSD and sdeUSD. Sixteen calls, permissions only: one
`removeFromFeatureFlagAllowlist` per token and list. See [scope, checks and what follows the execution](docs/releases/socket-mint-burn-rights-removal.md).

- **The six tokens with a LayerZero lane** keep that lane's OFT on both lists, alone.
- **deUSD and sdeUSD** have no lane, so their lists hold nobody: neither can be minted or burnt on Reya
  until the Safe names an account.
- **Nothing else about the tokens moves.** The four pausers stay deniers of both rights, and each grant step
  stays in the graph with its setting. No market or Periphery setting changes.

On 22 December 2026 every Socket route counter on Reya read zero, so a withdrawal over Socket already
reverted. USDT, DAI and mF-ONE never gave their controller a right.

## Previous mainnet release 1.1.23 (18 December 2026)

Mainnet **1.1.23** was built from completed **1.1.22** (below): the rotation
of production's four API executor wallets. Twenty owner calls, permissions only, and no deployment.
Devnet is not changed. See [scope, order with the pods and record](docs/releases/api-executor-rotation.md).

- **The four old wallets left every allowlist that named them:** `custom_leverage` on the OrdersGateway,
  `subSecondExecutors` on the OracleAdapters, and `configureSpread` and `configureDepth` on the
  PassivePerp. Sixteen calls. They hold no right on any contract.
- **The four new wallets, one per pod, went on `custom_leverage`** and on nothing else. Four calls.

Merged as #626. Safe nonce 554 executed it on 18 December 2026 at 20:46:30 UTC (block 257632848,
transaction `0xb21499238d063d7ad0a89a01719c90074855c7652483c5c6a960d330fa27504e`, 1,312,342 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 20:50:37 UTC (block
161014130, transaction `0x9997ab70ac8c53f04a6e6082e7b8af35e9e04d651adfac5fca2c933283c22989`);
`1.1.23` resolves to CID **`QmWAeP4hiuNNxNVZ5yVu9v4UJgb4NoUFLFGrB5eocMMfnJ`**, the deployment
the Safe transaction recorded (`latest` moved to 1.1.24 on 21 December). Against 1.1.22 the artifact adds
twenty-one steps (the twenty calls and the block of the four new settings), removes none and changes none,
and deploys nothing. The four lists were read back on mainnet on 19 December 2026 (block 257754605).

## Previous mainnet release 1.1.22 (16 December 2026)

Mainnet **1.1.22** was built from completed **1.1.21** (below): two
changes in one Safe transaction, fifteen owner calls and no deployment. Devnet is not changed. The
order of the calls, what the parts do to each other, the rehearsal and the record are in
[the release's note](docs/releases/mainnet-1.1.22.md).

- **The other five collateral lanes over LayerZero, the acceptance** (RET-378). The Safe accepted the
  admin role and the proxy admin of the USDC, WETH, WBTC, wstETH and sUSDe OFTs, which the lanes'
  deployer handed to it the same day. Ten calls. The five OFTs got no right in it. See
  [scope, order and acceptance](docs/releases/other-lanes-oft-acceptance.md).
- **REYA in margin pool 1 at zero margin value.** A constant oracle node that answers 0, pool 1's
  collateral limit raised from 14 to 15 beside the market limit of 99, and `setCollateralConfig` for
  REYA with cap 0 and that node. No auto-exchange access step. The REYA/rUSD spot market (12) has tick
  0.000001 rUSD, step 1 REYA and minimum order 100 REYA, and REYA's withdraw fee to Ethereum went from
  1 REYA to 250 REYA on the Periphery. Five calls. See
  [scope, tests, gas and what cannot be undone](docs/releases/reya-pool-listing.md).

REYA's row cannot be removed, so every later mainnet release carries 15 collaterals for pool 1.

The Cannon website built it from public mirror commit `795f143e` (the mirror of `main` at
`e56c577f`, #624). Safe nonce 538 executed it on 16 December 2026 at 17:53:52 UTC (block 257286755,
transaction `0xd06292a0d5d66acc82efc2fa1b17cacf75fafb55ccac5e6e23c6d66530f559f7`, 2,207,047 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 18:31:31 UTC (block
160923557, transaction `0x65321bae77c8b8b8d6185e5f885fd21e1a864cd01c292d1c2152a7d822661934`);
`1.1.22` resolves to CID **`QmWPppygS6Pg5BXv51UXXdhMGejpAxiRtdeX3RbvjJfTyt`**, the deployment
the Safe transaction recorded (`latest` moved to 1.1.23 on 18 December). Against 1.1.21 the artifact adds twelve steps, removes none and
changes three, and deploys nothing. The configuration was read back on mainnet after execution.

## Previous mainnet release 1.1.21 (15 December 2026)

Mainnet **1.1.21** was built from completed **1.1.20** (below): USDe over
LayerZero (RET-378), the Periphery took the lane. It upgraded the Periphery from
`reya-periphery:1.1.3@router` to `1.1.5@router` (network #771, the router devnet runs since 26
November 2026), then allowed the USDe OFT, made it the route for USDe and Ethereum, and set its
maximum native fee (0.005 ETH) and its withdraw fee (3 USDe). REYA, which is its own OFT, got the
maximum its withdrawals need from 1.1.5 on (0.005 ETH), in the same Safe transaction as the upgrade:
without it they would have stopped. Eight contracts that the deployer deployed beforehand (the router
and seven modules), then six owner calls; no market or Core change, and no other lane. The contracts
take a deposit of USDe into an account from Ethereum and a withdrawal from one to Ethereum; the
API and the app did not offer it at that point. The shared Periphery pin and lock entry moved to 1.1.5, so
devnet's own pin of the same version was removed; devnet's omnibus resolves to the same definition as
before. See [scope, acceptance, record and what is open](docs/releases/usde-over-layerzero-periphery.md).

The Cannon website built it from public mirror commit `ca2353f2` (the mirror of `main` at
`5dfa2d0f`, #612). Safe nonce 537 executed it on 15 December 2026 at 19:58:53 UTC (block 257138408,
transaction `0xc6257079cf971f28d834858f7d9205bc4e4af5f0de1083a9a11a2fb037b9becf`, 979,012 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 20:02:27 UTC (block
160883085, transaction `0x9a22d3a63901426d0ec25b8d83e178dff2a7e7318794509672b4ba6b651c3f8e`);
`1.1.21` resolves to CID **`Qmasn2zDPekw8NYtR4dxZP4BZDR4FRcTH6Xr2kwdQBtq7s`**, the deployment
the Safe transaction recorded (`latest` moved to 1.1.22 on 16 December). Against 1.1.20 the artifact adds seven steps (five calls and two blocks
of settings), removes none and changes three (the upgrade call, the Periphery's router clone and the
block of router pins): 2,814 steps, and all 30 contract addresses are preserved. The configuration was
read back on mainnet after execution.

## Previous mainnet release 1.1.20 (15 December 2026)

Mainnet **1.1.20** was built from completed **1.1.19** (below): four
changes in one Safe transaction, 69 owner calls, after the deployer deployed custom leverage's 40
contracts. The Periphery was not in it and stayed at 1.1.3. Devnet is not changed. The order of the
calls, what the parts do to each other, the rehearsal and the record are in
[the release's note](docs/releases/mainnet-1.1.20.md).

- **The pausers can deny `mint` and `burn`** (RET-384, decision 2). The four pausers are deniers of
  the two flags on the eight tokens that Socket bridges: USDC, WETH, WBTC, wstETH, USDe and sUSDe,
  which get a LayerZero lane, and deUSD and sdeUSD, which stay on Socket alone. They were deniers of
  `global` on each already. Sixteen `setDeniers` calls. Nothing is paused. See
  [scope, what a deny does and acceptance](docs/releases/collateral-token-mint-burn-pausers.md).
- **USDe over LayerZero, the rights** (RET-378). The USDe OFT is on USDe's `mint` and `burn` lists,
  next to the Socket controller, which opens the lane between a wallet on Ethereum and a wallet on
  Reya. Two `addToFeatureFlagAllowlist` calls. No other lane. See
  [scope, order and acceptance](docs/releases/usde-oft-rights.md).
- **Custom leverage** (reya-network #770). Core 1.1.7, the passive-perp instrument 1.1.5 and the
  orders gateway 1.1.5, the artifacts devnet has run since 1.1.27. Three `upgradeTo`, then five
  `addToFeatureFlagAllowlist` that opened `custom_leverage` on the orders gateway to the wallets of
  production's four API executor pods and staging's one, never `allowAll`. See
  [scope, relayers, rollback and acceptance](docs/releases/custom-leverage-mainnet.md).
- **The alt batch**, as devnet completed it in 1.1.28. kPEPE (18), ADA (26) and LTC (38), closed
  since September 2026, are relaunched at 10x, 10x and 15x, each through a new 1x1 risk block, with
  their closure denial cleared; VVV and STRK are new markets 98 and 99 at 5x, and CP1's market limit
  went 97 -> 99. 43 calls. See
  [scope, sequencing and checks](docs/releases/mainnet-alt-batch.md).

The alt batch ran after the three upgrades, so Core 1.1.7 listed the two markets and set the five
risk blocks: Core and the instrument cannot go back to 1.1.6 and 1.1.4.

The Cannon website built it from public mirror commit `571b15f9` (the mirror of `main` at
`e522eb7b`, #618). Safe nonce 536 executed it on 15 December 2026 at 13:09:32 UTC (block 257092134,
transaction `0xd18c21af5517457aa5812e1dd5b089985c970b1bc791ec459c50faf727b17bce`, 8,412,078 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 13:13:51 UTC (block
160870827, transaction `0xd83f9e6be9caaab6441f75a189b9470407367e7387b888fc7e554d95ac666f17`);
`1.1.20` resolves to CID **`QmdHKfTXrYgTZ15zBCkMryEvVUiotN89CXhobGvzaEqDxf`**, the deployment
the Safe transaction recorded (`latest` moved to 1.1.21 the same evening). Against 1.1.19 the
artifact adds 62 steps (56 calls and six blocks of settings), removes none and changes 21 (13 calls,
five blocks of settings and the three router clones): 2,807 steps, and all 30 contract addresses are
preserved. The configuration was read back on mainnet after execution.

## Previous mainnet release 1.1.19 (14 December 2026)

Mainnet **1.1.19** was built from completed **1.1.18** (below). It is
the acceptance of USDe's LayerZero lane (RET-378): the Safe accepted the admin role and the proxy
admin of the USDe OFT, which the lanes' deployer handed to it on 13 December 2026. Two owner calls;
no token, router, market or Periphery change, and no other lane. The OFT got no right in it: 1.1.20
(above) gave it `mint` and `burn` on USDe. Devnet is not changed.
See [scope, order and record](docs/releases/usde-oft-acceptance.md).

The Cannon website built it from public mirror commit `650dcb3d` (the mirror of `main` at
`de792527`, #617). Safe nonce 535 executed it on 14 December 2026 at 19:06:33 UTC (block 256976089,
transaction `0x1002f0dd91905c60012a402d3902918c2417603f3bf5c51ec066b99ee355d3ca`, 427,491 gas,
`ExecutionSuccess`). A first proposal of the same two calls, at Safe nonce 534, ran out of gas that
morning and changed nothing but the nonce (see the record). It was published to the Optimism
registry the same day at 19:11:15 UTC (block 160838349, transaction
`0xfc915995cd354450e3454a47393747eede010573f0ff72493baa193ce6e323ca`); `1.1.19`
resolves to CID **`QmcDor53spb5Y9xL5DE9wFE5NYYkwp8nJfjg79ZJQbE5nQ`**, the deployment the Safe
transaction recorded (`latest` moved to 1.1.20 on 15 December). Against 1.1.18 the artifact adds eight steps (the two owner calls, the pull
of the lanes' record and five blocks of settings) and changes none: 2,745 steps, and all 30
contract addresses are preserved. Who holds the OFT was read back on mainnet after execution.

The build pulls `reya-collateral-lanes:1.0.0@main` for chain 1729. That record was published to the
Optimism registry on 13 December 2026 at 14:35:59 UTC (block 160786891, transaction
`0xcf90ddb9d86a9422a581c9307026f8cc7a9e417cc1b4f618a727c84cce91404f`): `1.0.0` and `latest` resolve
to CID **`QmSErngXNZHbZKw2qJE8gtowKkf9npmxcg1nS59SNQ1FdS`**, the record of the lanes' deployment of
10 December.

## Previous mainnet release 1.1.18 (11 December 2026)

Mainnet **1.1.18** was built from completed **1.1.17** (below). It is
the sender lock (PRO-1168, step 0): it removed the 14 other members of the OrdersGateway
`conditional_orders` allowlist, so the ME broadcaster is the only address that can send fills, and
set the four pausers as deniers on `conditional_orders` (OrdersGateway) and on `oraclePublishers`
and `oraclePushers` (PassivePerp). Seventeen owner calls; no router, market or collateral change,
and devnet is not changed.
See [scope, pause behaviour and record](docs/releases/sender-lock.md).

The Cannon website built it from public mirror commit `08727419` (the mirror of `main` at
`d1f1b59e`, #602). Safe nonce 533 executed it on 11 December 2026 at 12:56:23 UTC (block 256482960,
transaction `0x29284b6369567e2086fa6eb94241ad65918d1ebf092c9ac14f82a5fe32939cb7`, 759,714 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 14:03:51 UTC
(block 160699527, transaction `0x6ddd32b6eb6c442537f31d2f854a1ae03e9c7969cc42da9336c962ed1f2e2bea`);
`1.1.18` resolves to CID **`QmXvnmLFigz4bvAt6MqgJpV15zhmYwf2Ucr2jbgotpc6hF`**, the
deployment the Safe transaction recorded (`latest` moved to 1.1.19 on 14 December). Against 1.1.17 the artifact adds the 17 new steps and
changes none, and no setting changes: 2,737 steps, and all 30 contract addresses are preserved. The
allowlist and the deniers of the three flags were read back on mainnet after execution.

## Previous mainnet release 1.1.17 (8 December 2026)

Mainnet **1.1.17** was built from completed **1.1.16** (below). It set
auto-exchange access per collateral: 24 owner calls; devnet is not changed. Closed to every caller:
sUSDe, deUSD, sdeUSD, rSelini, rAmber, rHedge, rKeyrock and rFlow. wETH, wBTC, wstETH and USDe admit
only `ae_liquidator1` and `ae_liquidator3`, and wETH and wBTC also admit `ae_liquidator4`
(`core/configs/auto_exchange_access.toml`); `ae_liquidator2` left the srUSD pool path, and srUSD's
Core flag still admits only the passive pool. The sUSDe auto-exchange discount went from 0.5% to 0%.
CP1's auto-exchange triggers did not change.
See [scope and record](docs/releases/auto-exchange-access.md).

The Cannon website built it from public mirror commit `483f096e` (the mirror of `main` at
`04e0229d`, #601). Safe nonce 532 executed it on 8 December 2026 at 14:58:33 UTC (block 256027882,
transaction `0x9bd7ae55142944a5f1bf3d2734575a14e47358fae6b8599ac12e8fa4d5abf53d`, 1,173,638 gas,
`ExecutionSuccess`). It was published to the Optimism registry the same day at 16:01:09 UTC
(block 160573446, transaction `0xfd47607052c1d58d6f488aff1ee9c27b82e504804b70ef9cca72b3634c10fb63`);
`1.1.17` resolves to CID **`Qmeui3Hi3h7ajteDhgF53TLLuaTLLENDiuYD5xMpPaNDnC`**, the
deployment the Safe transaction recorded (`latest` moved to 1.1.18 on 11 December). Against 1.1.16 the artifact adds the 22 new steps and
changes four, with two settings changed (the sUSDe discount and the new `ae_liquidator4`): 2,720
steps, and all 30 contract addresses are preserved. The flags and the sUSDe collateral config were
read back on mainnet after execution.

## Previous mainnet release 1.1.16 (25 November 2026)

Mainnet **1.1.16** was built from completed **1.1.15** (below). It
doubled the open-interest caps of nine equity markets as a stopgap: AAPL (78) 1,300 -> 2,600,
GOOGL (80) 730 -> 1,460, AMZN (81) 1,000 -> 2,000, NVDA (82) 2,300 -> 4,600, SPY (85) 580 -> 1,160,
QQQ (86) 790 -> 1,580, INTC (91) 2,600 -> 5,200, MSTR (94) 1,700 -> 3,400 and ANT (97)
2,500 -> 5,000. Nine `setMarketConfiguration` calls; every other market is preserved and devnet is
not changed.
See [scope, model comparison and record](docs/releases/rwa-oi-caps-doubling-nov-2026.md).

The Cannon website built it from public mirror commit `1df8330c` (the mirror of `main` at
`99142d1f`, #591). Safe nonce 529 executed it on 25 November 2026 at 15:45:47 UTC (block 253942479,
transaction `0xa296bffdecb06b068bdca441f05f4fc1e46f3784fdccee4edef11c73ef081093`, 1,043,253
gas, `ExecutionSuccess`). It was published to the Optimism registry the same day at 15:48:07 UTC
(block 160011455, transaction `0x9422b9dbb0f00c85d590e272f700c7ac64d23dc5fc55fe3c7741f763c110e69c`); `1.1.16`
resolves to CID **`QmYSvgFfMDNWvhjeb85TH1Q2Xuu9K8VR8oJzty5dVzwxPF`**, the deployment the Safe
transaction recorded (`latest` moved to 1.1.17 on 8 December). Against 1.1.15 the artifact changes the nine cap settings and their nine
steps: 2,698 steps, and all 30 contract addresses are preserved. The nine caps were read back on
mainnet after execution. The matching engine loads caps at startup, so its restart and the API's
`oiCap` are separate.

## Previous mainnet release 1.1.15 (18 November 2026)

Mainnet **1.1.15** was built from completed **1.1.14** (below). It
registered RWA market 97 ANT (Anthropic common stock) at 5x with a 2,500 ANT cap and a direct
`ANTUSDC_MK` Stork mark node, and raised CP1's market limit from 96 to 97: 14 owner calls. Devnet
ran it first as **1.1.20** (see the devnet section).
See [scope, execution and read-back](docs/releases/rwa-mainnet-ant.md).

The Cannon website built it from public mirror commit `85962205` (the mirror of `main` at
`5e2bf69f`, #588). The exact staged transaction was rehearsed on a mainnet fork with the real
3-of-5 threshold before signing. Safe nonce 528 executed it on 18 November 2026 at 14:16:03 UTC
(block 252810866, transaction `0x3d3ebca281c50e1601ff58bb003a3297935fdd1e63db262803d1103d3c17e3b6`, 2,815,742
gas, `ExecutionSuccess`). It was published to the Optimism registry the same day at 14:18:23 UTC
(block 159706363, transaction `0x43951605d8c257f7f5654f5eb34fb5809b5fd5c4a6d22d40f802fbfcc6de78db`); `1.1.15`
resolves to CID **`Qma1Bk2ErchcG1t6svRNkPiCuDdLBhuz81o98nUHehN7LP`**, the deployment the Safe
transaction recorded (`latest` moved to 1.1.16 on 25 November). Against 1.1.14 the artifact adds the 15 ANT steps (13 calls, 2 settings) and
changes three (CP1's market limit, its setting and the Stork settings): 2,698 steps, and all 30
contract addresses are preserved. Mainnet had no `ANTUSDC_MK` price at publication; API/UI
activation remains separate.

## Previous mainnet release 1.1.14 (15 November 2026)

Mainnet **1.1.14** was built from completed **1.1.13** (below). It
halved the passive pool fee share: `pool1RusdRebateUnscaled` 0.2 -> 0.1, one
`setGlobalFeeParameters` call that rewrote every other field of the struct with its current value.
See [scope and acceptance](docs/releases/pool-fee-share-10.md).

The Cannon website built it from public mirror commit `b17d9912` (the mirror of `main` at
`af949dfa`, #584). Safe nonce 527 executed it on 15 November 2026 at 12:23:29 UTC (block 252301182,
transaction `0xac518abcd163668e3dfcd5b9bc4c20b6cf03101ae1a73965763dac64b1b7a4ff`). It was published
to the Optimism registry on 16 November 2026 at 00:45:19 UTC (block 159595571, transaction
`0x208f8049b8172416d1e11a0d45b47a4b8ad7011faa268997404ac6d67e058b16`); `1.1.14` resolves to CID
**`Qmd6gWoz244wrNNAYgzMbgbwy3hokU5Q3SaxGcdjrB9yf4`**, the deployment the Safe transaction
recorded (`latest` moved to 1.1.15 on 18 November). Against 1.1.13 the artifact changes only the fee settings and that one step; all 2,683
steps and 30 contract addresses are preserved. Devnet completed the same change as **1.1.19**
(below).

## Historical mainnet baseline (6 November 2026)

**1.1.13**, built from completed **1.1.11** (below), carried the 1.1.12 changes and the 1.1.13 fee
ladder in one Safe transaction of 31 owner calls, so 1.1.12 was never published on its own:

- 1.1.12: RWA market 96 SKHY (#580, [scope](docs/releases/rwa-mainnet-skhy.md)), owner-only
  withdrawals (#570: Core router 1.1.6, Periphery router 1.1.3, `setWithdrawalPeriphery`), and the
  AAPL/SPY/QQQ open-interest caps (#583, [scope](docs/releases/rwa-oi-caps-aapl-spy-qqq.md)).
- 1.1.13: the RET-245 Wave 1 fee ladder (#579, [scope](docs/releases/wave1-fee-ladder.md)).

Safe nonce 525 executed it on 6 November 2026 at 10:01:26 UTC (block 250822155, transaction
`0xa288a137daf78f8a3bccbb0dd9a8ac4ba6f7ec9613989130a6d2164789952ef7`). It was published to the
Optimism registry at 10:30:35 UTC (block 159181129, transaction
`0x4477118602a2b30f72246eac6c905d94cba1cbb1c5c5fd2caaeebcb9996a2dac`); `1.1.13` resolves
to CID **`QmeF3GNgySi6xo4MYV1M3jJY7zy6nPnmLip91XUctFYfBs`**.

## Historical mainnet baseline (22 October 2026)

**1.1.11** (#569), built from executed and published **1.1.10** (#574, RWA equity batch three; see
[scope and parameters](docs/releases/rwa-mainnet-batch-three.md)), added the
LINK/UNI/SUI/NEAR/ENA/PUMP relaunch configuration and new market 95 LIT. Safe
nonce 522 executed its forty calls on 22 October 2026 at 19:52:53 UTC (block 248557528,
transaction `0xe67bbe951d4d11cba0c47e551eff0c2cd936b017d42c0a78c12d8650f69f5ab1`). It was published to the Optimism registry
at 19:56:33 UTC (block 158550108, transaction `0x578492c6da119cb78db4e5f89d11697e4e9916ba7e41a047e5e6c2da9b475bba`);
`1.1.11` resolves to CID **`QmcSGNmEBif5bK43gdsdChAHcsWjcec5Yb3FbvRRfEeNZy`**, deploy status complete.
Devnet completed the same change as **1.1.14** on 21 October 2026 (below). Calls and acceptance
are stated once, in [Cannon baseline and acceptance](docs/releases/crypto-preopen-link-uni-near-ena-pump-sui.md#cannon-baseline-and-acceptance).

## Historical mainnet candidate (8 October 2026)

BNB/DOGE/AAVE relaunch configuration built **1.1.9** from the executed and published
**1.1.8** artifact, CID `QmQrd6rifyY4Un9bJV666otxW2giUCAPbqMCeoKgxje4Jo`: three market
configurations followed by three clears of the historical `marketEnabled.denyAll` flags.
It executed as Safe 519; 1.1.10 (above) built from it. Mainnet and devnet
share the agreed order grids and caps for these three markets; devnet executed and
published them in 1.1.12 with its rSelini update. See
[scope and acceptance](docs/releases/crypto-preopen-bnb-doge-aave.md).

## The one thing to internalise

**Cannon SKIPS a failing step and still exits 0.** One failed step cascades
into every step that `depends` on it, and the build reports success. So:

- A green build is not evidence of a complete deployment. Grep the log for
  `Skipping [` — a healthy build has **zero**.
- Fork tests are the real gate. They read live chain state, so a silently
  skipped config step shows up as a failed assertion rather than as nothing.
- `packages/tests/scripts/cannon-retry.sh` wraps the devnet suite and retries
  on any skip. It is deliberately **not** applied to the mainnet
  suite — see "Partial builds are normal on mainnet" below.

## Two cannon versions, and why devnet behaves differently

`@usecannon/cli-devnet` is **not a fork**. It is an npm alias in the root
`package.json`:

```json
"@usecannon/cli":        "2.23.0",
"@usecannon/cli-devnet": "npm:@usecannon/cli@2.26.0",
```

Both are upstream `@usecannon/cli`; the repo simply installs two versions
side by side. The name makes it look like a Reya variant, which has cost
debugging time more than once — including a whole evening chasing a
"cli-devnet bug" that is really an upstream 2.23 → 2.26 change.

|                                         | network suite             | devnet suite                                                      |
| --------------------------------------- | ------------------------- | ----------------------------------------------------------------- |
| binary                                  | `@usecannon/cli` (2.23.0) | `@usecannon/cli-devnet` (2.26.0)                                  |
| rebuilding an already-published version | allowed                   | **refused** unless the package is in the machine's LOCAL registry |

**Why the split exists is not recorded.** #470 (13 May 2026) switched the
devnet script from a globally-installed `cannon` to the pinned 2.26 binary,
alongside unrelated WS-executor work; nothing in the PR explains the version
choice, and no devnet toml appears to need a 2.26-only feature. Most likely
it was simply "latest at the time" while pinning away from a global install.

### The consequence you will actually hit

2.26 added this to `build.js`:

```js
const localPackageUrl = await localOnlyResolver.getUrl(fullPackageRef, chainId);
if (!localPackageUrl.url) {
  // local cache miss only
  if (isPackageAlreadyPublished.url) {
    throw new Error('The package ${fullPackageRef} is already published ...');
  }
}
```

(The `${fullPackageRef}` is an upstream bug — single-quoted, so the error
prints the literal template rather than the package name.)

Because it fires only on a **local cache miss**, it never triggers on a
developer machine that just built the package, and always triggers on a cold
CI runner. That is why the devnet CI step can fail while the same command
passes locally.

For an already-published candidate, prime its exact version in the local
registry to satisfy this guard. For a new release, keep the candidate version
separate from the published upgrade baseline. The market/collateral mirror
was deployed as **1.1.2** on 8 September 2026. Its historical complete deploy CID was
**`QmWfs3ZzcSLwZC9beksXB5ktvkrd6icSQAjkdaw9gVr7rj`**.

The latest completed devnet release is **1.1.30** (orders gateway 1.1.6, ETH and BTC at 50x, four doubled caps; #632),
executed and published on 26 December 2026 from completed **1.1.29**. The orders gateway went from router 1.1.5 to 1.1.6
(network #772: sized stops, perp limits with a trigger price, TWAP): five deployments and one call
([scope, order and rollback](docs/releases/devnet-gateway-1.1.6.md)). ETH and BTC went to 50x, from 25x and 40x, on the new
risk blocks 111 and 112: four calls ([values, effect and what follows](docs/releases/eth-btc-50x-leverage.md)). And the
open-interest caps of four stocks doubled from devnet's own values: MSFT from 490 to 980, GOOGL from 730 to 1,460, AMZN
from 1,000 to 2,000 and TSLA from 700 to 1,400, four calls ([note](docs/releases/rwa-oi-caps-doubling-dec-2026.md)). The
run made fourteen transactions with no skipped step (owner nonces 24384 to 24397, blocks 77205532 to 77205656,
10,048,020 gas), followed by Cannon's attestation. Both `1.1.30` and `latest` resolve to CID
**`Qmaugbin2wwqen4hzLWJFWR1h8zRdta3ra8X5mLWdoj8ja`**
([publication](https://optimistic.etherscan.io/tx/0xaac476b34a64681b71ee975824a02684fff9c1aa1966d391a6523246ca7bdd7c)).
The devnet baseline pins name 1.1.30. See
[the run](docs/releases/devnet-gateway-1.1.6.md#the-run-26-december-2026).

The completed devnet release before it is **1.1.29** (test REYA: the REYA/rUSD spot market, REYA listed in margin pool 1
at zero margin value, and REYA's withdraw fee; devnet only, #604), executed and published on 15 December 2026 from
completed **1.1.28**. It created the pair as spot market 15 (tick 0.000001 rUSD, step 1 REYA, minimum order 100 REYA)
and switched it on in Core, registered a constant oracle node that answers 0, raised pool 1's collateral limit from 15
to 16 and gave REYA a pool row with cap 0 and that node, and raised test REYA's withdraw fee to Ethereum Sepolia from
1 REYA to 250 REYA. The run made seven owner calls with no skipped step and no deployment (owner nonces 23909 to
23915, blocks 75500653 to 75500697, 863,119 gas), followed by Cannon's attestation. `1.1.29` resolves
to CID **`QmSjyXwhDjBNA8bomMpsj9iArnkLhDaok8qwPyo2S1s4Zn`**
([publication](https://optimistic.etherscan.io/tx/0xb2f282a55cb958c4c963d04ae9a19f3b94caafda106e9562412a3eab8f913d13));
`latest` has moved on since. See
[scope and record](docs/releases/devnet-reyarusd-spot-market.md#the-run-15-december-2026).

The completed devnet release before that is **1.1.28** (crypto alt batch, devnet only, #608), executed and published on
10 December 2026 from completed **1.1.27**. PEPE (18), ADA (26) and LTC (38) moved to 10x, 10x and 15x with $250k caps
and new order grids, each through a new 1x1 risk block (106 to 108); VVV (100) and STRK (101) were registered at 5x
on `<ASSET>USDMARK / USDCUSD` (risk blocks 109 and 110), and CP1's market limit rose from 99 to 101. The run made 40
owner calls with no skipped step (owner nonces 23863 to 23902, blocks 74801118 to 74801412, 6,979,192 gas), followed
by Cannon's attestation. `1.1.28` resolves to CID **`QmdQ3Qh528YAqzJXH2U9zU3xFAcqSfhxMxWhCVXrrkdQyN`**
([publication](https://optimistic.etherscan.io/tx/0x6a22f855bc01f4ac4e055a6aa09c7622274ea1c4e1bbe2df2c88cd4304b10bd7));
`latest` has moved on since. See [scope and record](docs/releases/devnet-alt-batch.md).

The completed devnet release before that is **1.1.27** (custom leverage, devnet only), executed and published on 10
December 2026 from completed **1.1.26**. It upgraded Core to router 1.1.7, the passive-perp instrument to 1.1.5 and
the orders gateway to 1.1.5 under devnet-only pins (mainnet keeps the shared pins), and opened the gateway's
`custom_leverage` flag to one wallet, the API executor's, not to `allowAll`. The run made 44 transactions with no
skipped step: 40 deployments, the three upgrades and the allowlist call (owner nonces 23814 to 23857, blocks
74752138 to 74752217, 90,355,218 gas), followed by Cannon's attestation. Both `1.1.27` and `latest` resolve to CID
**`QmXt6kpm3yn7eR3N8usGbBCoSFPXYtWykDiEc17tBXUNyJ`**
([publication](https://optimistic.etherscan.io/tx/0xca5135c6dea49feb91c6fa4007b7753348d13652cb311b904e83ee5cc1682163)).
Once a version is published Cannon refuses to build it again from an older baseline, so the pins move with the
publication. See [scope and record](docs/releases/custom-leverage.md).

The completed devnet release before that is **1.1.26** (test REYA on the Periphery, devnet only), executed and published
on 1 December 2026 from completed **1.1.25**. It records three calls the devnet owner made by hand on 30 November
2026, which no release held: test REYA, which is its own OFT, allowed on the Periphery, with a withdraw fee of 1 REYA
and a maximum native fee of 0.01 ETH towards Ethereum Sepolia. The run made the same 3 owner calls with no skipped
step (owner nonces 23768 to 23770, blocks 73278344 to 73278354, 125,824 gas), followed by Cannon's attestation. The
chain already held the values, so the run changed the Periphery's two event counters and nothing else. `1.1.26`
resolves to CID **`QmNvBApTj38HsD1yw7xhCwNF3GucjzgJ2i2JDpA73moEw6`**
([publication](https://optimistic.etherscan.io/tx/0x7c17ef0b32d0ecc7b1e719449a5df3b41b41195b7e598aac6dcfd44b6afba761));
`latest` has moved on since. The published record names version 1.0.0 of the lanes package, which was the published
one when it ran. The omnibus names 1.0.1 since: built from 1.1.26 it reads the lanes package again and makes no
call. See [scope and record](docs/releases/devnet-layerzero-collateral.md#devnet-1126-test-reya-on-the-periphery).

The completed devnet release before it is **1.1.25** (XTEN 98 and VAR 99 onto the crypto reference layout, devnet
only, #594), executed and published on 29 November 2026 from completed **1.1.24**. Both markets now price from a
Stork `<ASSET>USDMARK` leaf divided by `USDCUSD`, as LIT 95 does, and XTEN's minimum order rose from 60 to 100.
The run made 10 owner calls with no skipped step (owner nonces 23739 to 23748, blocks 73175955 to 73176009,
1,346,920 gas), followed by Cannon's attestation. `1.1.25` resolves to CID
**`QmUfNoJYEKVeG6ZqTkGeamSqH895KamxwyE2TRHPDW5Wps`**
([publication](https://optimistic.etherscan.io/tx/0x2c2640f8adcdbeebd921cc5ab8e0ea3a15f0f219c453825f79c13a86ac949010));
`latest` has moved on since. See [scope and record](docs/releases/devnet-xten-var.md).

The completed devnet release before it is **1.1.24** (crypto markets 98 XTEN and 99 VAR, devnet only, the
first revision of #594), executed and published on 29 November 2026 from completed **1.1.23**. It registered
both markets at 3x, each in its own 1x1 risk block (104 and 105), on direct USDC-quoted Stork marks
(`XTENUSDC_MK`, `VARUSDC_MK`) with an XTEN minimum order of 60, and raised CP1 `maxMarkets` from 97 to 99.
The run made 27 owner calls with no skipped step (owner nonces 23711 to 23737, blocks 73171705 to 73171782,
5,862,950 gas), followed by Cannon's attestation. `1.1.24` resolves to CID
**`QmZwhokJyTj2sDbRMHRwRTxEXn5EnHn5g3gkhAgQvkp5bX`**
([publication](https://optimistic.etherscan.io/tx/0xf629db4d9edb64ab722251eb9fe55fa86bd236c5b165d6b078727e7578836787));
`latest` has moved on since.

The completed devnet release before it is **1.1.23** (the collateral OFTs Cannon deployed, devnet only),
executed and published on 29 November 2026 from completed **1.1.22**. The omnibus pulls Cannon's
record of the lanes package on this chain (`reya-devnet-collateral-lanes:1.0.0@main`) and reads the
seven OFT addresses from it. The run made 49 owner calls and no deployment, with no skipped step
(owner nonces 23652 to 23700, 3,220,960 gas), followed by Cannon's attestation: each new OFT was put
on its token's mint and burn lists, allowed on the Periphery and made its lane's route, and then each
OFT a lane ran on before was taken off the three lists. `1.1.23` resolves to CID
**`QmaQ76pYYMAWmYrnKuZQCdjf4TR1os6BfKEuzzT8K4mXuF`**
([publication](https://optimistic.etherscan.io/tx/0xf2278a302be32e429e03cdcdb9a76403bfa1660e3d1cdc61e2ce19b4d69018a4));
`latest` has moved on since. See
[scope and record](docs/releases/devnet-layerzero-collateral.md#devnet-1123-the-ofts-cannon-deployed)
and `docs/collateral-oft-cannon.md`.

The completed devnet release before it is **1.1.22** (the LayerZero flows after the review of network
#771, devnet only, #590), executed and published on 26 November 2026 from completed **1.1.21**. It
upgraded the Periphery to `reya-periphery:1.1.5@router` under the same devnet-only pin, then set the
maximum LayerZero native fee for each of the seven lanes to 0.01 ETH. Under 1.1.5 a withdrawal with
no maximum set is refused, so the seven calls belonged to the same run as the upgrade. Mainnet and
Cronos keep router 1.1.3; the router package was published to the Optimism registry the same day
(block 160057787), under `1.1.5` and `latest`. The run made 8 deployments, the upgrade and 7 owner
calls with no skipped step (owner nonces 23534 to 23549, blocks 72848023 to 72848054, 13,664,054
gas), followed by Cannon's attestation. Readback: implementation
`0xeF5E2aD33A1801b667FFaF0A9e4AC7493f9fe000`, seven maximums of 0.01 ETH each set once, and the
allowlist, routes and withdraw fees of 1.1.21 unchanged. Both `1.1.22` and `latest` resolve to CID
**`QmXfyt6gy6tBGJ3MYHzusyyHXwDLVTF8sJzG6pUuPZgK3u`**
([publication](https://optimistic.etherscan.io/tx/0x9e24102be4bb6cd1fa93107d79b26084b4fcb41d381495a2c96e5650a7807270)).
See
[scope and record](docs/releases/devnet-layerzero-collateral.md#devnet-1122-router-115-and-the-maximum-native-fee).

The previous completed devnet release is **1.1.21** (collateral over LayerZero, devnet only, #590),
executed and published on 19 November 2026 from completed **1.1.20**. It upgraded the Periphery to
`reya-periphery:1.1.4@router` under a devnet-only pin (see "Clone-source pinning"), then allowed the
seven collateral OFTs and set their withdrawal routes and fees. Mainnet and Cronos keep router 1.1.3;
the router package was published to the Optimism registry the same day (block 159761821) without
moving `latest`. The complete run made 8 deployments, the upgrade and 21 owner calls with no skipped
step (owner nonces 23480 to 23509, blocks 71952531 to 71952573, 13,926,033 gas), followed by
Cannon's attestation. A first run had stopped after 15 transactions on an RPC rate limit and saved
no record; see "Resuming a partial deployment". Readback: implementation
`0x86eb89E5f7ea7436Fc2655591B1aF6E84f2aF5eF`, exactly seven OFTs on `authorizedOFT`, each with its
route and fee. `1.1.21` resolves to CID
**`QmfUnC2xAaCqpjwEEoXNtLLxJ3mC3JdBauJYUbh57qKKTP`**
([publication](https://optimistic.etherscan.io/tx/0x4a9a766b2be137c406e72555095e042c5007225718454501d2891a3d011cfd34));
`latest` now points to 1.1.22. See [scope and record](docs/releases/devnet-layerzero-collateral.md).

The previous completed devnet release is **1.1.20** (RWA market 97 ANT, #586), executed and published
on 17 November 2026 from completed **1.1.19**: 14 successful calls, no skipped step, no fee-share
call. Readback: 5x, 2,500 ANT cap, 0.1 minimum, 0.01 step and tick, the `ANTUSDC_MK` node at 180 s,
isolated risk block 103, CP1 `maxMarkets` 97. `1.1.20` resolves to CID
**`QmZTD1b1VzDe8wY2Ycq3jtJHgxGjkYQTvL3RtmR3mXupgK`**
([publication](https://optimistic.etherscan.io/tx/0x68f2ef976525a32fbe3deb07d3dfa721e86a9b16c6233658b3f2ca5c0c39698a));
`latest` has moved on since. See [scope and parameters](docs/releases/rwa-mainnet-ant.md).

The previous completed devnet release is **1.1.19** (passive pool fee share 0.2 -> 0.1, #584), executed
and published on 16 November 2026 from completed **1.1.18**, the day after mainnet ran the same change as
1.1.14. One owner transaction (nonce 23315, block 71501948, 12:46:02 UTC, transaction
`0x9f17773277ccb9260652d89fdd3113bfb0c666245bbd27d60b1ee56acc1539a0`, 86,585 gas) called
`setGlobalFeeParameters` with every other field unchanged; nonce 23316 is Cannon's attestation of the
deployment data. The keyed endpoint finished it in one run with zero skips. Readback at block 71502053:
`(1e17, 1e17, 1e17, 0, 1e17, 1e18, 1e17, 364)`. The artifact keeps all 1,989 steps and changes only
`var.fees` and that step. Publication succeeded on Optimism at block **159617283**, transaction
[`0x3de57565afd8359a8bb7b497612d3538c208d57568d73b82f82ea4522bd07e3c`](https://optimistic.etherscan.io/tx/0x3de57565afd8359a8bb7b497612d3538c208d57568d73b82f82ea4522bd07e3c);
both `1.1.19` and `latest` resolve to CID **`QmQuWHNfVWsoi8gxb5TRD8VCqjMzKnJoJBxeZZ4gQsYEeP`**. A rebuild from it makes zero transactions.
See the [release record](docs/releases/pool-fee-share-10.md#completed-devnet-execution-and-publication).

The previous devnet release **1.1.18** (AAPL/SPY/QQQ open-interest caps, #583) was executed and
published on 5 November 2026 from completed **1.1.17**: three market configuration calls (nonces
23310-23312, blocks 70275756-70275771) set the caps to 1,300 / 580 / 790. Publication succeeded on
Optimism at block **159152267**, transaction
[`0x48bbeaeb3cab199b172fff1087e692cba4ab7a89278a30ba9d43324b20345c09`](https://optimistic.etherscan.io/tx/0x48bbeaeb3cab199b172fff1087e692cba4ab7a89278a30ba9d43324b20345c09);
`1.1.18` resolves to CID **`QmZg5CVFeLsxwSgV8AnLX19gNuy7fPDeYqqbMFXuuiBNXm`**. See the
[release record](docs/releases/rwa-oi-caps-aapl-spy-qqq.md#completed-devnet-execution-and-publication).

The previous devnet release **1.1.17** (owner-only withdrawals, #570) was executed and
published on 4 November 2026 from completed **1.1.16**. It upgraded Core to `reya-core:1.1.6@router`
and Periphery to `reya-periphery:1.1.3@router` (network #765; both routers published on 4 November
2026 without moving `latest`) and approved the devnet Periphery with `setWithdrawalPeriphery`. All 39
planned transactions succeeded (owner nonces 23267-23308, devnet blocks 70133039-70134064): 36 router
deployments, two `upgradeTo` calls and the approval. The other three nonces in that range, and nonce
23309, are Cannon's attestations of each run's deployment data.

The unkeyed Conduit endpoint rate-limited the build, so it completed over four runs. The Periphery
upgrade landed at 14:50:35 UTC (block 70133432), before Core's at 14:54:48 UTC (block 70134063), with
the approval one block later. For those 4 minutes 13 seconds Periphery withdrawals and REYA staking
would have reverted against the old Core; no transaction was sent to the Periphery in that window.
Build devnet router upgrades with a keyed endpoint so they finish in one run.

Live readback: Core reports `0xDEDbde7e82B66E499b8FC8a472a5E857be1494DE` as the withdrawal
Periphery, both proxies point at the new routers, the policy defaults off and its event sequence is
zero. A rebuild from the completed record makes zero transactions with zero skips. Publication
succeeded on Optimism at block **159102888**, transaction
[`0x81e01e5100fc9f8d1ff5f4a803e0d24cedd5bad03f6a3368108c9fb21e518c86`](https://optimistic.etherscan.io/tx/0x81e01e5100fc9f8d1ff5f4a803e0d24cedd5bad03f6a3368108c9fb21e518c86);
`1.1.17` resolves to CID **`QmPfR6fhUYM1cVkwTSomCgd7SyGVoAPa15yDg2iRSCnC6b`**.

The previous devnet release **1.1.16** (SKHY, #580) was executed and published on
4 November 2026 from completed **1.1.15**. Fourteen owner transactions (blocks
70114589-70114738, nonces 23250-23263) registered market 96 SKHY with 7x leverage,
a 1,700 SKHY cap and a direct `SKHYUSDC_MK` node at 180-second freshness, and raised
CP1 `maxMarkets` from 95 to 96. There were no skipped operations. Live readback verified
all 96 market configurations, preserved all 95 existing market configurations and 12 fee tiers,
and confirmed SKHY's isolated risk block. All 41 imported addresses and 113 historical
creation/initialization records were preserved.

Publication succeeded on Optimism at block **159097635**, transaction
[`0x1d4ed381b8db362a3f66ee21005d6182644911bc254898d42e575bf6d0841a95`](https://optimistic.etherscan.io/tx/0x1d4ed381b8db362a3f66ee21005d6182644911bc254898d42e575bf6d0841a95).
Both `1.1.16` and `latest` independently resolve to complete deploy CID
**`QmaEBxUcvxQrGTe9Z4UhBLWH8Vm2SKehjqd1HsQEZpoP1S`**. The source candidate remains
1.1.16 for unchanged rebuilds; bump it before another devnet change. A fresh fork rebuild
from the published 1.1.16 artifact at block 70115516 made zero transactions, used zero gas,
skipped zero operations and preserved all transaction records. See the
[release record](docs/releases/rwa-mainnet-skhy.md#devnet-execution-and-publication-4-november-2026).

The previous devnet release **1.1.15** (RET-245 Wave 1 fee ladder, #579) was executed on
3 November 2026 from completed 1.1.14, CID **`QmQeUSLYGsGSZGetq4RyYwgbvzdrdUPW4LezQiU5NYMdWX`**.
Eight owner transactions (devnet blocks 70011126-70011136, 18:25:00-18:25:03 UTC) called
`setFeeTierParameters` for tiers 1-8 (taker 2.9 / 2.8 / 2.7 / 2.6 / 2.4 / 2.2 / 2.1 / 2.0bp, maker
fields zero), with no skipped operations; tiers 0, 100, 101 and 102 kept their historical records
and taker rates. It was published to the Optimism registry at 18:28:09 UTC (block 159065856,
transaction `0x3297cda85e7f1aaf07a2d0eea61707fa6c64d242827264e109ae0fe2c5710194`); its `1.1.15` tag
resolves to this artifact. Readback at block 70011651 matched the ladder on every tier, and a rebuild
from the published artifact made zero protocol calls (168/168 devnet tests). The mainnet launch
transaction executed as part of 1.1.13 (above) on 6 November 2026.

The previous devnet release **1.1.14**, executed on 21 October 2026 from
completed 1.1.13, CID **`QmR3LqWDxpC7Fs96XjPqfYeSxiXK4SRW9A1h7SD6gBPHKe`** (#569).
Thirty-four owner transactions (devnet blocks 68950012-68950154, 09:39-09:40 UTC) set the
LINK/UNI/SUI/NEAR/ENA/PUMP configurations, gave each its own new 1x1 risk block, and registered LIT as market 95
(CP1 `maxMarkets` 94 -> 95), with no skipped operations. It was published to the Optimism
registry at 09:47 UTC (block 158488644, transaction `0x46edc439ef53321be7fd4fe6017ab395cc57d33e3a1014ceb9d2e5ea4bc0837b`);
`1.1.14` resolves to this artifact on Optimism; `latest` now points to 1.1.15. Artur's readback verified all 95
market configurations and the seven new risk blocks, with unaffected configurations and ADL
state preserved, and his rebuild from the published artifact made zero transactions.

The previous devnet release **1.1.13**, executed on 16 October 2026 from
completed 1.1.12, CID **`QmVgZzHSpHknd4tcdGrmYfDoFwkdi9e8aGpPLzqxVuvgQS`** (#571). It was published to the
Optimism registry at 18:10 UTC (block 158287712, transaction
`0xe7126ed95b4327bfaff9b214c44e979445d829335c62c562be3391656d3d064f`).
Ninety-two owner transactions (owner nonce 22874 to 22966, blocks 68272662-68272934)
registered equity batch three as devnet-only markets 88-94 (SPCX, MU, CRCL, INTC, HOOD,
AMD, MSTR) with their direct Stork `_MK` mark nodes (180-second staleness), one risk
block each (blocks 88-94) and the launch leverage, caps and order grids approved on
15 October: MU, HOOD and AMD 7x, MSTR 6x, SPCX, CRCL and INTC 5x (the 7x/6x entries
reuse the mainnet NVDA/META entries), with 0.001 ticks for CRCL, INTC and HOOD. It also
raised CP1 `maxMarkets` to 94. Readback at block 68273492 matched the caps, order
grids, staleness and collar settings, risk entries, oracle nodes and the CP1 limit. The new `_MK` feeds had no Stork
payload yet: delivery is scoped to markets with a launch-policy row, so their marks stay
stale until the devnet PREOPEN seed runs. `1.1.13` resolves to this artifact on
Optimism; `latest` now points to 1.1.15.

The previous devnet release **1.1.12**, executed and published on 8 October 2026 from
completed 1.1.11 (#567), aligned BNB/DOGE/AAVE order grids and caps with the mainnet
candidate and repointed devnet Core pool 1's rSelini oracle to its own sUSDe/USDC node
with a 1,000,000 cap (four owner calls). See the
[release record](docs/releases/crypto-preopen-bnb-doge-aave.md#devnet-execution-and-publication-8-october-2026).
Its baseline CID `QmRkHcMTqvkLRJ4hwHJtX4QitvaxbgaknNxE567ik3r9kT` remains historical;
do not use it to replay the now-completed 1.1.13 calls.

The previous devnet release **1.1.11**, executed on 29 September and published on
30 September 2026 (#554), registered markets 76-87, raised CP1 maxMarkets to 87,
and carried the six then-pending shared configuration calls (163 owner calls).

The previous devnet release **1.1.10** was executed and published on
23 September 2026 (#547). Core 1.1.5 adds owner/collateral withdrawal locks;
PassivePerp 1.1.4 starts a fresh referral V3 epoch. Core and PassivePerp upgraded
at blocks 64400559 and 64400562 respectively, and account NFT transfers remain
closed (`allowAll=false`, `denyAll=true`). Referral writers were drained, source
and projection rows archived/reset atomically, then the V3 consumer activated
from block 64400562. The live referral canary set, survived consumer restart,
cleared at sequence 2 and agreed with the DB/API. The withdrawal canary verified
locked sUSDe rejection, unaffected rUSD withdrawal, unlock recovery and complete
collateral/lock cleanup. Signed fee-fill behavior was verified on a fork; a live
matching-engine fill was not part of this release canary.

The previous devnet release **1.1.9** was executed and published on
19 September 2026 from deployment commit `733977d` (#534): the maker receipts
rKeyrock and rFlow, live on Cronos since `reya-omnibus:1.0.148@main` and pinned
by address, admitted to devnet's CP1 (caps 500,000 / 2,000,000 receipts, priced by
devnet's shared sUSDe/USDC node), the CP1 collateral limit raised to 15, the
auto-exchange and passive-pool rebalance allowlists extended, and the rFlow/rUSD
and rKeyrock/rUSD spot markets registered as ids 13 and 14 (thirteen transactions,
no router change, no token creation). 1.1.8 (19 September, #541) added the
Arbitrum Sepolia Socket connectors and static withdraw fees for USDC and wETH on
Periphery, re-emitted the Ethereum Sepolia fees as `FeeUpdatedV2`, and enabled
the passive pool fee share on PassivePerp via the fee model V3
`setGlobalFeeParameters`. 1.1.7 (17 September, #540) granted the dedicated devnet
tier-updater signers `configureFees`; 1.1.6 (16 September, #537) brought the
audit-fixed routers Core 1.1.4 / passive-perp 1.1.3 / orders-gateway 1.1.4; 1.1.5
upgraded Orders Gateway for resting SL/TP maker fills; the auto-exchange signer
isolation from 1.1.4 and Core/spot 1.1.3 remain unchanged. The market/collateral
mirror first shipped in 1.1.2; the paragraph above is its historical origin, not
the current upgrade baseline.

A baseline is Cannon's record of operations already executed on this chain.
CI and the devnet test/simulation scripts restore **`reya-devnet-omnibus:1.1.22@main`**,
complete deploy CID **`QmXfyt6gy6tBGJ3MYHzusyyHXwDLVTF8sJzG6pUuPZgK3u`**.
Both the version and `latest` registry tags were verified on Optimism after
publication. Publishing does not update explicit version pins in these scripts.
(#537 flipped only the package scripts and left the CI prime ref and this
paragraph at 1.1.5; #540, #541, #534, #554, #567, #571 and the 1.1.14 to 1.1.22 records realigned all four in their completed-record commits.)

Keep the CI prime ref/CID and test/simulation scripts aligned after each
completed, verified publication. Retain that completed baseline while preparing
a new candidate, and bump the candidate version before another release. An
unchanged 1.1.22 rehearsal from its completed record must make zero protocol
calls with zero skipped operations. Do not replay earlier market registration
or transfer accounts as part of a signer change; create a fresh account.

```bash
REF=reya-devnet-omnibus:1.1.22@main
URL=$(cannon inspect "$REF" --chain-id 89346162 \
      | grep -oE "ipfs://Qm[A-Za-z0-9]+" | head -1)
cannon fetch "$URL" "$REF" --chain-id 89346162
```

`fetch` reads **`CANNON_PUBLISH_IPFS_URL`** for its download loader — not
`CANNON_IPFS_URL`, not `CANNON_WRITE_IPFS_URL`. Unset, it falls back to the
decommissioned region-derived repo hosts and dies with an SSL `EPROTO`
handshake error, exactly like `publish`.

Converging the two versions is tracked in PRO-994; until then, remember that
any cannon behaviour that differs between devnet and the other environments is
a version difference, not an environment one.

## Package resolution

### Registry packages live on TWO chains

Cannon reads package hashes from an on-chain registry deployed at the same
address on both Ethereum and Optimism. Reya's packages are **split across
both**: older proxies resolved from Ethereum, newer routers and the omnibus
baselines from Optimism. Any build needs **both** reachable.

Consequence: pinning a single registry via `CANNON_REGISTRY_*` env vars
**breaks resolution** for whatever lives on the other chain. Those env vars
configure exactly one registry. Use a settings file instead (below).

### Registry lookups get rate-limited

Cannon's default registry config uses globally-shared Infura/Alchemy keys.
On shared IPs (CI runners especially, sometimes home connections) they return
429s, which surface as:

```
Error: deployment not found: <pkg>:<ver>@<preset>. please make sure it exists
       for preset <preset> and network 13370
```

That message reads like "the package was never published". Usually it means
"the registry lookup was throttled". Verify with a direct read before
concluding a package is missing:

```bash
cast call 0x8E5C7EFC9636A6A0408A46BB7F617094B81e5dba \
  "getPackageUrl(bytes32,bytes32,bytes32)(string)" \
  $(cast --format-bytes32-string "reya-core") \
  $(cast --format-bytes32-string "1.1.2") \
  $(cast --format-bytes32-string "13370-router") \
  --rpc-url <an-ethereum-rpc>
```

Empty string = genuinely unpublished **on that chain**. Check the other one
before declaring it missing.

### Fix: a settings file with both registries

`~/.local/share/cannon/settings.json` (CI writes the same file):

```json
{
  "ipfsUrl": "https+ipfs://repo.usecannon.com",
  "registries": [
    {
      "name": "OP Mainnet",
      "chainId": 10,
      "rpcUrl": ["<your-optimism-endpoint>", "https://optimism-rpc.publicnode.com"],
      "address": "0x8E5C7EFC9636A6A0408A46BB7F617094B81e5dba"
    },
    {
      "name": "Ethereum Mainnet",
      "chainId": 1,
      "rpcUrl": ["<your-ethereum-endpoint>", "https://ethereum-rpc.publicnode.com"],
      "address": "0x8E5C7EFC9636A6A0408A46BB7F617094B81e5dba"
    }
  ]
}
```

Public endpoints alone are **not** enough on CI runners — they rate-limit
shared egress IPs too. CI uses a keyed endpoint first, public as fallback.

### The local cache hides all of this

`~/.local/share/cannon` answers lookups that would otherwise fail. A build
that works on a machine which previously built the packages can fail
everywhere else. When a build works only for you, suspect the cache: test
with a throwaway `CANNON_DIRECTORY` holding just the settings file.

### Clone-source pinning

A registry ref is **not** immutable in practice. A package can be rebuilt on a
newer cannon toolchain and republished under the same `name:version@preset`,
and the registry will then hand out bytes that are not what you deployed from.
For 12 of devnet's 17 clone sources that already happened.

This is not cosmetic, because **cannon clones proxies via arachnid CREATE2**:
the address is a pure function of `(deployer, salt, initcode)`, and the
initcode comes from the cloned package's artifacts. Different artifact bytes,
different proxy address. For `reya-exchange-passive-pool:1.0.0@proxy`:

| artifact                               | PassivePool proxy    |
| -------------------------------------- | -------------------- |
| what devnet was deployed from (2.23.0) | `0x9fDba948…abA2` ✅ |
| what the registry now serves (2.12.4)  | `0xE93414D5…8652` ❌ |

So devnet reproduced on exactly one machine — the one whose local cache still
held the originals — and the devnet fork suite could not pass anywhere else.
The fix is a lockfile plus a prime step, because **cannon consults the local
registry before the on-chain ones**:

```bash
yarn reya_devnet:prime    # before reya_devnet:test / reya_devnet:simulate
```

- Pins: `packages/tomls/src/omnibus/reya_devnet.lock.json`, keyed by package
  ref. Each entry pins **two** CIDs: the `deploy` blob and the `misc` (artifact)
  blob it points at. Both matter — the clone step reads `deployInfo.miscUrl`
  unconditionally for contract bytecode.
- **Prime clone sources at chain id `13370`, not `89346162`.** Cannon resolves
  `clone.source` at `CANNON_CHAIN_ID` regardless of the target chain
  (`steps/clone.js`, `config.chainId ?? CANNON_CHAIN_ID`). Priming at the devnet
  chain id writes tags no clone step reads, the build falls through to the
  registry, and you get the wrong addresses with no error. Note this differs
  from the omnibus prime step, which correctly uses `89346162` — the omnibus
  really is an 89346162 deployment.
- Verify a pin without a chain, an RPC key, or a build:
  `node packages/tomls/scripts/verify-clone-source-pins.js` recomputes the
  PassivePool CREATE2 address from the pinned bytes.

When bumping a `*Package` ref in `reya_devnet.toml`, update the lockfile in the
same commit — the prime script hard-fails on a pin the omnibus no longer clones.

**A router can run ahead on devnet alone.** The four native routers are pinned
for both environments in `perpob/router_packages.toml`, with their
artifacts in `perpob.lock.json`. To move one on devnet only, set the same key
in `reya_devnet.toml`'s own `[var.cannonClonePackages]` block and replace its
entry in `reya_devnet.lock.json`. Cannon merges the included block into the
omnibus's own key by key and merges the omnibus last, so its value wins;
mainnet keeps the shared pin. The devnet runner
(`test-environment.sh devnet`) primes `reya_devnet.lock.json` alone for this
reason: that lock pins every devnet clone source, the routers included, and the
drift guard would refuse the shared lock for a router devnet no longer clones.
`mainnet-perpob-cohort.test.mjs` pins the value per environment and keeps the
devnet lock equal to devnet's clone sources. Remove the override once the
shared pin reaches the same version. The Periphery ran ahead on devnet this
way from devnet 1.1.21 (`1.1.4`, then `1.1.5`: network #771, collateral over
LayerZero) until mainnet 1.1.21 moved the shared pin to `1.1.5` and the override
was removed. The live mainnet Periphery runs `1.1.5` since 15 December 2026.

Mainnet also primes `reya_network.lock.json` alongside `perpob.lock.json`. Its
rUSD and ExchangePass router CIDs match the published 1.1.2 baseline. Copying a
developer's entire `tags` directory into a mainnet rehearsal can override these
with different same-version sources when the build uses `--registry-priority
local`. An HTTP 500 for such a CID is not proof that the deployed artifact is
lost: compare the local mapping, target baseline import and remote registry
first. Use a new `CANNON_DIRECTORY` containing only settings, then run the
environment's prime steps. Keep the old cache as evidence.

## IPFS

### Read URL

Cannon's default read endpoint is chosen by **timezone** and resolves to
regional subdomains (`https+ipfs://<region>.repo.usecannon.com`) which have
been decommissioned (NXDOMAIN). Always set:

```
CANNON_IPFS_URL=https+ipfs://repo.usecannon.com
```

Without it, `--upgrade-from` cannot download the baseline and every step
fails at "Checking for existing package".

### Write URL is a _separate_ setting

`publish` uploads through `CANNON_PUBLISH_IPFS_URL`, which falls back to the
same dead regional hosts. Symptom is an SSL handshake failure, not a 404:

```
Error: Failed to upload to IPFS. ... ssl3_read_bytes:ssl/tls alert handshake failure
```

Set **both** when publishing:

```
CANNON_IPFS_URL=https+ipfs://repo.usecannon.com
CANNON_PUBLISH_IPFS_URL=https+ipfs://repo.usecannon.com
```

Fetch flakes are common enough to matter (`Skipping [clone.*]`). Raise
`CANNON_IPFS_RETRIES` / `CANNON_IPFS_TIMEOUT`, and note that on retry cannon
resumes from cached state — it often re-reports only the downstream
`Skipping [invoke.*]` cascade without re-attempting the clone, so a retry
predicate matching only `clone.` will happily accept a broken build.

## Publishing

```bash
CANNON_IPFS_URL=https+ipfs://repo.usecannon.com \
CANNON_PUBLISH_IPFS_URL=https+ipfs://repo.usecannon.com \
cannon publish <pkg>:<ver>@<preset> --chain-id <id> --skip-confirm \
  --exclude-cloned --private-key <key>
```

- **`--exclude-cloned` is usually required.** By default publish also pushes
  cloned sub-packages; if any of those is already registered by another
  owner, the whole registry transaction reverts.
- **`--registry-*` flags crash `publish`** (`Cannot read properties of
undefined (reading 'chainId')`) — it hard-requires the default two-registry
  shape. Configure registries in the settings file instead.
- CLI 2.26 still prompts for the registry even with `--skip-confirm`; that
  flag skips the later publication confirmation. Select Optimism for this
  devnet omnibus. Non-interactive automation must explicitly select the
  registry, simulate the exact publication call and verify its receipt.
- If receipt lookup fails after submission, query the original hash and both
  version/latest registry entries before retrying. An HTTP error is not proof
  that publication failed; never blindly submit the publication again.
- **Run a publication once.** Cannon 2.26 leaves out a package the registry already holds at the
  same record, and with `--exclude-cloned` it then sends the last call left, which is the package's
  last clone, under its own name and preset. So the same command run a second time publishes a
  clone nobody asked for (1 December 2026: `reya-collateral-oft:1.0.0@wsteth-arbitrum-sepolia` for
  chain 89346162, from a second run of the Reya Cronos lanes publication). To see whether a
  publication went through, read the registry, do not run it again.
- Registry `publishFee`/`registerFee` are currently zero; cost is chain gas.
- Publishing a package for one `chain-id` variant does **not** publish the
  others. `1.1.2@router` on chain 89346162 and the same package for chain
  13370 are separate registry entries — and `clone` steps in the tomls
  reference the **13370** (portable) variant.

## CREATE2 collisions between sibling clones

Several cloned packages contain an identical `deploy.OwnerUpgradeModule`
sub-step, which resolves to the same CREATE2 address for all of them.
Whichever clone runs first deploys it; the others fail with:

```
The contract at the create2 destination 0x... is already deployed, but the
Cannon state does not recognize that this contract has already been deployed.
```

This is **scheduling-dependent** — dry runs and real runs can pick different
winners, so a clean dry run does not guarantee a clean deployment.

The sanctioned fix is `ifExists = "continue"` on the deploy step, which we
cannot add from here because the step lives inside published source packages.
It is safe to treat as `continue`: a CREATE2 address is a function of the
initcode hash, so code already at the destination is bit-identical to what
the step would deploy. Until the upstream packages carry `ifExists`, recovery
is: patch the guard locally in `@usecannon/builder/dist/src/steps/deploy.js`
(**both** the top-level copy and the one nested under `@usecannon/cli-devnet`),
then resume.

### Perp OB upgrades over existing deployment history

Mainnet's `reya-omnibus:1.0.166@main` to `1.1.0` upgrade executed on 28 Sep 2026 (Safe nonce 507,
block 244533378), and `1.1.1` (the WETH/WBTC withdrawal limits) executed on 29 Sep 2026 (Safe nonce 508)
and was published on 30 Sep 2026. The historical RWA batch-one registration rehearsal
used published `1.1.2` (`QmVm96m6QhM8Q5y3J88fvrV4yKXD7LZmwQZtqgt4jFbHCS`)
to build `1.1.4` (markets 76-81 only). For the current standard fork suite's baseline
and candidate, see [Current mainnet baseline](#current-mainnet-baseline-18-december-2026).
The unexecuted twelve-market `1.1.3` preview is superseded because Cannon staging
rejects its >100 KB signing request. See `docs/releases/rwa-mainnet-staging.md`
for the second-batch restoration and completed-baseline requirements.
The migration tests still read historical legacy state at the pinned pre-upgrade block in
`src/fixtures/MainnetPerpOBUpgrade.sol`. Mainnet `1.1.2` moves rSelini to the 1:1 sUSDe receipt model;
devnet `1.1.12` mirrors only the Core oracle and cap. See `packages/tomls/src/share_token/README.md`.
Devnet rehearses from completed `1.1.22`; an unchanged rehearsal makes zero protocol calls.
The source artifacts are pinned in `packages/tests/scripts/omnibus-baselines.mjs`.
The former `reya_network_perpob.toml` entrypoint includes the production recipe.
It does not create a separate package or replacement tokens.

Both environments share market configuration, the fee-tier step wiring, liquidation
configuration and the native router pins, except where devnet runs a router ahead (see
"Clone-source pinning"). Every fee-tier step writes the deprecated maker fields as zero;
fee model V3 charges only takers.

The receipt predeployment exception is retired: published mainnet `1.0.166` contains
the completed rFlow/rKeyrock deployment state. Tests use ordinary Cannon collision
checks. `verify-omnibus-preservation.mjs` rejects changed token/proxy identities,
replayed account/market/pool creations, missing history, or a separate package name.
Zero-price readbacks also require existing collateral parameters and balances to
remain unchanged, apart from the two intended parent oracle pointers.

## Resuming a partial deployment

When a build ends "not fully completed", cannon stores a partial package and
prints its IPFS hash. To continue:

```bash
# NOTE: no --upgrade-from — that restarts from the published baseline
cannon build <omnibus.toml> --rpc-url <rpc> --private-key <key>
```

Executed steps are not re-run; only skipped ones are attempted. Use `--wipe`
only when you intend to redo everything.

**This only works if the stopped build saved a record.** Check before dropping
`--upgrade-from`:

```bash
ls "${CANNON_DIRECTORY:-$HOME/.local/share/cannon}/tags" | grep '<name>_<version>_<chainId>'
```

With no tag for the new version there is nothing to continue from. None of the
omnibuses names `deployers`, so Cannon has no on-chain record to fall back on
either, prints `Starting fresh build...` and sets out to deploy the whole
omnibus from scratch. In that case keep `--upgrade-from <baseline>`, read the
chain to see what the stopped run already did, and dry-run the re-run against
that state first.

Devnet 1.1.21 hit this on 19 November 2026. `RPC_KEY` was empty, so the build
went to the public Conduit endpoint, which rate-limited it after 15 of 30
transactions, and the process ended without saving a record. The re-run from
the 1.1.20 baseline completed cleanly, because every step of that release can
be repeated: the router clone deploys again at new addresses, so `upgradeTo`
is not a no-change revert; `addToFeatureFlagAllowlist` does nothing for an
address already on the list; and the setters rewrite the same values. A
release with a step that cannot be repeated would need its partial state
undone first. Put `: "${RPC_KEY:?}"` in front of a live command.

## Dependency inference

Cannon computes step dependencies from template access. When it cannot
evaluate a template (advanced expressions) **and** the step declares
`depends`, it silently falls back to the explicit list. A wrong or
incomplete `depends` then produces a step that runs too early and fails on
missing state — visible only as a skip. Prefer keeping template expressions
simple enough to be inferable.

## Partial builds are normal on mainnet

Local dry runs of `reya_network.toml` end partial by
design: some source packages have never been published (their pins are gone),
so ~24 root failures cascade into ~1800 skips. This is identical on `main`
and on any branch, so a **differential** is still meaningful — compare the
executed-step sets between branches rather than expecting zero skips.

## Verifying a deployment changes nothing elsewhere

To prove a change cannot affect mainnet, dry-run it from **both** `main` and the
branch, and diff the step sets:

```bash
cannon build ../tomls/src/omnibus/reya_network.toml --dry-run --impersonate-all \
  --upgrade-from reya-omnibus:latest@main --rpc-url <rpc>
```

Identical executed-step sets is a much stronger claim than "the files look
unrelated". Run the builds **sequentially** — parallel builds rate-limit
the registry.

## Notes from the collateral lanes (27 November 2026)

Found while writing `packages/tomls/src/collateral_oft` and the package it clones
(`packages/collateral-oft/cannonfiles`). See `docs/collateral-oft-cannon.md`.

- **A package whose constructors call other contracts cannot be built on Cannon's
  empty local chain.** The build stops with an error at the first deployment, and
  no package is made. `cannon build --chain-id 13370 --rpc-url <own node>` is no
  way round it: Cannon expects its own node there and fails on
  `this.provider.snapshot`. What works is `--anvil.init <genesis.json>`, a genesis
  file that puts code at the placeholder addresses.
- **`cannon build --chain-id 13370` with no RPC URL asks for a private key** and
  waits. Build a package with no chain id.
- **A clone reads only the source package's definition and artifacts.** It does not
  look at the source's state or status, and runs every step from nothing on the
  target chain.
- **A cloned package's preset is at most 24 characters.** A longer `targetPreset`
  is a skipped clone, not an error.
- **`defaultAbiCoder.encode` takes no tuple type.** `['tuple(uint64,...)']` is
  rejected. Encode the members and put the struct's offset (32 bytes holding 0x20)
  in front, as the REYA token cannonfiles do.
- **A template with more than a plain setting may need `depends`.** A constructor
  argument built with a selector and an encode call stopped the build with
  "Unable to compute dependencies ... because of advanced logic in template
  strings". With `depends` listed, the same template builds.
- **A dry run saves its record and does not name it.** The record is in the
  Cannon directory and the build prints its URL, but no tag points at it, so
  nothing can pull it. `collateral-oft-rehearsal.sh` writes the tag itself, in a
  directory of its own. Never do that in a directory a live build resolves from.
- **`--dry-run --keep-alive --port <n>` leaves the fork up with the build on it**,
  which the next dry run can fork. Cannon then ignores a plain `kill`, and its
  fork node outlives it: stop the node by its port and Cannon with `kill -9`.
- **cli-devnet exited 90 from a dry run that skipped a step.** Read the log for
  `Skipping [` all the same: the exit code of a real build was not looked at.
- **LayerZero's endpoint refuses to set a library to the value it has.**
  `setSendLibrary` and `setReceiveLibrary` are steps that cannot be repeated, so a
  lanes build that stops partway must continue from its saved record.
- **A build continues from the record it finds, and the registry counts.** With no
  `--upgrade-from` and no `--wipe`, Cannon looks the package up by its own name and
  version, in its directory first and then on the registry, and carries on from
  that record. Once a version is published, a build elsewhere is no longer a build
  from nothing, and 2.26 refuses it outright when its directory has no record of
  the version. A rehearsal that must start from nothing names the package in its
  own directory and passes `--wipe` (`collateral-oft-rehearsal.sh`).
- **A chain that hands out receipts before a block is sealed breaks a live build.**
  On OP Sepolia a fresh receipt names a block hash that never comes to exist, and a
  few seconds later the same receipt names the sealed block. Cannon reads the block
  by the hash of the receipt (`getBlockRetried`, five tries in about a second and a
  half), fails with `BlockNotFoundError`, and skips a step whose transaction was
  mined. `packages/tests/scripts/sealed-receipts-relay.mjs` sits between Cannon and
  the endpoint and holds such a receipt back. The live runner of the lanes sends
  through it.
- **An `invoke` step runs again only when its target, function, arguments, value,
  factory or captured settings change.** That is all its state hash is made of
  (`steps/invoke.js`, `getState`). `depends`, `from` and `fromCall` are not in it,
  and a step is not run again because a step it depends on was. So a call that
  must be repeated whenever another setting changes, with unchanged arguments of
  its own, needs a new step name: a step Cannon has no state for always runs. The
  lanes name their usage update after their limits for this reason.
- **`cannon alter ... mark-complete` freezes a step.** It writes the hash `SKIP`,
  and a build skips a `SKIP` step whatever its settings say, until
  `mark-incomplete`. A record made that way does not follow later edits of the
  cannonfile.
- **`cannon alter ... import <deploy step> <transaction>` takes a contract's
  address from the receipt of a plain creation**, and needs a record to start
  from. Read in the builder's code, not tried: devnet's script-deployed lanes
  were replaced, not adopted.
- **Cannon reads a contract's source path from the syntax tree in its forge
  artifact.** forge writes that only with `--build-info`, which is how Cannon
  compiles when it compiles itself. With `--skip-compile` after a plain
  `forge build`, a package build stops at "Cannot read properties of undefined
  (reading 'absolutePath')".

## Environment variables, collected

| Variable                                     | Why                                                     |
| -------------------------------------------- | ------------------------------------------------------- |
| `CANNON_IPFS_URL`                            | read endpoint; default regional hosts are dead          |
| `CANNON_PUBLISH_IPFS_URL`                    | **separate** write endpoint for `publish`               |
| `CANNON_IPFS_RETRIES`, `CANNON_IPFS_TIMEOUT` | fetch flakes on slow networks                           |
| `CANNON_DIRECTORY`                           | point at a throwaway dir to test cold-cache resolution  |
| `RPC_KEY`                                    | chain RPC key; one key works for both branded endpoints |

Registry endpoints belong in the settings file, not env vars — the env vars
can only express one registry.

## Historical mainnet RWA launch-risk candidate (6 October 2026)

`reya-omnibus:1.1.6@main` builds from completed `1.1.5`, CID
`QmPLRiSdy4SNCozDVWmuoduUQWpZRY34H5oe3VrDyFnj8N`. This preserves #560's
withdrawal limits and changes only risk for markets 76-81 plus gold's OI cap.
See [the exact launch batch](docs/releases/rwa-batch-one-launch-risk.md).
Do not combine this with the separate 82-87 registration candidate (#561).
That draft must consume the completed launch-risk record and receive its own
unused version after this batch is executed and published.

## Historical mainnet RWA cap candidate (7 October 2026)

Safe 516 executed and `reya-omnibus:1.1.6@main` was published on 6 October,
CID `QmYiRMcmBvEgtetzc7rbLVCPieCt6DmsyidNtJicrpQBfb`. The cap-only candidate
is `1.1.7`, building from that completed record. It updates existing markets
77–81 to their agreed base-unit launch caps; gold stays at 120 XAU. See
[scope and rollout gates](docs/releases/rwa-batch-one-oi-caps.md).
Both the mainnet baseline primer and environment test runner advance together.
The separate deferred-registration draft #561 must preserve these changes and
choose a fresh version/confirmed completed baseline before its own execution.

## Historical 7 October batch-two draft follow-up

The batch-two branch retains first-batch target caps and registers 82–87 at the
hybrid (5 min) tiers and their target caps, candidate 1.1.8. Its baseline is the
executed and published 1.1.7 artifact, CID
`QmS9FiTQfWp1zzmTDq2c7PGuDbqXoRkqpGmTXYjJWrmwK1`.
Both baseline consumers and their regression assertion advance together.
Rehearse only the 79 registration/CP1 calls; the five first-batch cap writes must
not replay. No automatic ME restart. See docs/releases/rwa-mainnet-staging.md.
