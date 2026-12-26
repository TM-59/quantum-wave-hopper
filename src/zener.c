#include "zener.h"

#include <math.h>

/* Interface only: every call reports failure until the model is written. */

int zener_lower(const ZenerSpec *spec, double t, ZenerState *s)
{
    (void)spec;
    (void)t;
    (void)s;
    return -2;
}

int zener_advance(const ZenerSpec *spec, ZenerSpan span, ZenerState *s)
{
    (void)spec;
    (void)span;
    (void)s;
    return -2;
}

double zener_upper(const ZenerSpec *spec, double t, const ZenerState *s)
{
    (void)spec;
    (void)t;
    (void)s;
    return -1.0;
}

double zener_norm(const ZenerState *s)
{
    (void)s;
    return NAN;
}

double zener_sweep(const ZenerSpec *spec, double reach, int steps)
{
    (void)spec;
    (void)reach;
    (void)steps;
    return -1.0;
}
