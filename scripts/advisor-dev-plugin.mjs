import reject from "../api/advisor.js";
export default function advisorDev(){return {name:"local-ai-only",configureServer(server){server.middlewares.use("/api/advisor",reject);server.middlewares.use("/api/scan",reject);}};}
