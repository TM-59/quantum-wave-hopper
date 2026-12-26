#ifndef WELL_H
#define WELL_H

#include "oscillator.h"

/* The finite square well V = -depth for |x| < half_width, 0 outside (hbar = m = 1, handbook
 * page 8). */
typedef struct {
    double depth, half_width;
} WellSpec;

/* Number of eigenvalues of the grid Hamiltonian -1/2 psi'' + V psi on `grid` (hard walls at
 * both ends) below zero: the bound states the grid holds. Returns -1 for a bad grid or well. */
int well_count(Grid grid, WellSpec well);

/* The out.count lowest eigenvalues of the same Hamiltonian by Sturm bisection to a relative
 * 1e-12, in increasing order. Returns 0, or -1 for a bad grid or well or a count outside
 * 1..grid.n. */
int well_levels(Grid grid, WellSpec well, LevelsOut out);

#endif
