/**
 * Signature element: a lively, rotating "black diamond" metallic orb.
 * Pure CSS 3D (no WebGL) so it renders identically in SSR + all browsers.
 */
export function AgentOrb({ size = 104 }: { size?: number }) {
  return (
    <div className="relative flex items-center justify-center">
      {/* dotted radial field */}
      <div
        className="dot-field pointer-events-none absolute rounded-full"
        style={{ width: size * 3.1, height: size * 3.1 }}
        aria-hidden
      />
      {/* indigo glow */}
      <div
        className="orb-pulse pointer-events-none absolute rounded-full blur-3xl"
        style={{
          width: size * 1.9,
          height: size * 1.9,
          background:
            "radial-gradient(circle, oklch(0.58 0.21 279 / 45%), transparent 65%)",
        }}
        aria-hidden
      />

      <div className="orb-float relative" style={{ width: size, height: size }}>
        {/* sphere body */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 34% 30%, oklch(0.92 0.01 285) 0%, oklch(0.6 0.01 285) 18%, oklch(0.3 0.012 285) 46%, oklch(0.12 0.01 285) 78%, oklch(0.06 0.008 285) 100%)",
            boxShadow:
              "inset -10px -12px 26px oklch(0 0 0 / 85%), inset 6px 6px 16px oklch(1 0 0 / 18%), 0 24px 50px -18px oklch(0 0 0 / 90%), 0 0 40px oklch(0.58 0.21 279 / 30%)",
          }}
        />
        {/* rotating facet sweep */}
        <div
          className="orb-spin absolute inset-0 overflow-hidden rounded-full opacity-45 blur-[6px]"
          style={{ mixBlendMode: "screen" }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, oklch(0.85 0.06 279 / 32%) 40deg, transparent 110deg, oklch(0.7 0.15 279 / 26%) 190deg, transparent 250deg, oklch(0.95 0.02 285 / 30%) 320deg, transparent 360deg)",
            }}
          />
        </div>

        {/* specular highlight */}
        <div
          className="pointer-events-none absolute rounded-full blur-[2px]"
          style={{
            left: "24%",
            top: "18%",
            width: "26%",
            height: "20%",
            background:
              "radial-gradient(circle, oklch(1 0 0 / 90%), transparent 70%)",
          }}
        />
        {/* rim light */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            boxShadow: "inset 0 0 0 1px oklch(1 0 0 / 14%)",
          }}
        />
      </div>
    </div>
  );
}
