import { matchesTN14 } from "@/lib/tn14";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { issueChallenge, verifyChallenge } from "@/lib/server-fns";
import { createDisposableSigner, deriveAddress, isValidPublicKey, shortAddress } from "@/lib/signer";
import { writeToken } from "@/lib/session-store";
import ChallengeBox from "@/components/signin/ChallengeBox";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "disposable", label: "Disposable signer", hint: "Generated in this tab" },
  { id: "byo", label: "Bring your own", hint: "Fresh external login key only" },
];

export default function SignInFlow() {
  const navigate = useNavigate();
  const issueFn = useServerFn(issueChallenge);
  const verifyFn = useServerFn(verifyChallenge);

  const signerRef = useRef(null);
  const [mode, setMode] = useState("disposable");
  const [signer, setSigner] = useState(null);
  const [publicKeyInput, setPublicKeyInput] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  const derived = useMemo(() => {
    const key = publicKeyInput.trim();
    if (!isValidPublicKey(key)) return null;
    try {
      return deriveAddress(key);
    } catch {
      return null;
    }
  }, [publicKeyInput]);

  const reset = () => {
    setChallenge(null);
    setSignature("");
    setError("");
    setExpired(false);
  };

  useEffect(() => () => { signerRef.current?.destroy(); }, []);
  const switchMode = (next) => {
    signerRef.current?.destroy();
    if (next === mode) return;
    setMode(next);
    reset();
    setSigner(null);
    signerRef.current = null;
    setPublicKeyInput("");
  };

  const generate = () => {
    signerRef.current?.destroy();
    const created = createDisposableSigner();
    signerRef.current = created;
    setSigner({ address: created.address, publicKey: created.publicKey });
    reset();
  };

  const identity =
    mode === "disposable"
      ? signer
      : derived
        ? { address: derived, publicKey: publicKeyInput.trim().toLowerCase() }
        : null;

  const requestChallenge = async () => {
    if (!identity) return;
    setBusy(true);
    setError("");
    const result = await issueFn({
      data: {
        address: identity.address,
        publicKey: identity.publicKey,
        signerKind: mode,
        origin: window.location.origin,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (!matchesTN14(result, identity, window.location.origin)) {
      reset();
      setError("TN14 challenge mismatch or expired. Check the clock and site.");
      return;
    }
    setChallenge(result);
    setSignature("");
    setExpired(false);
  };

  const signHere = () => {
    if (!challenge || !signerRef.current) return;
    if (!matchesTN14(challenge, identity, window.location.origin)) {
      reset();
      setError("Challenge expired or changed. Request a fresh one.");
      return;
    }
    const key = signerRef.current;
    signerRef.current = null;
    setSignature(key.sign(challenge.message));
    setError("");
  };

  const verify = async () => {
    if (!challenge) return;
    setBusy(true);
    setError("");
    const result = await verifyFn({
      data: {
        challengeId: challenge.challengeId,
        signature: signature.trim(),
        origin: window.location.origin,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    writeToken(result.token);
    navigate({ to: "/chess" });
  };

  const canVerify = signature.trim().length === 128 && !expired && !busy;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:gap-16">
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={busy} onClick={() => switchMode(m.id)}
              className={cn(
                "rounded-sm border px-3.5 py-2 text-left transition-colors",
                mode === m.id
                  ? "border-primary bg-accent"
                  : "border-border hover:border-foreground/30",
              )}
            >
              <span className="block text-[12.5px] font-medium">{m.label}</span>
              <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                {m.hint}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-10">
          <p className="eyebrow">01 — Your signer</p>

          {mode === "disposable" ? (
            <div className="mt-3">
              {signer ? (
                <div className="panel p-4">
                  <dl className="grid gap-3">
                    <div>
                      <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                        Address
                      </dt>
                      <dd className="mt-1 break-all font-mono text-[12px]">{signer.address}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                        Public key
                      </dt>
                      <dd className="mt-1 break-all font-mono text-[12px]">{signer.publicKey}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 border-t border-border pt-3 text-[12px] leading-[1.7] text-muted-foreground">
                    {signature ? "Key retired. This signature can only open the requested session." :
                      "One login only. Signing retires this key. Never fund this address."}
                  </p>
                </div>
              ) : (
                <button type="button" onClick={generate} className="btn-primary mt-3">
                  Generate a signer
                </button>
              )}
            </div>
          ) : (
            <div className="mt-3">
              <label
                htmlFor="pubkey"
                className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground"
              >
                Your 32-byte public key (hex)
              </label>
              <input
                id="pubkey"
                value={publicKeyInput}
                onChange={(event) => {
                  setPublicKeyInput(event.target.value);
                  reset();
                }}
                placeholder="4f9c2b… 64 hex characters"
                spellCheck={false}
                className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-2.5 font-mono text-[11.5px] outline-none transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring"
              />
              {publicKeyInput.trim() && !derived && (
                <p className="mt-2 text-[12px] text-destructive">
                  That is not a 32-byte hex public key.
                </p>
              )}
              {derived && (
                <p className="mt-3 break-all font-mono text-[12px] text-muted-foreground">
                  derived address — <span className="text-foreground">{derived}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-10">
          <p className="eyebrow">02 — The challenge</p>
          {challenge ? (
            <div className="mt-3">
              <ChallengeBox
                message={challenge.message}
                expiresAt={challenge.expiresAt}
                onExpired={() => setExpired(true)}
              />
              {expired && (
                <p className="mt-2 text-[12px] text-destructive">
                  Challenge expired. Start over with a fresh login key.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 max-w-md text-[13px] leading-[1.7] text-muted-foreground">
              The server mints ninety seconds of authority, bound to your address, your key and the
              single scope <span className="font-mono text-[12px] text-foreground">chess.play</span>.
            </p>
          )}

          <button
            type="button"
            onClick={requestChallenge}
            disabled={!identity || busy || !!challenge}
            className="btn-ghost mt-4"
          >
            {busy && !challenge ? "Minting…" : challenge ? "Challenge issued" : "Request a challenge"}
          </button>
        </div>

        <div className="mt-10">
          <p className="eyebrow">03 — The signature</p>

          {mode === "disposable" ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={signHere}
                disabled={!challenge || expired || !!signature || busy}
                className="btn-primary"
              >
                Sign in this tab
              </button>
              {signature && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  Signed once · key retired
                </span>
              )}
            </div>
          ) : (
            <div className="mt-3">
              <label
                htmlFor="sig"
                className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground"
              >
                64-byte Schnorr signature (128 hex characters)
              </label>
              <textarea
                id="sig"
                value={signature}
                onChange={(event) => setSignature(event.target.value)}
                rows={3}
                spellCheck={false}
                placeholder="paste the signature your signer produced over the blake2b-256 digest"
                className="mt-2 w-full resize-none rounded-sm border border-input bg-card px-3 py-2.5 font-mono text-[11.5px] outline-none transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          )}

          <button
            type="button"
            onClick={verify}
            disabled={!canVerify}
            className="btn-primary mt-4"
          >
            {busy && challenge ? "Verifying…" : "Verify and open the session"}
          </button>

          {(challenge || error) && <button className="btn-ghost mt-3 ml-2" disabled={busy} type="button" onClick={() => switchMode(mode)}>
            Start over with a fresh key
          </button>}
          {error && <p className="mt-3 text-[12.5px] text-destructive">{error}</p>}
        </div>
      </div>

      <aside className="flex flex-col gap-6 lg:pt-2">
        <div>
          <p className="eyebrow">PQAI testnet · TN14</p>
          <p className="mt-2 text-[12.5px] leading-[1.75] text-muted-foreground">
            Each login needs a fresh key. Veyra checks a Schnorr personal message. Never use a one-time spending key to sign in.
          </p>
        </div>

        <div className="border-t border-border pt-5">
          <p className="eyebrow">Granted</p>
          <ul className="mt-2 space-y-1.5 font-mono text-[12px] text-muted-foreground">
            <li className="text-foreground">chess.play</li>
            <li>10 minutes</li>
            <li>no spending</li>
            <li>revocable</li>
          </ul>
        </div>

        <div className="border-t border-border pt-5">
          <p className="eyebrow">Not granted</p>
          <ul className="mt-2 space-y-1.5 font-mono text-[12px] text-muted-foreground">
            <li>mainnet anything</li>
            <li>transfers</li>
            <li>key export</li>
          </ul>
        </div>

        {signer && (
          <div className="border-t border-border pt-5">
            <p className="eyebrow">This tab's signer</p>
            <p className="mt-2 break-all font-mono text-[10px] text-muted-foreground">
              {shortAddress(signer.address)}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}