/* eslint-disable @next/next/no-img-element */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "ProSalud Servicios Integrales — Todo para tu laboratorio clínico";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function readPublicDataUri(fileName: string): Promise<string> {
  const filePath = path.join(process.cwd(), "public", fileName);
  const buffer = await readFile(filePath);
  return `data:image/png;base64,${buffer.toString("base64")}`;
}

// Tarjeta OpenGraph 1200x630 generada en build para vista previa en WhatsApp y redes
export default async function OpenGraphImage() {
  const [logoSrc, vialSrc] = await Promise.all([
    readPublicDataUri("logo-round.png"),
    readPublicDataUri("vial-fallback.png"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(135deg, #06161C 0%, #0B2730 52%, #103B47 100%)",
          color: "#ffffff",
          padding: "58px 66px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Halos atmosféricos de marca */}
        <div
          style={{
            position: "absolute",
            right: "-40px",
            top: "-60px",
            width: "520px",
            height: "520px",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(56,189,248,0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: "110px",
            bottom: "-100px",
            width: "460px",
            height: "460px",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(163,230,53,0.22) 0%, rgba(163,230,53,0) 70%)",
            display: "flex",
          }}
        />

        {/* Columna izquierda: identidad y propuesta de valor */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "730px",
            height: "100%",
            position: "relative",
          }}
        >
          {/* Cabecera con logo redondo */}
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <img
              src={logoSrc}
              alt="ProSalud"
              width={74}
              height={74}
              style={{
                borderRadius: "9999px",
                border: "3px solid rgba(255,255,255,0.22)",
              }}
            />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: "38px", fontWeight: 800, lineHeight: 1 }}>
                <span style={{ color: "#38bdf8" }}>Pro</span>
                <span style={{ color: "#a3e635" }}>Salud</span>
              </div>
              <div
                style={{
                  marginTop: "6px",
                  fontSize: "15px",
                  fontWeight: 700,
                  letterSpacing: "4px",
                  color: "rgba(204,251,241,0.72)",
                  textTransform: "uppercase",
                }}
              >
                SERVICIOS INTEGRALES
              </div>
            </div>
          </div>

          {/* Titular principal */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "62px",
                fontWeight: 800,
                lineHeight: 1.04,
                letterSpacing: "-1.5px",
              }}
            >
              <span>Tu laboratorio,</span>
              <span style={{ color: "#7ee887" }}>bien abastecido.</span>
            </div>

            <div
              style={{
                fontSize: "24px",
                lineHeight: 1.4,
                color: "rgba(240,253,250,0.82)",
                maxWidth: "660px",
              }}
            >
              Reactivos clínicos, pruebas ELISA, pruebas rápidas, equipos e insumos en Valera,
              Trujillo.
            </div>
          </div>

          {/* Pastillas informativas */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: "9999px",
                backgroundColor: "#85AF3D",
                color: "#ffffff",
                fontSize: "19px",
                fontWeight: 700,
              }}
            >
              Catálogo y cotización por WhatsApp
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.22)",
                backgroundColor: "rgba(255,255,255,0.08)",
                color: "#e2f8fa",
                fontSize: "19px",
                fontWeight: 600,
              }}
            >
              0412-2230842
            </div>
          </div>
        </div>

        {/* Columna derecha: vial protagonista */}
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          <img
            src={vialSrc}
            alt="Vial ProSalud"
            width={340}
            height={470}
            style={{
              objectFit: "contain",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
