#ifndef BLOCH_H
#define BLOCH_H

#include <complex.h>

/* Bloch oscillations (handbook page 10): a particle hopping along a chain of sites under a
 * constant force,
 *     H = -hop sum (|n><n+1| + |n+1><n|) - force sum (n - centre) |n><n|,
 * in units with hbar = 1 and the distance between sites 1. */
enum { BLOCH_SITES = 512 };

typedef struct {
    int sites;    /* 32 .. BLOCH_SITES; the chain ends in walls */
    double hop;   /* above 0 */
    double force; /* at least 0, pushing towards higher site numbers */
} BlochSpec;

/* A Gaussian packet in the middle of the chain. */
typedef struct {
    double width;      /* standard deviation of the probability, in sites; above 0 */
    double wavenumber; /* phase advance per site, -pi .. pi */
} BlochPacket;

typedef struct {
    BlochSpec spec;
    double time;
    double complex psi[BLOCH_SITES];
    double complex start[BLOCH_SITES]; /* the packet as it was placed */
} BlochChain;

/* Places the packet on the chain. Returns 0, or -1 for a spec or packet out of range. */
int bloch_init(BlochChain *chain, const BlochSpec *spec, BlochPacket packet);

/* One Crank-Nicolson step of length dt (unitary). Returns 0, or -1 for a bad dt. */
int bloch_step(BlochChain *chain, double dt);

/* The mean position, in sites from the middle of the chain. */
double bloch_position(const BlochChain *chain);

/* The total probability. */
double bloch_norm(const BlochChain *chain);

/* The probability of finding the particle in the state it started in. */
double bloch_return(const BlochChain *chain);

#endif
