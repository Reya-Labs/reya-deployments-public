#!/usr/bin/env node
// Renders the step files of the collateral lanes over LayerZero from an environment's two settings
// files, src/collateral_oft/<environment>/chains.toml and lanes.toml.
//
// Cannon has no loops, and every lane end takes the same thirteen or so steps. Writing them out by
// hand for each lane is where a wrong setting name would hide, so they are rendered from one
// description of a lane end, below, and the settings files stay the only place a value is written.
//
//   node packages/tomls/scripts/render-collateral-oft.mjs devnet           checks, writes nothing
//   node packages/tomls/scripts/render-collateral-oft.mjs devnet --write   writes the files
//
// Without --write it exits 1 when a rendered file differs from the one on disk, or when a file is
// there that the settings no longer ask for. `yarn test:collateral-oft-static` runs it that way.
//
// --settings <folder> renders another copy of src/collateral_oft, which is how a rehearsal changes a
// limit without touching the tree.
//
// One rendered file is also read: <environment>/limit_revisions.json, the fingerprint of every set of
// limits each lane end has had, in order. Rendering after a change of limits adds to it, and it only
// ever grows (see `usageUpdateSuffix`).
//
// Where an environment's contracts are handed to multisigs, a third file is read and never written:
// <environment>/handover_lanes.json, the lanes the handover covers. The handover, the acceptance and
// the rights are rendered for those lanes alone.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const TOML = require("@iarna/toml");
const prettier = require("prettier");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEADER = `# Rendered by packages/tomls/scripts/render-collateral-oft.mjs from chains.toml and lanes.toml.
# Do not edit: change the settings and render again.
`;

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const kebab = (s) => snake(s).replace(/_/g, "-");
// Cannon's limit for the preset a cloned package is deployed under.
const MAX_PRESET_LENGTH = 24;
const numbered = (settings, prefix) => {
  const found = [];
  for (let i = 1; `${prefix}${i}` in settings; i += 1)
    found.push(`${prefix}${i}`);
  return found;
};

/**
 * What one end of a lane lets out and accepts, as eight characters.
 *
 * The step that brings the lane's usage up to date has to run before every change of limits, and Cannon runs a
 * step again only when its target, function or arguments change, which the usage update's never do. So the step
 * is renamed with every change: under a new name it is a step Cannon has not run, and the step that sets the new
 * limits waits for it. `usageUpdateSuffix` makes the name from this fingerprint and the revision.
 */
export function limitsFingerprint(env, lane, isLockbox) {
  const { laneSettings: lanes } = env;
  const [outbound, inbound] = isLockbox
    ? ["SourceToReyaSend", "ReyaToSourceReceive"]
    : ["ReyaToSourceSend", "SourceToReyaReceive"];
  return crypto
    .createHash("sha256")
    .update(
      [
        lanes[`${lane.token}Decimals`],
        lanes[`${lane.name}Window`],
        lanes[`${lane.name}${outbound}`],
        lanes[`${lane.name}${inbound}`],
      ].join("|"),
    )
    .digest("hex")
    .slice(0, 8);
}

/** Where the revisions of each lane end's limits are kept, in an environment's folder. */
export const LIMIT_REVISIONS = "limit_revisions.json";
/**
 * The lanes of a handover, where an environment has one: <environment>/handover_lanes.json. A handover goes lane
 * by lane, so that one lane can be handed to the multisigs and given its rights before the others. The handover,
 * the acceptance and the rights are rendered for the lanes this file names, and for no other. Of each lane it
 * says which stage it is at (LANE_STAGES), and a lane that is through has nothing left to send: it is in no
 * handover and in no acceptance of a source chain. What the Reya Safe sends keeps it, as an omnibus keeps every
 * step it has run.
 */
export const HANDOVER_LANES = "handover_lanes.json";

/**
 * The stages of a lane's handover, in order. The Reya Safe's release includes its two files whole, so they hold
 * a lane's acceptance from `acceptance` on and its rights from `rights` on. That is what keeps a lane that is
 * only handed over out of the release, and the rights out of the release that accepts it.
 */
export const LANE_STAGES = ["handover", "acceptance", "rights", "complete"];

/**
 * The revisions of a lane end's limits once they are `fingerprint`: the ones it had, plus this one when it is
 * not the latest already. Rendering twice with the same limits adds nothing.
 */
export const nextRevisions = (revisions, fingerprint) =>
  revisions.at(-1) === fingerprint ? revisions : [...revisions, fingerprint];

/**
 * The end of the usage update's name, for the latest of `revisions`.
 *
 * The fingerprint alone is not enough. A lane that goes from limits A to B and back to A would get its first
 * name again, which Cannon has marked as run: it would set A without bringing the usage up to date, and the
 * limiter would then count the time that passed under B at A's rate. So the name also carries the number of the
 * revision, which never repeats. The first revision carries none, which is the name the lanes deployed before
 * this was written already have.
 */
export const usageUpdateSuffix = (revisions) =>
  revisions.length === 1
    ? revisions[0]
    : `${revisions.at(-1)}_${revisions.length}`;

/** The folder that holds the environments' settings: src/collateral_oft, or another copy of it. */
const settingsFolder = (settings) =>
  settings ? path.resolve(settings) : path.join(root, "src/collateral_oft");

/** Reads an environment's settings into the chains and lanes the step files are rendered for. */
export function readEnvironment(environment, { settings } = {}) {
  const dir = path.join(settingsFolder(settings), environment);
  const chainSettings = TOML.parse(
    fs.readFileSync(path.join(dir, "chains.toml"), "utf8"),
  ).var.collateral_oft_chains;
  const laneSettings = TOML.parse(
    fs.readFileSync(path.join(dir, "lanes.toml"), "utf8"),
  ).var.collateral_oft_lanes;
  const stageSettings = TOML.parse(
    fs.readFileSync(path.join(dir, "stages.toml"), "utf8"),
  ).var.collateral_oft_stages;

  const chains = Object.keys(chainSettings)
    .filter((key) => key.endsWith("Eid"))
    .map((key) => {
      const name = key.slice(0, -"Eid".length);
      return {
        name,
        chainId: chainSettings[`${name}ChainId`],
        isReya: name === chainSettings.reyaChain,
        requiredDvns: numbered(chainSettings, `${name}RequiredDvn`),
        optionalDvns: numbered(chainSettings, `${name}OptionalDvn`),
        roles: {
          RateLimitManager: numbered(chainSettings, `${name}RateLimitManager`),
          Pauser: numbered(chainSettings, `${name}Pauser`),
          Unpauser: numbered(chainSettings, `${name}Unpauser`),
        },
        // A chain with a `FinalAdmin` is deployed by one account and handed to another afterwards.
        isHandedOver: `${name}FinalAdmin` in chainSettings,
        finalRoles: {
          RateLimitManager: numbered(
            chainSettings,
            `${name}FinalRateLimitManager`,
          ),
          Pauser: numbered(chainSettings, `${name}FinalPauser`),
          Unpauser: numbered(chainSettings, `${name}FinalUnpauser`),
        },
      };
    });
  const reya = chains.find((chain) => chain.isReya);
  if (!reya)
    throw new Error(`${environment}: reyaChain names no chain of chains.toml`);
  // Custody comes before the rights, and Reya's final admin is what holds the rights back: only the OFTs of
  // the lanes in the handover are given mint and burn there. With a final admin on a source chain and none on
  // Reya, the rights would be rendered as where nothing is handed over, for every OFT.
  const handedOver = chains.filter((chain) => chain.isHandedOver);
  if (handedOver.length > 0 && !reya.isHandedOver)
    throw new Error(
      `${environment}: ${handedOver.map((chain) => chain.name).join(", ")} ${handedOver.length === 1 ? "is" : "are"} handed to a multisig (FinalAdmin) and ${reya.name} is not`,
    );

  const lanes = Object.keys(laneSettings)
    .filter((key) => key.endsWith("Salt"))
    .map((key) => {
      const name = key.slice(0, -"Salt".length);
      const source = chains.find(
        (chain) => !chain.isReya && name.endsWith(cap(chain.name)),
      );
      if (!source)
        throw new Error(
          `${environment}: lane ${name} names no source chain of chains.toml`,
        );
      const token = name.slice(0, -source.name.length);
      if (kebab(name).length > MAX_PRESET_LENGTH)
        throw new Error(
          `${environment}: lane ${name} is too long a name for a Cannon preset`,
        );
      if (!(`${token}ReyaErc20` in laneSettings))
        throw new Error(
          `${environment}: lane ${name} has no ${token}ReyaErc20`,
        );
      return {
        name,
        token,
        source,
        // The OFT the lane ran on before these cannonfiles, which the release that brings in the new one retires.
        retiresAnOft: `${name}RetiredOft` in laneSettings,
      };
    });

  // Where the contracts are handed over, they go lane by lane. A lane the file does not name stays with the
  // deployer, and its OFT is given no right: custody comes before the rights.
  const handover = chains.some((chain) => chain.isHandedOver)
    ? readHandoverLanes(environment, dir, lanes)
    : {};
  for (const lane of lanes) {
    const stage = LANE_STAGES.indexOf(handover[lane.name]?.stage);
    const from = (first) => stage >= LANE_STAGES.indexOf(first);
    lane.inHandover = from("handover");
    lane.reyaAccepts = from("acceptance");
    lane.reyaGivesRights = from("rights");
    lane.handoverComplete = from("complete");
  }

  return {
    environment,
    dir,
    chains,
    reya,
    lanes,
    chainSettings,
    laneSettings,
    stageSettings,
  };
}

/** What handover_lanes.json says of each lane it names: the stage it is at. */
function readHandoverLanes(environment, dir, lanes) {
  const file = path.join(dir, HANDOVER_LANES);
  if (!fs.existsSync(file))
    throw new Error(
      `${environment}: its contracts are handed over, and ${HANDOVER_LANES} does not say which lanes`,
    );
  const listed = JSON.parse(fs.readFileSync(file, "utf8")).lanes;
  if (!listed || typeof listed !== "object" || Array.isArray(listed))
    throw new Error(
      `${environment}: ${HANDOVER_LANES} has no \`lanes\`, by name`,
    );
  for (const [name, state] of Object.entries(listed)) {
    if (!lanes.some((lane) => lane.name === name))
      throw new Error(
        `${environment}: ${HANDOVER_LANES} names ${name}, which is no lane of lanes.toml`,
      );
    if (
      !state ||
      !LANE_STAGES.includes(state.stage) ||
      Object.keys(state).length !== 1
    )
      throw new Error(
        `${environment}: ${HANDOVER_LANES} says of ${name} something else than its \`stage\`, one of ${LANE_STAGES.join(", ")}`,
      );
  }
  return listed;
}

/** The two ends of a lane: the lockbox on its source chain and the OFT on Reya. */
function ends(env, lane) {
  const lockbox = {
    lane,
    side: "Lockbox",
    local: lane.source,
    remote: env.reya,
  };
  const oft = { lane, side: "Oft", local: env.reya, remote: lane.source };
  for (const end of [lockbox, oft]) {
    end.contract = `${lane.name}${end.side}`;
    end.step = `${snake(lane.name)}_${end.side.toLowerCase()}`;
  }
  lockbox.other = oft;
  oft.other = lockbox;
  return [lockbox, oft];
}

const endsOn = (env, chain) =>
  env.lanes
    .flatMap((lane) => ends(env, lane))
    .filter((end) => end.local === chain);
/** The lane ends on a chain that the handover covers: the ones of the lanes handover_lanes.json names. */
const handoverEndsOn = (env, chain) =>
  endsOn(env, chain).filter((end) => end.lane.inHandover);
/** The ones of them that are on their way through it: named, and not through it yet. */
const endsOnTheirWay = (env, chain) =>
  handoverEndsOn(env, chain).filter((end) => !end.lane.handoverComplete);
/**
 * The ends whose acceptance is built on a chain. A source chain's multisig sends its two calls per contract by
 * themselves, so a contract it has accepted is not built again. On Reya the Safe accepts in an omnibus release,
 * which keeps the steps of the releases before it, and holds a lane only from its `acceptance` on: a step for an
 * OFT that nobody has handed over yet would stop the release from building.
 */
const acceptEndsOn = (env, chain) =>
  chain.isReya
    ? endsOn(env, chain).filter((end) => end.lane.reyaAccepts)
    : endsOnTheirWay(env, chain);
const remotesOf = (env, chain) => [
  ...new Set(endsOn(env, chain).map((end) => end.remote)),
];

/** The verifier config of one direction, as the library stores it. An empty list is written as 255, LayerZero's
 * value for "none": a zero would mean "use LayerZero's default list". */
function ulnConfig(chain, confirmationsOf) {
  const list = (keys) => `[${keys.map((key) => `settings.${key}`).join(", ")}]`;
  const count = (keys) => (keys.length === 0 ? 255 : keys.length);
  // abi.encode of the library's UlnConfig struct: the offset of the struct, then its six members.
  return (
    `<%= '0x0000000000000000000000000000000000000000000000000000000000000020' + ` +
    `defaultAbiCoder.encode(['uint64', 'uint8', 'uint8', 'uint8', 'address[]', 'address[]'], ` +
    `[settings.${confirmationsOf.name}Confirmations, ${count(chain.requiredDvns)}, ${count(chain.optionalDvns)}, ` +
    `settings.${chain.name}OptionalDvnThreshold, ${list(chain.requiredDvns)}, ${list(chain.optionalDvns)}]).slice(2) %>`
  );
}

function wiringFile(env, chain) {
  const lines = [
    HEADER,
    `# What ${chain.name}'s libraries store for one of our contracts, written the way they take it.`,
    `# - The executor config: the largest message and who delivers.`,
    `# - The verifier config for sending: after this chain's confirmations.`,
    `# - The verifier config for receiving, one per chain a lane comes from: after that chain's confirmations.`,
    `# Each is (confirmations, required count, optional count, optional threshold, required, optional). A count`,
    `# of 255 is LayerZero's value for "none". A zero would mean "use LayerZero's default list".`,
    `[var.${snake(chain.name)}_layerzero_configs]`,
    `${chain.name}ExecutorConfig = "<%= defaultAbiCoder.encode(['uint32', 'address'], [settings.${chain.name}ExecutorMaxMessageSize, settings.${chain.name}Executor]) %>"`,
    `${chain.name}SendUlnConfig = "${ulnConfig(chain, chain)}"`,
    ...remotesOf(env, chain).map(
      (remote) =>
        `${chain.name}ReceiveUlnConfigFrom${cap(remote.name)} = "${ulnConfig(chain, remote)}"`,
    ),
    `depends = ["var.collateral_oft_chains"]`,
  ];
  return lines.join("\n") + "\n";
}

function laneFile(env, end) {
  const { lane, side, local, remote, contract, step } = end;
  const isLockbox = side === "Lockbox";
  const what = isLockbox ? "lockbox" : "OFT";
  const eid = `<%= settings.${remote.name}Eid %>`;
  const oapp = `<%= settings.${contract} %>`;
  const units = (key) =>
    `<%= parseUnits(settings.${lane.name}${key}, parseInt(settings.${lane.token}Decimals)) %>`;
  // Options of type 3 for the executor: an option to bring gas to the delivery, and for a transfer with a
  // follow-up call a second one that brings gas to that call.
  const receive = (key) => `[3, 1, 17, 1, settings.${lane.name}${key}]`;
  const plain = (key) =>
    `<%= solidityPack(['uint16', 'uint8', 'uint16', 'uint8', 'uint128'], ${receive(key)}) %>`;
  const withCall = (receiveKey, callKey) =>
    `<%= solidityPack(['uint16', 'uint8', 'uint16', 'uint8', 'uint128', 'uint8', 'uint16', 'uint8', 'uint16', 'uint128'], ` +
    `[3, 1, 17, 1, settings.${lane.name}${receiveKey}, 1, 19, 3, 0, settings.${lane.name}${callKey}]) %>`;
  const enforced = isLockbox
    ? [
        `{ eid = "${eid}", msgType = 1, options = "${plain("ReceiveOnReyaGas")}" }`,
        `{ eid = "${eid}", msgType = 2, options = "${withCall("ReceiveOnReyaWithCallGas", "CallOnReyaGas")}" }`,
      ]
    : [
        `{ eid = "${eid}", msgType = 1, options = "${plain("ReceiveOnSourceGas")}" }`,
        `{ eid = "${eid}", msgType = 2, options = "${plain("ReceiveOnSourceWithCallGas")}" }`,
      ];
  const [outbound, inbound] = isLockbox
    ? ["SourceToReyaSend", "ReyaToSourceReceive"]
    : ["ReyaToSourceSend", "SourceToReyaReceive"];
  const usageUpdate = `${step}_checkpoint_rate_limits_${usageUpdateSuffix(env.limitRevisions[contract])}`;

  const out = [
    HEADER,
    `###############################################################################`,
    `# ${lane.name}: the ${what} on ${local.name}, towards ${remote.name}`,
    `#`,
    `# Deployed, wired, given its role holders and its limits. The peer is not set`,
    `# here: that opens the lane, and it is the peers cannonfile's one job.`,
    `###############################################################################`,
    ``,
    `# The implementation and the proxy in front of it, both created with CREATE2. The proxy's constructor`,
    `# initializes the ${what} with the chain's admin, which so holds every power. Whoever sends this keeps none.`,
    `[clone.${contract}]`,
    `source = "<%= settings.collateralOft${side}Package %>"`,
    `targetPreset = "${kebab(lane.name)}"`,
    `options.token = "<%= settings.${isLockbox ? `${lane.name}Erc20` : `${lane.token}ReyaErc20`} %>"`,
    `options.endpoint = "<%= settings.${local.name}Endpoint %>"`,
    `options.admin = "<%= settings.${local.name}Admin %>"`,
    `options.feeDeposit = "<%= settings.${local.name}FeeDeposit %>"`,
    `options.salt = "<%= settings.${lane.name}Salt %>"`,
    `depends = ["var.cannonClonePackages", "var.collateral_oft_chains", "var.collateral_oft_lanes"]`,
    ``,
    `# The proxy admin is the first contract the proxy creates, so its address follows from the proxy's.`,
    `[var.${step}]`,
    `${contract} = "<%= imports.${contract}.contracts.Proxy.address %>"`,
    `${contract}Implementation = "<%= imports.${contract}.contracts.Implementation.address %>"`,
    `${contract}ProxyAdmin = "<%= getCreateAddress({ from: imports.${contract}.contracts.Proxy.address, nonce: BigInt(1) }) %>"`,
    `depends = ["clone.${contract}"]`,
    ``,
    `#####################################`,
    `# Wiring: everything is set on the contract itself, so LayerZero's defaults`,
    `# for the lane are never relied on. Sent by the contract's LayerZero delegate.`,
    `#####################################`,
    `[invoke.${step}_set_send_library]`,
    `target = ["<%= settings.${local.name}Endpoint %>"]`,
    `abi = "<%= settings.layerZeroEndpointAbi %>"`,
    `fromCall.func = "delegates"`,
    `fromCall.args = ["${oapp}"]`,
    `func = "setSendLibrary"`,
    `args = ["${oapp}", "${eid}", "<%= settings.${local.name}SendLibrary %>"]`,
    `depends = ["var.${step}", "var.collateral_oft_abis"]`,
    ``,
    `# No grace period: there is no earlier library whose messages would still need to arrive.`,
    `[invoke.${step}_set_receive_library]`,
    `target = ["<%= settings.${local.name}Endpoint %>"]`,
    `abi = "<%= settings.layerZeroEndpointAbi %>"`,
    `fromCall.func = "delegates"`,
    `fromCall.args = ["${oapp}"]`,
    `func = "setReceiveLibrary"`,
    `args = ["${oapp}", "${eid}", "<%= settings.${local.name}ReceiveLibrary %>", "0"]`,
    `depends = ["invoke.${step}_set_send_library"]`,
    ``,
    `# Sending: who delivers (config type 1), and which verifiers must attest after how many blocks on this`,
    `# chain (config type 2).`,
    `[invoke.${step}_set_send_config]`,
    `target = ["<%= settings.${local.name}Endpoint %>"]`,
    `abi = "<%= settings.layerZeroEndpointAbi %>"`,
    `fromCall.func = "delegates"`,
    `fromCall.args = ["${oapp}"]`,
    `func = "setConfig"`,
    `args = [`,
    `    "${oapp}",`,
    `    "<%= settings.${local.name}SendLibrary %>",`,
    `    [`,
    `        { eid = "${eid}", configType = 1, config = "<%= settings.${local.name}ExecutorConfig %>" },`,
    `        { eid = "${eid}", configType = 2, config = "<%= settings.${local.name}SendUlnConfig %>" },`,
    `    ],`,
    `]`,
    `depends = ["invoke.${step}_set_receive_library", "var.${snake(local.name)}_layerzero_configs"]`,
    ``,
    `# Receiving: the same verifiers, after the blocks they must wait on ${remote.name}.`,
    `[invoke.${step}_set_receive_config]`,
    `target = ["<%= settings.${local.name}Endpoint %>"]`,
    `abi = "<%= settings.layerZeroEndpointAbi %>"`,
    `fromCall.func = "delegates"`,
    `fromCall.args = ["${oapp}"]`,
    `func = "setConfig"`,
    `args = [`,
    `    "${oapp}",`,
    `    "<%= settings.${local.name}ReceiveLibrary %>",`,
    `    [`,
    `        { eid = "${eid}", configType = 2, config = "<%= settings.${local.name}ReceiveUlnConfigFrom${cap(remote.name)} %>" },`,
    `    ],`,
    `]`,
    `depends = ["invoke.${step}_set_send_config"]`,
    ``,
    isLockbox
      ? `# The gas every send must pay for on Reya: for a plain transfer (message type 1), and for one with a\n# follow-up call (type 2), where the second amount is for the call itself.`
      : `# The gas every send must pay for on the source chain, where a transfer unlocks: for a plain transfer\n# (message type 1), and for one that carries a follow-up call (type 2). Nothing on a source chain takes such a\n# call, so no gas is enforced for the call itself. Without a minimum for type 2, a sender could pay for almost\n# no gas: the tokens would be burnt on Reya and the unlock would wait until someone delivered it again.`,
    `[invoke.${step}_set_enforced_options]`,
    `target = ["${contract}.Proxy"]`,
    `fromCall.func = "defaultAdmin"`,
    `func = "setEnforcedOptions"`,
    `args = [`,
    `    [`,
    ...enforced.map((option) => `        ${option},`),
    `    ],`,
    `]`,
    `depends = ["invoke.${step}_set_receive_config"]`,
    ``,
    `#####################################`,
    `# Roles: the holders chains.toml names. The roles that skip, clear, burn or`,
    `# nilify a message, and the one that sets fees, are given to nobody.`,
    `#####################################`,
  ];

  let previous = `invoke.${step}_set_enforced_options`;
  const roles = [
    ["RateLimitManager", "RATE_LIMITER_MANAGER_ROLE", "rate_limit_manager"],
    ["Pauser", "PAUSER_ROLE", "pauser"],
    ["Unpauser", "UNPAUSER_ROLE", "unpauser"],
  ];
  for (const [key, role, label] of roles) {
    local.roles[key].forEach((holder, index) => {
      const name = `${step}_grant_${label}_${index + 1}`;
      out.push(
        `[invoke.${name}]`,
        `target = ["${contract}.Proxy"]`,
        `fromCall.func = "defaultAdmin"`,
        `func = "grantRole"`,
        `args = ["<%= keccak256(hexlify('${role}')) %>", "<%= settings.${holder} %>"]`,
        `depends = ["${previous}"]`,
        ``,
      );
      previous = `invoke.${name}`;
    });
  }

  out.push(
    `#####################################`,
    `# Limits: per lane, gross, with no exemptions. A new contract lets nothing`,
    `# through until its lane has limits, and every destination without limits of`,
    `# its own stays closed.`,
    `#####################################`,
    `# Brings the lane's usage up to date, so that what was used under earlier limits is counted at their rate.`,
    `# The step's name ends in a fingerprint of the limits below. A change of limits so renames it, and Cannon`,
    `# runs it again before it sets the new ones.`,
    `[invoke.${usageUpdate}]`,
    `target = ["${contract}.Proxy"]`,
    `fromCall.func = "defaultAdmin"`,
    `func = "checkpointRateLimits"`,
    `args = [["${eid}"]]`,
    `depends = ["${previous}"]`,
    ``,
    isLockbox
      ? `# What the lockbox lets out is what leaves the source chain, and what it accepts is what comes back from Reya.`
      : `# What the OFT lets out is what leaves Reya, and what it accepts is what arrives from the source chain.`,
    `# The lane has its own limits (not the contract-wide default), each direction is counted on its own (no`,
    `# netting), and nobody is let past them.`,
    `[invoke.${step}_set_rate_limits]`,
    `target = ["${contract}.Proxy"]`,
    `fromCall.func = "defaultAdmin"`,
    `func = "setRateLimitConfigs"`,
    `args = [`,
    `    [`,
    `        { id = "${eid}", config = { overrideDefaultConfig = true, outboundEnabled = true, inboundEnabled = true, netAccountingEnabled = false, addressExemptionEnabled = false, outboundLimit = "${units(outbound)}", inboundLimit = "${units(inbound)}", outboundWindow = "<%= settings.${lane.name}Window %>", inboundWindow = "<%= settings.${lane.name}Window %>" } },`,
    `    ],`,
    `]`,
    `depends = ["invoke.${usageUpdate}"]`,
  );
  return out.join("\n") + "\n";
}

function lanesEntry(env, chain) {
  const includes = [
    "../commons_lanes.toml",
    "../../packages.toml",
    "../../abis.toml",
    "../chains.toml",
    "../lanes.toml",
    "wiring.toml",
    ...endsOn(env, chain).map((end) => `lane_${snake(end.lane.name)}.toml`),
  ];
  return (
    [
      HEADER,
      `###############################################################################`,
      `# The collateral lanes' contracts on ${chain.name} (chain ${chain.chainId}): ${chain.isReya ? "one OFT" : "one lockbox"} per lane,`,
      `# deployed, wired, given its role holders and its limits.`,
      `#`,
      `# No peer is set here, so nothing can move over a lane after this build. The`,
      `# peers cannonfile beside this one sets them, and it reads this package's`,
      `# record, which Cannon only hands out once every step here has run.`,
      `###############################################################################`,
      `include = [`,
      ...includes.map((file) => `    "${file}",`),
      `]`,
    ].join("\n") + "\n"
  );
}

function peersEntry(env, chain) {
  const remotes = remotesOf(env, chain);
  const waitsForRights =
    chain.isReya && "collateralRightsRecord" in env.stageSettings;
  const out = [
    HEADER,
    `###############################################################################`,
    `# The peers of the collateral lanes' contracts on ${chain.name} (chain ${chain.chainId})`,
    `#`,
    `# A peer is the one contract on another chain whose messages a contract`,
    `# accepts. Setting it is what opens a lane, so it comes last and is a`,
    `# cannonfile of its own.`,
    `#`,
    `# Both addresses come from Cannon's record of the lanes package, this chain's`,
    `# and the other chain's. Cannon refuses to read a record of a build that did`,
    `# not complete, so a peer is never set before both ends are deployed, wired`,
    `# and limited.`,
    ...(waitsForRights
      ? [
          `#`,
          `# On Reya it also waits for the omnibus release that lets the OFTs mint and`,
          `# burn: a transfer that arrives at an OFT that cannot mint fails on delivery,`,
          `# after the lockbox has taken the tokens.`,
        ]
      : []),
    `###############################################################################`,
    `include = ["../commons_peers.toml", "../../abis.toml", "../chains.toml", "../stages.toml"]`,
    ``,
    `[pull.lanes]`,
    `source = "<%= settings.collateralLanesRecord %>"`,
    `depends = ["var.collateral_oft_stages"]`,
    ``,
    ...remotes.flatMap((remote) => [
      `[pull.${remote.name}Lanes]`,
      `source = "<%= settings.collateralLanesRecord %>"`,
      `chainId = ${remote.chainId}`,
      `depends = ["var.collateral_oft_stages"]`,
      ``,
    ]),
    ...(waitsForRights
      ? [
          `[pull.tokenRights]`,
          `source = "<%= settings.collateralRightsRecord %>"`,
          `depends = ["var.collateral_oft_stages"]`,
          ``,
        ]
      : []),
  ];
  for (const end of endsOn(env, chain)) {
    const depends = [
      `pull.lanes`,
      `pull.${end.remote.name}Lanes`,
      ...(waitsForRights ? ["pull.tokenRights"] : []),
    ];
    out.push(
      `[invoke.${end.step}_set_peer]`,
      `target = ["<%= imports.lanes.settings.${end.contract} %>"]`,
      `abi = "<%= settings.collateralOftPeerAbi %>"`,
      `fromCall.func = "defaultAdmin"`,
      `func = "setPeer"`,
      `args = [`,
      `    "<%= settings.${end.remote.name}Eid %>",`,
      `    "<%= hexZeroPad(imports.${end.remote.name}Lanes.settings.${end.other.contract}, 32) %>",`,
      `]`,
      `depends = [${[...depends, "var.collateral_oft_abis", "var.collateral_oft_chains"].map((d) => `"${d}"`).join(", ")}]`,
      ``,
    );
  }
  return out.join("\n");
}

function tokenRightsFile(env) {
  const out = [
    HEADER,
    `###############################################################################`,
    `# The right to mint and to burn each collateral token, for its OFTs`,
    `#`,
    env.reya.isHandedOver
      ? `# For the omnibus to include, since the token's owner sends these. Both rights`
      : `# Included by the omnibus, since the token's owner sends these. Both rights`,
    `# are full trust in the OFT: an account on a token's burn list can burn from`,
    `# any balance. So the lists must hold exactly what lanes.toml names plus the`,
    `# token's OFTs, and neither right is ever open to everyone. The read-back`,
    `# checks both.`,
    ...(env.reya.isHandedOver
      ? [
          `#`,
          `# An OFT is given its rights only once the chain's multisig has accepted it:`,
          `# each grant waits for that OFT's acceptance (accept_steps.toml). Until then`,
          `# the contract is the deployer's, and it must not be able to mint.`,
          `#`,
          `# So only the lanes that ../${HANDOVER_LANES} has at \`rights\` or past it`,
          `# are here. The OFT of any other lane is given no right.`,
          `#`,
          `# A lane gets there in a release after the one that accepts its OFT, once the`,
          `# lanes are read back with it accepted.`,
        ]
      : []),
    `###############################################################################`,
  ];
  for (const lane of env.lanes) {
    if (env.reya.isHandedOver && !lane.reyaGivesRights) continue;
    const oft = ends(env, lane)[1];
    // Where a deployer hands the contracts over, custody comes before the rights.
    let previous = env.reya.isHandedOver
      ? `invoke.${oft.step}_accept_proxy_admin`
      : null;
    for (const right of ["mint", "burn"]) {
      const name = `${oft.step}_allow_${right}`;
      out.push(
        ``,
        `[invoke.${name}]`,
        `target = ["<%= settings.${lane.token}ReyaErc20 %>"]`,
        `abi = "<%= settings.reyaTokenRightsAbi %>"`,
        `fromCall.func = "owner"`,
        `func = "addToFeatureFlagAllowlist"`,
        `args = ["<%= keccak256(hexlify('${right}')) %>", "<%= settings.${oft.contract} %>"]`,
        `depends = [${[previous ?? "var.layerzero_collateral_ofts", "var.collateral_oft_abis", "var.collateral_oft_lanes"].map((d) => `"${d}"`).join(", ")}]`,
      );
      previous = `invoke.${name}`;
    }
  }
  return out.join("\n") + "\n";
}

/** The steps that take the OFT a lane ran on before off the Periphery and off its token's two lists. */
function retiredOftsFile(env) {
  const out = [
    HEADER,
    `###############################################################################`,
    `# The OFTs these lanes ran on before: off the Periphery and off the tokens`,
    `#`,
    `# Included by the omnibus, in the release that brings in the new OFTs. For each`,
    `# lane that names a \`RetiredOft\` in lanes.toml, three owner calls:`,
    `#   1. the Periphery stops trusting it (authorizedOFT). An OFT on that list is`,
    `#      trusted in full, so the list holds the OFTs in use and no other. This`,
    `#      waits for the lane's route to point at the new OFT.`,
    `#   2. it loses the right to mint its token,`,
    `#   3. and the right to burn it. Both wait for the new OFT to hold its own.`,
    `#`,
    `# After them the old OFT can neither create nor destroy the token, and nothing`,
    `# it delivers is credited. Its lockbox on the source chain is not touched:`,
    `# what that still holds stays there, and a deposit sent to it from then on`,
    `# is locked on the source chain and can never be minted on Reya.`,
    `###############################################################################`,
  ];
  for (const lane of env.lanes.filter((lane) => lane.retiresAnOft)) {
    const oft = ends(env, lane)[1];
    const retired = `<%= settings.${lane.name}RetiredOft %>`;
    const step = `${snake(lane.name)}_retired_oft`;
    out.push(
      ``,
      `[invoke.${step}_disallow_on_periphery]`,
      `target = ["PeripheryProxy"]`,
      `fromCall.func = "owner"`,
      `func = "removeFromFeatureFlagAllowlist"`,
      `args = ["<%= keccak256(hexlify('authorizedOFT')) %>", "${retired}"]`,
      `depends = ["invoke.periphery_set_${snake(lane.name)}_oft_route", "var.collateral_oft_lanes"]`,
    );
    let previous = `invoke.${oft.step}_allow_burn`;
    for (const right of ["mint", "burn"]) {
      const name = `${step}_revoke_${right}`;
      out.push(
        ``,
        `[invoke.${name}]`,
        `target = ["<%= settings.${lane.token}ReyaErc20 %>"]`,
        `abi = "<%= settings.reyaTokenRightsAbi %>"`,
        `fromCall.func = "owner"`,
        `func = "removeFromFeatureFlagAllowlist"`,
        `args = ["<%= keccak256(hexlify('${right}')) %>", "${retired}"]`,
        `depends = ["${previous}", "var.collateral_oft_abis", "var.collateral_oft_lanes"]`,
      );
      previous = `invoke.${name}`;
    }
  }
  return out.join("\n") + "\n";
}

const ROLES = [
  ["RateLimitManager", "RATE_LIMITER_MANAGER_ROLE", "rate_limit_manager"],
  ["Pauser", "PAUSER_ROLE", "pauser"],
  ["Unpauser", "UNPAUSER_ROLE", "unpauser"],
];

function handoverEntry(env, chain) {
  const out = [
    HEADER,
    `###############################################################################`,
    `# The handover of the collateral lanes' contracts on ${chain.name} (chain ${chain.chainId}),`,
    `# from the account that deployed them to ${chain.name}FinalAdmin`,
    `#`,
    `# Sent by the deployer, which is still each contract's admin: it gives the`,
    `# three operating roles to their final holders and takes its own back, moves`,
    `# the fee deposit, and names the final admin for the admin role and for the`,
    `# proxy admin. Both of those move in two steps, so nothing changes hands`,
    `# until the final admin accepts (accept_steps.toml). The LayerZero delegate`,
    `# follows the admin role by itself.`,
    `#`,
    `# It comes after the peers, and after our own check and LayerZero's review of`,
    `# the lanes as they will run.`,
    `#`,
    `# Only the lanes that ../${HANDOVER_LANES} names as on their way are`,
    `# here. A lane it does not name is still the deployer's. A lane it says is`,
    `# through the handover has nothing left to send, and its steps are gone.`,
    `###############################################################################`,
    `include = ["../commons_handover.toml", "../../abis.toml", "../chains.toml", "../stages.toml"]`,
    ``,
    `[pull.lanes]`,
    `source = "<%= settings.collateralLanesRecord %>"`,
    `depends = ["var.collateral_oft_stages"]`,
    ``,
  ];
  for (const end of endsOnTheirWay(env, chain)) {
    const oapp = `<%= imports.lanes.settings.${end.contract} %>`;
    let previous = null;
    const step = (name, func, args, comment) => {
      out.push(
        ...(comment ? [comment] : []),
        `[invoke.${end.step}_${name}]`,
        `target = ["${oapp}"]`,
        `abi = "<%= settings.collateralOftHandoverAbi %>"`,
        `fromCall.func = "defaultAdmin"`,
        `func = "${func}"`,
        `args = [${args.map((arg) => `"${arg}"`).join(", ")}]`,
        `depends = [${[previous ?? "pull.lanes", "var.collateral_oft_abis", "var.collateral_oft_chains"].map((d) => `"${d}"`).join(", ")}]`,
        ``,
      );
      previous = `invoke.${end.step}_${name}`;
    };
    out.push(
      `#####################################`,
      `# ${end.contract}`,
      `#####################################`,
    );
    for (const [key, role, label] of ROLES) {
      chain.finalRoles[key].forEach((holder, index) =>
        step(`grant_final_${label}_${index + 1}`, "grantRole", [
          `<%= keccak256(hexlify('${role}')) %>`,
          `<%= settings.${holder} %>`,
        ]),
      );
    }
    for (const [key, role, label] of ROLES) {
      chain.roles[key].forEach((holder, index) =>
        step(
          `revoke_${label}_${index + 1}`,
          "revokeRole",
          [`<%= keccak256(hexlify('${role}')) %>`, `<%= settings.${holder} %>`],
          index === 0 && key === "RateLimitManager"
            ? `# The holders of the setup give their roles back. No account may be both one of them and a final holder.`
            : null,
        ),
      );
    }
    step("set_fee_deposit", "setFeeDeposit", [
      `<%= settings.${chain.name}FinalFeeDeposit %>`,
    ]);
    step(
      "begin_admin_transfer",
      "beginDefaultAdminTransfer",
      [`<%= settings.${chain.name}FinalAdmin %>`],
      `# The first of two steps. The deployer stays the admin until the final admin accepts.`,
    );
    out.push(
      `[invoke.${end.step}_transfer_proxy_admin]`,
      `target = ["<%= imports.lanes.settings.${end.contract}ProxyAdmin %>"]`,
      `abi = "<%= settings.proxyAdmin2StepAbi %>"`,
      `fromCall.func = "owner"`,
      `func = "transferOwnership"`,
      `args = ["<%= settings.${chain.name}FinalAdmin %>"]`,
      `depends = ["${previous}"]`,
      ``,
    );
  }
  return out.join("\n");
}

function acceptStepsFile(env, chain) {
  const out = [
    HEADER,
    `###############################################################################`,
    `# The final admin of ${chain.name} accepts the collateral lanes' contracts`,
    `#`,
    `# Two calls per contract: the admin role, which brings the LayerZero delegate`,
    `# with it, and the proxy admin. Each is sent by whoever the handover named,`,
    `# read from the contract, so a call for anyone else is never built.`,
    `#`,
    ...(chain.isReya
      ? [
          `# Every lane that ../${HANDOVER_LANES} has at \`acceptance\` or past it is`,
          `# here, also one that is through: a release keeps the steps of the releases`,
          `# before it. A lane at \`handover\` is not: its OFT may not be handed over yet.`,
        ]
      : [
          `# Only the lanes that ../${HANDOVER_LANES} names as on their way are`,
          `# here, as in handover.toml.`,
        ]),
    `#`,
    chain.isReya
      ? `# On Reya the omnibus includes this file, and the Safe sends the steps in a\n# release. An OFT is accepted before it is given its rights on its token\n# (token_rights.toml), and the lanes are read back in between: USDe's\n# acceptance is a release of its own. It reads each address from the\n# settings the omnibus defines.`
      : `# accept.toml beside this file builds it, and defines each address from\n# Cannon's record of the lanes package.`,
    `###############################################################################`,
  ];
  for (const end of acceptEndsOn(env, chain)) {
    out.push(
      ``,
      `[invoke.${end.step}_accept_admin]`,
      `target = ["<%= settings.${end.contract} %>"]`,
      `abi = "<%= settings.collateralOftHandoverAbi %>"`,
      `fromCall.func = "pendingDefaultAdmin"`,
      `func = "acceptDefaultAdminTransfer"`,
      `args = []`,
      `depends = ["var.collateral_oft_accept", "var.collateral_oft_abis"]`,
      ``,
      `[invoke.${end.step}_accept_proxy_admin]`,
      `target = ["<%= settings.${end.contract}ProxyAdmin %>"]`,
      `abi = "<%= settings.proxyAdmin2StepAbi %>"`,
      `fromCall.func = "pendingOwner"`,
      `func = "acceptOwnership"`,
      `args = []`,
      `depends = ["invoke.${end.step}_accept_admin"]`,
    );
  }
  return out.join("\n") + "\n";
}

function acceptEntry(env, chain) {
  return (
    [
      HEADER,
      `###############################################################################`,
      `# The acceptance of the collateral lanes' contracts on ${chain.name} (chain ${chain.chainId}),`,
      `# by ${chain.name}FinalAdmin`,
      `#`,
      `# A multisig sends these, so a build with the deployer's key stops here and`,
      `# its record is what the multisig's transaction is staged from.`,
      `###############################################################################`,
      `include = ["../commons_accept.toml", "../../abis.toml", "../stages.toml", "accept_steps.toml"]`,
      ``,
      `[pull.lanes]`,
      `source = "<%= settings.collateralLanesRecord %>"`,
      `depends = ["var.collateral_oft_stages"]`,
      ``,
      `[var.collateral_oft_accept]`,
      ...acceptEndsOn(env, chain).flatMap((end) => [
        `${end.contract} = "<%= imports.lanes.settings.${end.contract} %>"`,
        `${end.contract}ProxyAdmin = "<%= imports.lanes.settings.${end.contract}ProxyAdmin %>"`,
      ]),
      `depends = ["pull.lanes"]`,
    ].join("\n") + "\n"
  );
}

/**
 * The revisions of every lane end's limits: what the environment's file holds, plus the limits the settings ask
 * for now where they are not an end's latest. A contract the file does not know starts its list.
 */
function limitRevisions(env) {
  const file = path.join(env.dir, LIMIT_REVISIONS);
  const kept = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : {};
  const revisions = {};
  for (const lane of env.lanes) {
    for (const end of ends(env, lane)) {
      const had = kept[end.contract] ?? [];
      if (
        !Array.isArray(had) ||
        had.some((entry) => !/^[0-9a-f]{8}$/.test(entry))
      )
        throw new Error(
          `${env.environment}: ${LIMIT_REVISIONS} holds something else than fingerprints for ${end.contract}`,
        );
      revisions[end.contract] = nextRevisions(
        had,
        limitsFingerprint(env, lane, end.side === "Lockbox"),
      );
    }
  }
  return revisions;
}

function limitRevisionsFile(env) {
  return (
    JSON.stringify(
      {
        "//": [
          "Rendered by packages/tomls/scripts/render-collateral-oft.mjs, and read by it: do not edit.",
          "Per lane end, the fingerprint of every set of limits it has had, in order. The step that brings a",
          "lane's usage up to date before its limits change is named after the latest entry and, from the second",
          "on, its number, so no change of limits ever reuses a name Cannon has marked as run. Rendering after a",
          "change of limits adds an entry. Once an environment is deployed, a line here is never changed or",
          "removed: that would hand a later change a name that has run. Before its first deployment the file can",
          "be deleted and rendered again, which starts every list over.",
        ],
        ...env.limitRevisions,
      },
      null,
      2,
    ) + "\n"
  );
}

/** Every rendered file of an environment, by its path relative to the environment's folder. */
export async function render(environment, from = {}) {
  const env = readEnvironment(environment, from);
  env.limitRevisions = limitRevisions(env);
  const files = { [LIMIT_REVISIONS]: limitRevisionsFile(env) };
  for (const chain of env.chains) {
    const folder = snake(chain.name);
    files[`${folder}/wiring.toml`] = wiringFile(env, chain);
    files[`${folder}/lanes.toml`] = lanesEntry(env, chain);
    files[`${folder}/peers.toml`] = peersEntry(env, chain);
    for (const end of endsOn(env, chain))
      files[`${folder}/lane_${snake(end.lane.name)}.toml`] = laneFile(env, end);
  }
  files[`${snake(env.reya.name)}/token_rights.toml`] = tokenRightsFile(env);
  if (env.lanes.some((lane) => lane.retiresAnOft))
    files[`${snake(env.reya.name)}/retired_ofts.toml`] = retiredOftsFile(env);
  for (const chain of env.chains.filter((chain) => chain.isHandedOver)) {
    const folder = snake(chain.name);
    // A chain with no lane on its way through the handover has nothing to hand over, and no file for it.
    if (endsOnTheirWay(env, chain).length > 0)
      files[`${folder}/handover.toml`] = handoverEntry(env, chain);
    // On Reya the omnibus includes the steps, so that the Safe sends them with the rest of its release. The file
    // is there from the start, with no step while no lane is in the handover.
    if (chain.isReya || acceptEndsOn(env, chain).length > 0)
      files[`${folder}/accept_steps.toml`] = acceptStepsFile(env, chain);
    if (!chain.isReya && acceptEndsOn(env, chain).length > 0)
      files[`${folder}/accept.toml`] = acceptEntry(env, chain);
  }

  // The repository's own formatting of each kind of file, also for a copy of the settings that lies outside it.
  for (const [file, text] of Object.entries(files)) {
    const options = await prettier.resolveConfig(
      path.join(root, "src/collateral_oft", environment, file),
    );
    files[file] = await prettier.format(text, {
      ...options,
      filepath: path.join(env.dir, file),
    });
  }
  return { env, files };
}

/** The files on disk that differ from the rendered ones, or that are no longer rendered at all. */
export async function drift(environment, from = {}) {
  const { env, files } = await render(environment, from);
  const different = Object.entries(files)
    .filter(
      ([file, text]) =>
        !fs.existsSync(path.join(env.dir, file)) ||
        fs.readFileSync(path.join(env.dir, file), "utf8") !== text,
    )
    .map(([file]) => file);
  const stale = env.chains
    .map((chain) => snake(chain.name))
    .flatMap((folder) =>
      fs.existsSync(path.join(env.dir, folder))
        ? fs
            .readdirSync(path.join(env.dir, folder))
            .map((file) => `${folder}/${file}`)
        : [],
    )
    .filter((file) => !(file in files));
  return { env, files, different, stale };
}

/** Writes every rendered file of an environment, and removes the ones that are no longer rendered. */
export async function writeFiles(environment, from = {}) {
  const { env, files, stale } = await drift(environment, from);
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(env.dir, file)), { recursive: true });
    fs.writeFileSync(path.join(env.dir, file), text);
  }
  for (const file of stale) fs.rmSync(path.join(env.dir, file));
  return { env, files, stale };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const usage =
    "Usage: render-collateral-oft.mjs <environment> [--write] [--settings <folder>]";
  const [environment, ...flags] = process.argv.slice(2);
  let write = false;
  let settings;
  for (let i = 0; i < flags.length; i += 1) {
    if (flags[i] === "--write") write = true;
    else if (flags[i] === "--settings" && flags[i + 1]) settings = flags[++i];
    else {
      console.error(usage);
      process.exit(2);
    }
  }
  if (!environment) {
    console.error(usage);
    process.exit(2);
  }
  if (write) {
    const { files, stale } = await writeFiles(environment, { settings });
    console.log(
      `${environment}: wrote ${Object.keys(files).length} files, removed ${stale.length}.`,
    );
    process.exit(0);
  }
  const { files, different, stale } = await drift(environment, { settings });
  if (different.length || stale.length) {
    for (const file of different) console.error(`out of date: ${file}`);
    for (const file of stale) console.error(`no longer rendered: ${file}`);
    process.exit(1);
  } else {
    console.log(
      `${environment}: ${Object.keys(files).length} rendered files are up to date.`,
    );
  }
}
