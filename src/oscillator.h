#ifndef OSCILLATOR_H
#define OSCILLATOR_H

#include "wave.h"

/* The harmonic oscillator V = omega^2 x^2 / 2 (hbar = m = 1, handbook page 7). */

/* Where oscillator_levels writes: `count` energies into `energy`. */
typedef struct {
    int count;
    double *energy;
} LevelsOut;

/* The out.count lowest eigenvalues of the grid Hamiltonian -1/2 psi'' + V psi on `grid` (hard
 * walls at both ends, second differences), found by Sturm-sequence bisection to a relative 1e-12
 * and written in increasing order into out.energy. Returns 0, or -1 for fewer than 3 points, a
 * non-positive spacing, or a count outside 1..grid.n. */
int oscillator_levels(Grid grid, double omega, LevelsOut out);

/* Replaces the potential of w with omega^2 x^2 / 2. */
void oscillator_set_well(Wave *w, double omega);

/* The coherent state: the ground state of the well moved to x0 and given momentum p0
 * (a normalised Gaussian of width sigma^2 = 1 / (2 omega)). */
void oscillator_coherent(Wave *w, double omega, double x0, double p0);

/* A sudden push: multiplies psi by exp(i dp x), adding dp to the mean momentum. */
void oscillator_kick(Wave *w, double dp);

#endif
