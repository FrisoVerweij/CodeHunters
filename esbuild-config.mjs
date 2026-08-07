import * as esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/api/start.ts"],
  bundle: true,
  outfile: "dist/api/start.cjs",
  format: "cjs",
  minify: true,
  platform: "node",
});
