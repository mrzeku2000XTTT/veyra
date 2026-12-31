// kaspanet/rusty-kaspa pq 760d7eaf2d859ca0795f079a1bd5ae94a03abd20
export const chain = "kaspa-testnet-14";
export const genesis = "e57e61e05713a0c6a91e09caf97d43659a3e8e422db73135f4be4d75f2f3a842";
export const scope = "chess.play";
export function formatChallenge({ origin, address, publicKey, expiresAt, nonce, challengeId }) {
  return ["Veyra sign-in", `Origin: ${origin}`, `Network: ${chain}`, `Genesis: ${genesis}`,
    "Proof: Kaspa Schnorr personal message", `Address: ${address}`, `Public key: ${publicKey}`,
    `Scope: ${scope}`, `Expires: ${expiresAt}`, `Nonce: ${nonce}`, `Challenge: ${challengeId}`].join("\n");
}
export function matchesTN14(c, identity, origin, now = Date.now()) {
  const expiry = Date.parse(c.expiresAt);
  return c.scope === scope && c.address === identity.address && expiry > now && expiry <= now + 95000 &&
    /^[a-f0-9]{32}$/.test(c.nonce) && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(c.challengeId)
    && c.message === formatChallenge({ ...c, ...identity, origin });
}
export function validateNode(dag, node) {
  if(dag.networkName !== chain || node.isSynced !== true || !/^\d+$/.test(String(dag.blockCount)))
    throw new Error("The provider did not confirm a synced TN14 node.");
  return {network:chain, blocks:String(dag.blockCount), version:String(node.serverVersion).slice(0,32)};
}
