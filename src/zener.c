#include "zener.h"

#include <math.h>

static int valid(const ZenerSpec *spec)
{
    return spec->gap > 0.0 && isfinite(spec->gap) && spec->rate > 0.0 && isfinite(spec->rate);
}

/* The lower level of H(t) = a sigma_z + g sigma_x, a = rate t / 2, is (-sin(th/2), cos(th/2))
 * with tan th = g / a, th from 0 (far after the crossing) to pi (far before it). */
static double mixing(const ZenerSpec *spec, double t)
{
    return atan2(spec->gap, 0.5 * spec->rate * t);
}

int zener_lower(const ZenerSpec *spec, double t, ZenerState *s)
{
    if (!valid(spec) || !isfinite(t)) {
        return -1;
    }
    double half = 0.5 * mixing(spec, t);
    s->re[0] = -sin(half);
    s->re[1] = cos(half);
    s->im[0] = 0.0;
    s->im[1] = 0.0;
    return 0;
}

int zener_advance(const ZenerSpec *spec, ZenerSpan span, ZenerState *s)
{
    if (!valid(spec) || span.steps < 1 || !isfinite(span.from) || !isfinite(span.to)) {
        return -1;
    }
    double dt = (span.to - span.from) / span.steps;
    for (int n = 0; n < span.steps; n++) {
        /* exp(-i (a sigma_z + g sigma_x) dt) = cos(w dt) - i sin(w dt) (a sigma_z + g sigma_x) / w
         */
        double a = 0.5 * spec->rate * (span.from + (n + 0.5) * dt), g = spec->gap;
        double w = sqrt(a * a + g * g), c = cos(w * dt), k = sin(w * dt) / w;
        double r0 = s->re[0], i0 = s->im[0], r1 = s->re[1], i1 = s->im[1];
        s->re[0] = c * r0 + k * (a * i0 + g * i1);
        s->im[0] = c * i0 - k * (a * r0 + g * r1);
        s->re[1] = c * r1 + k * (g * i0 - a * i1);
        s->im[1] = c * i1 - k * (g * r0 - a * r1);
    }
    return 0;
}

double zener_upper(const ZenerSpec *spec, double t, const ZenerState *s)
{
    if (!valid(spec) || !isfinite(t)) {
        return NAN;
    }
    /* The upper level is (cos(th/2), sin(th/2)). */
    double half = 0.5 * mixing(spec, t), c = cos(half), k = sin(half);
    double re = c * s->re[0] + k * s->re[1], im = c * s->im[0] + k * s->im[1];
    return re * re + im * im;
}

double zener_norm(const ZenerState *s)
{
    return s->re[0] * s->re[0] + s->im[0] * s->im[0] + s->re[1] * s->re[1] + s->im[1] * s->im[1];
}

double zener_sweep(const ZenerSpec *spec, double reach, int steps)
{
    ZenerState s;
    if (!valid(spec) || !(reach > 0.0) || !isfinite(reach) || steps < 1) {
        return NAN;
    }
    double end = reach / spec->rate;
    if (zener_lower(spec, -end, &s) != 0 ||
        zener_advance(spec, (ZenerSpan){-end, end, steps}, &s) != 0) {
        return NAN;
    }
    return zener_upper(spec, end, &s);
}
