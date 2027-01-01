import {build} from "esbuild";
await build({entryPoints:["scripts/test-offline-auth.jsx"],bundle:true,platform:"node",format:"esm",jsx:"automatic",external:["react","react-test-renderer"],define:{"import.meta.env":JSON.stringify({MODE:"production"})},outfile:".tmp-offline-auth.mjs"});
await import("../.tmp-offline-auth.mjs");
