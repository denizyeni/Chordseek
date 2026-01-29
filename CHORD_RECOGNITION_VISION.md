# Chord Recognition — To-do / Vision

Date: 2025-10-03

This file collects prioritized ideas and tasks to improve chord recognition accuracy. Keep this as the single reference for next work sessions.

---

## High-level summary

Prioritize small, high-ROI changes first (normalization, smoothing, silence threshold), then add feature improvements (key detection, HPSS, pitch/bass), and finally add temporal models, ML, or source separation for larger gains.

---

## Tasks (ordered)

1. Normalize templates + HPCP cutoff (in-progress)
- L2-normalize all chord templates at init; L2-normalize incoming HPCP vectors before matching.
- Add silence/noise cutoff: skip frames where max HPCP < threshold.
- Tie to `scripts/essentia-integration.js` entry points and unit-check with a small sample audio file.

2. Temporal smoothing
- Implement EMA and optional short median filtering across 3–5 frames for HPCP before chord matching.
- Add tunable `smoothingAlpha` and unit tests to evaluate latency vs stability trade-offs.

3. Use Essentia Key detection
- Call `Essentia.Key` on beat/measure windows or periodically (e.g., every 1s).
- Bias scoring toward diatonic chords when key confidence is high.
- Cache detected key with strength and temporal smoothing to avoid oscillation.

4. HPSS harmonic-only HPCP
- Run `Essentia.HPSS` or harmonic extraction and compute HPCP from the harmonic component to suppress drums/percussive contamination.
- Compare accuracy against raw HPCP to measure benefit.

5. Predominant pitch / bass detection
- Use `PredominantPitch` or `PredominantPitchMelodia` to detect melody and bass notes.
- Use bass pitch to resolve root/inversion and to label slash chords (e.g., C/E).
- Suppress frames dominated by melody when necessary.

6. Beat-synchronous averaging
- Detect beats with `Essentia.BeatTracker` and average HPCP over beat windows to get robust chord snapshots.
- Evaluate per-genre effects and fallback to fixed-window averaging when beat detection fails.

7. Weighted & inversion-aware templates
- Create chord templates that emphasize roots and thirds over ornaments (tune weights per-genre).
- Add inversion-aware templates or use detected bass pitch to mark slash chords.
- Include common guitar voicings and power chords in template set.

8. Enharmonic mapping
- Canonicalize note names (A# ↔ Bb, etc.) to avoid mismatches between key tonic and template roots.
- Maintain a mapping table and apply when comparing key tonic and chord roots.

9. HMM/Viterbi temporal model
- Implement an HMM with a chord transition matrix (music-informed priors) and Viterbi decoding to smooth the chord sequence.
- Tune transition probabilities per-style presets (pop/rock/jazz).

10. Multi-resolution HPCP fusion
- Compute HPCP at multiple FFT/frame sizes and fuse results (e.g., weighted average or learned fusion) so the system handles both transients and sustained harmony.

11. Transient-aware gating
- Detect onsets/attacks and ignore or down-weight frames during the first 10–200 ms after an onset to avoid transient-driven misclassifications for strummed instruments.

12. Source separation (optional)
- Experiment with source separation (Spleeter/Demucs) server-side or optional client-side WASM to isolate guitar and bass for much higher chord accuracy.
- Mark this as heavy / opt-in due to compute cost.

13. Replace ScriptProcessorNode
- Replace deprecated `ScriptProcessorNode` with `AudioWorklet` or move heavy processing to a Web Worker to reduce main-thread stalls and improve timing/latency stability in the browser extension context.

14. Metrics, dataset & telemetry
- Add logging, confusion matrices, and a small debug HUD showing HPCP heatmaps.
- Evaluate against public chord datasets (Isophonics / McGill Billboard).
- Capture optional user corrections for on-device fine-tuning and build a labeled dataset for model training.

---

## Guitar-specific / domain tweaks

- Guitar tuning detection: estimate global tuning offset (cents) with PredominantPitch and shift mapping to align HPCP buckets.
- Capo & capo-shift detection: provide UI hint or auto-detect via repeated pitch offsets; adjust root mapping accordingly.
- Common voicings & open-string emphasis: include templates for open-guitar voicings and 6-string reduced voicings to match real playing patterns.
- Slash-chords & partial chords: detect root from bass and label inversions; detect 5 or power chords reliably for distorted guitar.

---

## Quick checklist (get started in one day)

- L2-normalize templates + normalize incoming HPCP + silence threshold.
- Add simple EMA smoothing (alpha ~0.5) and test latency/lag tradeoff.
- Call `Essentia.Key` every 1s and bias template scoring slightly for diatonic chords.
- Replace `ScriptProcessorNode` or move heavy processing to a worker.
- Add per-frame confidence logging and a mini debug HUD to inspect failure cases.

---

## Notes & tuning hints

- Smoothing alpha: 0.4–0.8 (lower = smoother but more lag).
- Key boost multiplier: small (1.05–1.2) to avoid forcing wrong chords.
- Silence cutoff: e.g., max HPCP < 0.05 (tune on your data).
- Enharmonic equivalences must be handled if your Key detector returns different spellings than your templates.

---

If you want this converted into smaller PR tasks or code scaffolds (AudioWorklet, EMA patch, Key-call example, or HMM scaffold), say which item to start and I can scaffold just that next.
