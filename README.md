# Singularity Protocol

Singularity Protocol is a research prototype for verifiable AI compute. It explores how a buyer could specify a job, verify evidence from distributed workers, and settle payment on Solana under rules agreed at submission.

[Live site](https://singularityprotocol.live/) · [Simulator](https://singularityprotocol.live/simulator.html) · [Whitepaper](whitepaper.md)

## Simulator

The site runs in the browser. Job execution, worker reputation, quorum decisions, costs, and payouts are modeled. The Solana settlement workflow is a protocol proposal.

| Lab | What to try |
| --- | --- |
| [Quorum Lab](https://singularityprotocol.live/simulator.html#quorum-lab) | Change verifier votes and availability to see how they affect quorum and payout eligibility. |
| [Redundant Compute](https://singularityprotocol.live/simulator.html#redundant-compute) | Run a deterministic job on two browser workers and trigger a third run when they disagree. |
| [Execution Replay](https://singularityprotocol.live/simulator.html#execution-replay) | Inspect worker outputs, decision events, and modeled payouts from a run. |
| [Compute Dispute Arena](https://singularityprotocol.live/simulator.html#compute-dispute) | Review the evidence behind conflicting worker outputs. |
| [Compute Audit Lab](https://singularityprotocol.live/simulator.html#compute-audit) | Vary the number of job chunks sampled and see how often audits catch faults. |
| [Verification Budget](https://singularityprotocol.live/simulator.html#verification-budget) | Compare audit strategies with the same budget and workload. |
| [Checkpoint Recovery Lab](https://singularityprotocol.live/simulator.html#checkpoint-recovery) | Compare time and cost when a replacement worker resumes from a checkpoint or restarts. |
| [Worker Reputation Lab](https://singularityprotocol.live/simulator.html#worker-reputation) | See how lowest-bid, reputation-weighted, and redundant routing respond when a worker starts failing. |

The simulator also includes a Poincaré disk visualization of the modeled worker network.

## Run locally

From the repository root, serve the static files with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local simulator](http://127.0.0.1:8000/simulator.html). The labs require no package installation or wallet connection.

## Release history and license

The first 20 commits were reconstructed from archived Vercel production snapshots. Each recovered commit identifies its source deployment.

The source is available under the [MIT License](LICENSE). The project derives from [33rd Tree Labs](https://github.com/0xplayboi-ian/33rd-tree-labs).
