#ifndef ZENER_H
#define ZENER_H

/* The Landau-Zener problem (handbook page 9): a two-level system whose two uncoupled energies
 * cross at a constant rate,
 *     H(t) = [ +rate t / 2    gap      ]
 *            [  gap          -rate t / 2 ],
 * in units with hbar = 1. `gap` is the coupling (half the smallest distance between the two
 * levels), `rate` the rate at which the uncoupled energies separate. */
typedef struct {
    double gap;  /* above 0 */
    double rate; /* above 0 */
} ZenerSpec;

/* Amplitudes on the two uncoupled states. */
typedef struct {
    double re[2];
    double im[2];
} ZenerState;

/* Puts the system on the lower level of H(t). Returns 0, or -1 for a spec or time out of range. */
int zener_lower(const ZenerSpec *spec, double t, ZenerState *s);

typedef struct {
    double from;
    double to;
    int steps; /* at least 1 */
} ZenerSpan;

/* Advances the Schroedinger equation i d psi / dt = H(t) psi over the span: each step applies
 * the exact exponential of H at the middle of the step, so the norm is kept to rounding.
 * Returns 0, or -1 for bad input. */
int zener_advance(const ZenerSpec *spec, ZenerSpan span, ZenerState *s);

/* The probability of finding the system on the upper level of H(t). NaN for bad input. */
double zener_upper(const ZenerSpec *spec, double t, const ZenerState *s);

/* The total probability, 1 for a normalised state. */
double zener_norm(const ZenerState *s);

/* One sweep through the crossing: starts on the lower level at -reach / rate (uncoupled energies
 * `reach` apart), ends at +reach / rate after `steps` steps, and returns the probability of
 * having jumped to the upper level. NaN for bad input. */
double zener_sweep(const ZenerSpec *spec, double reach, int steps);

#endif
