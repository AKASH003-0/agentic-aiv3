/**
 * Signature element: a calm ringed planet drifting in space.
 * Pure CSS (no WebGL) so it renders identically in SSR + all browsers.
 */
export function AgentOrb({ size = 108 }: { size?: number }) {
  return (
    <div className="relative flex items-center justify-center">
      {/* soft nebula halo — deliberately low glow */}
      <div
        className="orb-pulse pointer-events-none absolute rounded-full blur-3xl"
        style={{
          width: size * 2.2,
          height: size * 2.2,
          background: "radial-gradient(circle, oklch(0.55 0.13 268 / 22%), transparent 68%)",
        }}
        aria-hidden
      />

      {/* orbit ring */}
      <div
        className="orbit-slow pointer-events-none absolute rounded-full"
        style={{
          width: size * 1.85,
          height: size * 0.62,
          border: "1px solid oklch(0.8 0.05 260 / 18%)",
          transform: "rotate(-18deg)",
        }}
        aria-hidden
      />

      <div className="orb-float relative" style={{ width: size, height: size }}>
        {/* planet body */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 32% 28%, oklch(0.72 0.09 262) 0%, oklch(0.44 0.09 268) 30%, oklch(0.22 0.06 270) 66%, oklch(0.11 0.03 270) 100%)",
            boxShadow:
              "inset -12px -14px 30px oklch(0 0 0 / 70%), inset 5px 5px 14px oklch(1 0 0 / 12%), 0 22px 50px -22px oklch(0 0 0 / 80%)",
          }}
        />
        {/* terminator + atmosphere rim */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ boxShadow: "inset 0 0 0 1px oklch(0.85 0.06 250 / 16%)" }}
        />
        {/* slow surface drift */}
        <div className="orb-spin absolute inset-0 overflow-hidden rounded-full opacity-30 blur-[5px]">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, oklch(0.85 0.05 250 / 22%) 60deg, transparent 140deg, oklch(0.7 0.09 280 / 20%) 230deg, transparent 320deg)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
