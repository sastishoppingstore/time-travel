// Keep preview deployments independent from the production database.
export default async function handler(req,res){
  if(!process.env.DATABASE_URL){
    res.setHeader("Cache-Control","no-store");
    return res.status(503).json({error:"The office is not connected yet."});
  }
  const {default:app}=await import("../server.js");
  return app(req,res);
}
