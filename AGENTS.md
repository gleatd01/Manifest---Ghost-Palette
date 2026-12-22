# Agent Instructions

## HARD RULE: Never make up notes for any song (`/piano/`, `/pianoteacher/`, and any future music feature)

Every note, rhythm, chord, and hand part in a song must come from the real, traditional/published sheet music (public-domain source or the user's supplied score). Do not invent, guess, or auto-generate musical content.

**Forbidden:**
- Inventing melody notes, rhythms, lyrics alignment, or fingerings that are not in the source score.
- Auto-generating a left-hand / bass part from chord symbols (e.g. "C chord -> C3"). Left-hand notes exist only if the source score has them.
- Filling gaps, "simplifying", transposing, or extending a song with notes not in the source, unless the user explicitly asks for it and it is labeled as an arrangement.
- Adding a song when its notes cannot be verified against a real source.

**Required:**
- Cite the source (composer/tradition, year, edition) in the song's metadata or comments.
- If a part is unknown or unavailable, leave it out (e.g. no left hand) and say so, rather than guessing.
- Song data must be explicit. `lhNote` is only set on notes taken from a written bass part. The app only enables the Left Hand toggle for songs that have such notes (`lhExplicit`).
- If unsure whether a note is correct, ask the user instead of guessing.

This rule applies to all future work and overrides convenience.
